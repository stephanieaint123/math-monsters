# Map: how the art side and the game side fit together

The walk-around map has two halves:
- **Art side (Fable):** the painted map images, the player character, and `map/view.js`, which draws the map, moves the player smoothly, follows them with the camera and plays the small effects.
- **Game side (Opus):** `map/world.js`, which decides where the player may walk (path finding), starts surprise battles in wild patches, catches monsters, heals, saves progress and opens the menus.

The game side never moves pixels; the art side never decides game rules.

## Maps (art side writes these)
One JSON file per map in `map/maps/{id}.json`, plus its picture `map/img/{id}.webp`:

```json
{
  "id": "forest",
  "name": "Forest",
  "image": "map/img/forest.webp",
  "tile": 64,
  "cols": 30,
  "rows": 22,
  "grid": ["##############################", "#....ggg....#....", "..."],
  "exits":  { "A": { "to": "home", "at": [14, 2], "face": "down" } },
  "labels": [ { "text": "To the Home Yard", "at": [14, 20] } ],
  "spawn": [14, 20]
}
```
- The picture is exactly `cols*tile` × `rows*tile` pixels. Tile (x, y) covers pixels x*tile…(x+1)*tile, y*tile…(y+1)*tile. x is the column (0 = left), y is the row (0 = top).
- `grid` has `rows` strings of `cols` characters each:
  - `.` open ground (walkable)
  - `#` blocked (trees, water, buildings, fences…)
  - `g` wild patch, common monsters (walkable). Must LOOK like a patch you could find monsters in (tall grass / ferns), clearly different from open ground.
  - `G` deep wild patch, rarer monsters (walkable). Looks different from `g` (e.g. darker, taller ferns with glowing mushrooms).
  - `H` healing spot (walkable; stepping on it heals the team). Home map only.
  - `M` monster box (walkable; stepping on it opens the box of extra monsters). Home map only.
  - `L` locked path (blocked; tapping next to it shows "coming soon"). Home map: the ways to the Scrapyard and the Manor.
  - `A`–`F` exits (walkable; stepping on one moves to another map). `exits[letter].to` = map id, `.at` = the tile you arrive on in that map, `.face` = up/down/left/right.
- `labels`: short text signs the view draws over the map (plain text, kid-readable).
- `spawn`: where a new player starts on this map.
- The two maps for now: `home` (Home Yard: heal spot, monster box, the path to the Forest, locked paths to Scrapyard and Manor) and `forest` (Forest: entrance near the home exit with `g` patches, deeper parts with `G` patches; a nice walkable layout with a few paths and clearings, ~30×22 tiles).

## The view (art side writes `map/view.js`)
A plain script (no modules, no build step) that defines `window.MMMapView`. Must work in Safari on iPad and on phones. Touch and mouse both.

```js
const view = MMMapView.create(containerElement);  // fills the container; the container's size can change (handle resize)
await view.load(mapDef);              // mapDef = the parsed JSON above; resolves when the picture is ready
view.place(x, y, facing);             // put the player on a tile, no motion; facing = 'up'|'down'|'left'|'right'
await view.walk(path, onStep);        // path = [[x,y], [x,y], ...] neighbouring tiles, NOT including the current tile.
                                      // Moves the player tile by tile (about 6 tiles a second), turning to face each step.
                                      // After arriving on EACH tile it awaits onStep(x, y); if that returns false
                                      // (or a promise of false) it stops there. Resolves with {x, y} where it stopped.
view.cancel();                        // stop the current walk after the tile in progress (the walk promise resolves)
view.onTap(fn);                       // fn(x, y) when the player taps/clicks a tile (also give arrow keys: fn gets called by the game, not needed in view)
view.marker(x, y) / view.marker(null) // show/hide a small "going here" marker on a tile
view.rustle(x, y);                    // little shake of the wild patch on that tile (fire and forget)
await view.encounter();               // short "a wild monster appears!" transition over the map (~0.8 s). Resolves when done.
view.say(text) / view.say(null)       // a small speech/notice bubble at the bottom of the view (e.g. "The way to the Manor is coming soon!")
view.destroy();
```
- Camera follows the player, clamped to the map edges; if the map is smaller than the view, centre it.
- Scale: on an iPad (~1024 px wide) show roughly 14–16 tiles across; on a phone (~390 px) about 7–8.
- Respect `prefers-reduced-motion` (shorter/no effects, walking can be quicker steps).
- The player character: a friendly kid explorer (backpack, cap; any kid could see themselves in it), drawn in the same Painted 3D style as the monsters, 4 directions, a small walk cycle. Image files in `map/img/`.
