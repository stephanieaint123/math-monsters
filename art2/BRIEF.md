# Full redraw brief: "Style A: detailed cartoon"

Kids' maths monster-battle game (grades 3-6). The user approved the style test at
/home/user/math-monsters/style-test/index.html (open it / screenshot it — it is THE reference).
Its generator kit: /home/user/math-monsters/style-test/kit/ (cartoon.js = drawing helpers + snapjaw/boltbot/grimsy/arena,
style.css = idle-loop animation classes, build.js = how the page was built). Old simple sprites (designs to keep
recognisable, quality to replace): /home/user/math-monsters/art.js. Don't edit anything outside your own output file;
use your scratchpad for build scripts and test pages (copy the kit there).

## Monster file contract (beasts.js / robots.js / ghosts.js)
Plain browser JS, static strings (generate them with a Node build script using the kit, then write the literal output):
```js
window.MM_ART2 = window.MM_ART2 || {};
window.MM_ART2.snapjaw = { idle: '<svg ...>', attack: '<svg ...>', hurt: '<svg ...>' };
```
- Every SVG: viewBox="0 0 200 200", no width/height, class="mm-sprite", role="img", aria-label="<Name>".
  Same scale and ground line for all monsters: the soft ground-shadow ellipse centred at x=100 near y=182, like the test's sprites.
  Small creatures stay small-ish but must still fill ~60-80% of the box so they read at 72px.
- Drawn facing RIGHT (page mirrors enemies). Light from upper-left. Same outline weights, gradient volume, shadow plane,
  light edge and cool rim light, texture detail and face style as the test monsters.
- Poses: idle (lively, characterful), attack (mid-move: lunge, mouth open, arm out, motion lines), hurt (wince, squeezed eyes,
  stars/sweat drops). All three clearly the same creature.
- Idle loop: put these classes on groups in the IDLE svg only (the page injects these exact rules from kit/style.css):
  an-breathe, an-nod, an-sway, an-bob, an-swing, an-swing2, an-pulse, an-float, an-wisp, an-twinkle, blink.
  Set transform-origin/transform-box inline where needed, as the kit does. Attack and hurt are static (no an-* classes).
- No <style> or <script> inside SVGs, no <text>, no CSS filter, no mix-blend-mode, no external refs, no <image>.
- Every id inside an SVG must be unique across the WHOLE game: prefix with `<monsterid>-<pose>-` (the kit's own counter
  'c0_1' ids will collide between files — rewrite them).
- Keep each pose under ~28 KB (round coordinates to 1 decimal, reuse gradients).
- Healers' attack pose may be their attack move; hurt is generic.

## Check (each agent)
Render a contact sheet with Playwright (require('playwright'); chromium.launch() no options; deviceScaleFactor 1):
all your monsters x 3 poses at 200px and at 72px, on #f6efe0 and on #10292b, plus the three test monsters from the
style test beside them for consistency. Look hard; one fix pass. `node --check` your file. Zero console errors.
Report: done/not, file size, screenshot paths, weakest drawings.
