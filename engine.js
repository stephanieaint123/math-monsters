// Battle rules for the maths monster game. Pure logic: runs in the browser and in Node.
(function (root) {
  const TYPES = ['Beast', 'Robot', 'Ghost'];

  // Dice tokens used in the roster and in the lab's editor.
  const TOK = {
    w: { k: 'w' },
    x2: { k: 'x', m: 2 }, x3: { k: 'x', m: 3 },
    '+5': { k: 'b', n: 5 }, '+10': { k: 'b', n: 10 }, '+20': { k: 'b', n: 20 },
    claw: { k: 't', vs: 'Beast', m: 2 }, zap: { k: 't', vs: 'Robot', m: 2 }, glow: { k: 't', vs: 'Ghost', m: 2 },
  };
  const DIE_NAME = { w: 'White die', x2: 'Green ×2 die', x3: 'Blue ×3 die', '+5': 'Gold +5 die', '+10': 'Gold +10 die', '+20': 'Gold +20 die', claw: 'Claw die (×2 vs Beasts)', zap: 'Zap die (×2 vs Robots)', glow: 'Glow die (×2 vs Ghosts)' };

  const PC = new Map();
  function parseDice(s) {
    if (PC.has(s)) return PC.get(s);
    const r = parseDiceRaw(s); PC.set(s, r); return r;
  }
  function parseDiceRaw(s) {
    const toks = String(s || '').trim().split(/[\s,]+/).filter(Boolean);
    return toks.map(t => {
      const d = TOK[t.toLowerCase()];
      if (!d) throw new Error('Unknown die "' + t + '". Use W, x2, x3, +5, +10, +20, claw, zap or glow.');
      return Object.assign({ tok: t.toLowerCase() === 'w' ? 'W' : t.toLowerCase() }, d);
    });
  }
  const diceStr = dice => dice.map(d => d.tok).join(' ');

  function dieValue(d, face, targetType) {
    switch (d.k) {
      case 'w': return face;
      case 'x': return face * d.m;
      case 'b': return face + d.n;
      case 't': return face * (targetType === d.vs ? d.m : 1);
    }
    return face;
  }
  function rollDice(dice, targetType, rng) {
    rng = rng || Math.random;
    return dice.map(d => {
      const face = 1 + Math.floor(rng() * 6);
      return Object.assign({}, d, { face, value: dieValue(d, face, targetType) });
    });
  }
  const total = rolled => rolled.reduce((s, d) => s + d.value, 0);
  // Kids add the dice themselves only while every die is plain white and there are 2–4 of them.
  const kidsAdd = dice => dice.length > 1 && dice.length <= 4 && dice.every(d => d.k === 'w');
  const avgDice = (dice, targetType) => dice.reduce((s, d) => s + dieValue(d, 3.5, targetType), 0);
  const half = n => Math.ceil(n / 2); // wrong answer: half, rounded up

  // Computer move choice: heal when at or below half health (never twice in a row, never at full
  // health); otherwise the attack with the best average against this target, ties broken at random.
  function chooseMove(mon, hp, healedLast, targetType, rng, used) {
    rng = rng || Math.random;
    const mv = mon.moves;
    const h = mv.findIndex((m, i) => m.heal && !(m.max && used && (used[i] || 0) >= m.max));
    if (h >= 0 && !healedLast && hp <= mon.hp / 2) return h;
    let best = [], top = -1;
    mv.forEach((m, i) => {
      if (m.heal) return;
      const a = avgDice(parseDice(m.dice), targetType);
      if (a > top + 1e-9) { top = a; best = [i]; } else if (Math.abs(a - top) < 1e-9) best.push(i);
    });
    return best[Math.floor(rng() * best.length)];
  }

  // One battle between monsters a and b. acc = chance each maths answer is right.
  function fight(a, b, opt, rng) {
    rng = rng || Math.random;
    const acc = opt.acc, addStep = opt.addStep !== false;
    const s = [{ m: a, hp: a.hp, healed: false, used: {} }, { m: b, hp: b.hp, healed: false, used: {} }];
    let i = a.spd > b.spd ? 0 : a.spd < b.spd ? 1 : (rng() < 0.5 ? 0 : 1);
    const first = i;
    let turns = 0;
    while (turns < 400) {
      const me = s[i], foe = s[1 - i];
      const mi = chooseMove(me.m, me.hp, me.healed, foe.m.type, rng, me.used);
      const mv = me.m.moves[mi];
      me.used[mi] = (me.used[mi] || 0) + 1;
      const dice = parseDice(mv.dice);
      const rolled = rollDice(dice, mv.heal ? null : foe.m.type, rng);
      let amt = total(rolled);
      const qs = 1 + (addStep && kidsAdd(dice) ? 1 : 0);
      let ok = true;
      for (let q = 0; q < qs; q++) if (rng() >= acc) ok = false;
      if (!ok) amt = half(amt);
      turns++;
      if (mv.heal) { me.hp = Math.min(me.m.hp, me.hp + amt); me.healed = true; }
      else { foe.hp = Math.max(0, foe.hp - amt); me.healed = false; if (foe.hp === 0) return { winner: i, turns, first }; }
      i = 1 - i;
    }
    return { winner: -1, turns, first };
  }

  // Round-robin: every monster against every other monster, n battles each way.
  function roundRobin(roster, opt, rng) {
    const n = opt.n || 200, N = roster.length;
    const win = Array.from({ length: N }, () => new Array(N).fill(null));
    const stats = roster.map(() => ({ w: 0, g: 0, turns: 0 }));
    let allTurns = 0, games = 0;
    for (let x = 0; x < N; x++) for (let y = x + 1; y < N; y++) {
      let wx = 0, t = 0;
      for (let k = 0; k < n; k++) {
        const r = fight(roster[x], roster[y], opt, rng);
        if (r.winner === 0) wx++; else if (r.winner === -1) wx += 0.5;
        t += r.turns;
      }
      win[x][y] = wx / n; win[y][x] = 1 - wx / n;
      stats[x].w += wx; stats[y].w += n - wx; stats[x].g += n; stats[y].g += n;
      stats[x].turns += t; stats[y].turns += t;
      allTurns += t; games += n;
    }
    return {
      win,
      rate: stats.map(s => s.w / s.g),
      turns: stats.map(s => s.turns / s.g),
      avgTurns: allTurns / games,
    };
  }

  // The 20 starters. Every monster can heal: healers have one attack and a strong heal, the others two attacks and a small Rest. spd decides who goes first.
  const ROSTER = [
    { id: 'mossmunch', name: 'Mossmunch', type: 'Beast', hp: 36, spd: 1, moves: [{ name: 'Belly flop', dice: 'W W' }, { name: 'Mushroom bonk', dice: 'x2' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'Sleepy and slow, with mushrooms growing on its back.' },
    { id: 'pebblepup', name: 'Pebblepup', type: 'Beast', hp: 33, spd: 3, moves: [{ name: 'Rock roll', dice: 'W W' }, { name: 'Pebble toss', dice: 'x2' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'A loyal puppy covered in smooth river stones.' },
    { id: 'thornback', name: 'Thornback', type: 'Beast', hp: 29, spd: 2, moves: [{ name: 'Bramble spike', dice: 'W W' }, { name: 'Bristle jab', dice: 'W claw' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'Grumpy, prickly and proud of it. Picks fights with other Beasts.' },
    { id: 'snapjaw', name: 'Snapjaw', type: 'Beast', hp: 19, spd: 4, moves: [{ name: 'Big chomp', dice: 'W W W' }, { name: 'Spin snap', dice: 'x3' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'Small body, very big grin.' },
    { id: 'bramblebuck', name: 'Bramblebuck', type: 'Beast', hp: 28, spd: 3, moves: [{ name: 'Antler tap', dice: 'W W' }, { name: 'Berry snack', dice: 'W W W', heal: true }], blurb: 'Shares the berries that grow on its antlers.' },
    { id: 'fizzfox', name: 'Fizzfox', type: 'Beast', hp: 24, spd: 6, moves: [{ name: 'Static tail', dice: 'W zap' }, { name: 'Quick nip', dice: 'W W' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'So fast it crackles. Its Zap die hits Robots twice as hard.' },
    { id: 'grumblehog', name: 'Grumblehog', type: 'Beast', hp: 35, spd: 2, moves: [{ name: 'Tusk charge', dice: 'W W' }, { name: 'Mud stomp', dice: 'x2' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'Stubborn and sturdy. It never backs down.' },
    { id: 'boltbot', name: 'Boltbot', type: 'Robot', hp: 26, spd: 4, moves: [{ name: 'Bolt bonk', dice: 'W W' }, { name: 'Antenna zap', dice: 'W zap' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'A cheerful little tin robot with a bright antenna.' },
    { id: 'gearling', name: 'Gearling', type: 'Robot', hp: 28, spd: 3, moves: [{ name: 'Gear pinch', dice: 'W W' }, { name: 'Pincer clamp', dice: 'W claw' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'A crab built from spare gears. It clicks when it walks.' },
    { id: 'clank', name: 'Clank', type: 'Robot', hp: 25, spd: 1, moves: [{ name: 'Lid slam', dice: '+5' }, { name: 'Junk toss', dice: 'W zap' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'Dented and slow. Its gold +5 die always hits for 6 to 11.' },
    { id: 'rivet', name: 'Rivet', type: 'Robot', hp: 26, spd: 5, moves: [{ name: 'Spotlight', dice: 'W glow' }, { name: 'Talon dive', dice: 'W W' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'A robot owl. Its Glow die hits Ghosts twice as hard.' },
    { id: 'sparkplug', name: 'Sparkplug', type: 'Robot', hp: 29, spd: 6, moves: [{ name: 'Quick zap', dice: 'W W' }, { name: 'Short circuit', dice: 'x2' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'A battery-powered mouse that nearly always goes first.' },
    { id: 'mendbot', name: 'Mendbot', type: 'Robot', hp: 31, spd: 3, moves: [{ name: 'Wrench tap', dice: 'W W' }, { name: 'Quick repair', dice: '+5', heal: true }], blurb: 'A repair drone. Fixes itself with a gold +5 die.' },
    { id: 'tinkertank', name: 'Tinkertank', type: 'Robot', hp: 34, spd: 2, moves: [{ name: 'Pop shot', dice: 'W W' }, { name: 'Big boom', dice: 'x2' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'A tiny tank with a tiny cannon and a big attitude.' },
    { id: 'wisp', name: 'Wisp', type: 'Ghost', hp: 30, spd: 5, moves: [{ name: 'Flicker flame', dice: 'x2' }, { name: 'Spook', dice: 'W W' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'A little flame that flickers between hits of 2 and 12.' },
    { id: 'glimmer', name: 'Glimmer', type: 'Ghost', hp: 19, spd: 3, moves: [{ name: 'Lantern flash', dice: 'W x2' }, { name: 'Flare', dice: 'x3' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'A ghost that lives inside an old lantern. Hits hard, breaks easily.' },
    { id: 'sheetling', name: 'Sheetling', type: 'Ghost', hp: 27, spd: 4, moves: [{ name: 'Sheet swish', dice: 'W W' }, { name: 'Peekaboo', dice: 'W glow' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'Shy, patched, and surprisingly brave.' },
    { id: 'moanstone', name: 'Moanstone', type: 'Ghost', hp: 35, spd: 1, moves: [{ name: 'Gloomy groan', dice: 'x2' }, { name: 'Grave chill', dice: 'W W' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'A haunted gravestone. Slow, sad and hard to break.' },
    { id: 'hushmoth', name: 'Hushmoth', type: 'Ghost', hp: 34, spd: 4, moves: [{ name: 'Dust flutter', dice: 'W W' }, { name: 'Moonlight', dice: 'W W', heal: true }], blurb: 'Its glowing wings soothe its own wounds.' },
    { id: 'grimsy', name: 'Grimsy', type: 'Ghost', hp: 24, spd: 5, moves: [{ name: 'Phantom swipe', dice: 'W claw' }, { name: 'Hiss', dice: 'x2' }, { name: 'Rest', dice: 'W W', heal: true, max: 1 }], blurb: 'A ghost cat. Its Claw die hits Beasts twice as hard.' },
  ];

  root.MM = { TYPES, TOK, DIE_NAME, parseDice, diceStr, dieValue, rollDice, total, kidsAdd, avgDice, half, chooseMove, fight, roundRobin, ROSTER };
  if (typeof module !== 'undefined') module.exports = root.MM;
})(typeof window !== 'undefined' ? window : globalThis);
