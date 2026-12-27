/* Ćiro: game rules and computer players. No drawing here, so the same file runs in the game and in the tests. */
(function (root) {
  const HOME = 'Sarajevo';
  const RULES = {                         // rules 0.3
    coal: [1, 2, 3],                      // everyone has the same coal; it comes back when all three are used
    deal: 4, keep: 3, wishCopies: 2, near: 2,   // one of the dealt wishes is at most this far from the start
    sun: 7, snow: 5, minRound: 8, last: 12, maxSomun: 3,
    value: { 1: 2, 2: 3, 3: 5, 4: 6, 5: 7 },    // points for a wish, by distance from Sarajevo
    juniorSomun: 2, clue: 2, tunnelChance: 0.65,
    setBonus: 4,                          // points for all five types in the album
  };

  /* small seeded random generator, so a game can be repeated */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  function shuffle(r, a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* map: {edges:[[a,b,colour?]], starts, tunnels, value?} -> neighbours and distances */
  function buildMap(def) {
    const edges = def.edges.map(e => e.slice());
    if (edges.some(e => e[2] === undefined)) colourEdges(edges);
    const towns = [...new Set(edges.flatMap(e => [e[0], e[1]]))].sort();
    const next = {}; towns.forEach(t => next[t] = {});
    edges.forEach(([a, b, c]) => {
      if (next[a][c] || next[b][c]) throw new Error('two exits of one colour: ' + a + '-' + b);
      next[a][c] = b; next[b][c] = a;
    });
    const dist = {};
    towns.forEach(s => {
      const d = { [s]: 0 }, q = [s];
      while (q.length) { const x = q.shift(); Object.values(next[x]).forEach(y => { if (!(y in d)) { d[y] = d[x] + 1; q.push(y); } }); }
      dist[s] = d;
    });
    return { edges, towns, next, dist, starts: def.starts, tunnels: new Set(def.tunnels || []), bonus: def.bonus || {}, mix: def.mix || {} };
  }
  function colourEdges(edges) {
    const go = i => {
      if (i === edges.length) return true;
      const [a, b] = edges[i];
      const used = edges.filter((e, j) => j < i && (e[0] === a || e[1] === a || e[0] === b || e[1] === b)).map(e => e[2]);
      for (let c = 0; c < 3; c++) if (!used.includes(c)) { edges[i][2] = c; if (go(i + 1)) return true; }
      edges[i].length = 2; return false;
    };
    if (!go(0)) throw new Error('map cannot be coloured with 3 colours');
  }

  const wishValue = (g, t) => g.rules.value[g.map.dist[HOME][t]] + (g.map.bonus[t] || 0);

  /* players: [{name, bot, skill 0..1, junior}] */
  function newGame(map, players, seed, over) {
    const rules = Object.assign({}, RULES, over), r = rng(seed);
    const g = {
      map, rules, r, round: 0, conductor: -1, pos: pick(r, map.starts), over: false, home: false,
      next: {}, dist: {}, closed: [], cards: {},
      bag: ['sun'].concat(shuffle(r, Array(rules.sun - 1).fill('sun').concat(Array(rules.snow).fill('snow')))),   // the first day is always sunny
    };
    g.start = g.pos; g.first = Math.floor(r() * players.length);
    map.towns.forEach(t => { g.cards[t] = (map.mix[t] || [0, 1, 2, 3, 4]).slice(); g.next[t] = Object.assign({}, map.next[t]); });
    measure(g);
    const far = t => map.dist[g.start][t], pool = shuffle(r, map.towns.filter(t => t !== HOME && t !== g.start).flatMap(t => Array(rules.wishCopies).fill(t)));
    g.players = players.map((p, i) => {
      const w = [];
      while (w.length < rules.deal) {
        const last = w.length === rules.deal - 1 && !w.some(t => far(t) <= rules.near);
        let k = pool.length - 1; while (k >= 0 && (w.includes(pool[k]) || (last && far(pool[k]) > rules.near))) k--;
        if (k >= 0) w.push(pool.splice(k, 1)[0]);
        else w.push(pick(r, map.towns.filter(t => t !== HOME && t !== g.start && !w.includes(t) && (!last || far(t) <= rules.near))));
      }
      return Object.assign({ skill: 1 }, p, { id: i, coal: rules.coal.slice(), somun: p.junior ? rules.juniorSomun : 0, dealt: shuffle(r, w), wishes: w.slice(), seen: [], album: Array(9).fill(null), clue: 0 });
    });
    return g;
  }
  const keepWishes = (p, list) => { p.wishes = list.slice(); };
  const exits = g => g.next[g.pos];

  /* roads: a closed road is out of g.next until it opens again */
  function reach(next, s) {
    const d = { [s]: 0 }, q = [s];
    while (q.length) { const x = q.shift(); Object.values(next[x]).forEach(y => { if (!(y in d)) { d[y] = d[x] + 1; q.push(y); } }); }
    return d;
  }
  function measure(g) { g.map.towns.forEach(t => { g.dist[t] = reach(g.next, t); }); }
  const isClosed = (g, e) => g.closed.includes(e);
  function shut(g, e) { delete g.next[e[0]][e[2]]; delete g.next[e[1]][e[2]]; g.closed.push(e); }
  function openRoad(g, e) { g.closed.splice(g.closed.indexOf(e), 1); g.next[e[0]][e[2]] = e[1]; g.next[e[1]][e[2]] = e[0]; measure(g); }
  /* snow closes a random road. No town is ever cut off, and if possible every town keeps two ways out. */
  function closeRoad(g) {
    const N = g.map.towns.length, ways = t => Object.keys(g.next[t]).length;
    const all = shuffle(g.r, g.map.edges.filter(e => !isClosed(g, e)));
    for (const min of [3, 2]) for (const e of all) {
      if (ways(e[0]) < min || ways(e[1]) < min) continue;
      shut(g, e);
      if (Object.keys(reach(g.next, HOME)).length === N) { measure(g); return e; }
      openRoad(g, e);
    }
    return null;
  }

  function startRound(g) { g.round++; g.conductor = (g.first + g.round - 1) % g.players.length; }

  /* votes: [{c: direction, v: coal, somun: n}] in seat order. Bad values from outside are repaired here. */
  function countVotes(g, votes) {
    const ex = exits(g), sum = {}, cs = Object.keys(ex).map(Number);
    cs.forEach(c => { sum[c] = 0; });
    const played = g.players.map((p, i) => {
      const x = votes[i] || {}, c = cs.includes(+x.c) ? +x.c : cs[0], v = p.coal.includes(+x.v) ? +x.v : p.coal[0], extra = Math.max(0, Math.min(Math.floor(+x.somun) || 0, p.somun));
      p.coal.splice(p.coal.indexOf(v), 1); if (!p.coal.length) p.coal = g.rules.coal.slice();
      p.somun -= extra; sum[c] += v + extra;
      return { player: i, c, v, somun: extra };
    });
    const top = Math.max(...Object.values(sum));
    return { sum, played, best: cs.filter(c => sum[c] === top) };
  }
  const giveSomun = (g, p) => { if (p.somun < g.rules.maxSomun) { p.somun++; return true; } return false; };
  function settleVote(g, res, colour) {
    res.played.forEach(v => { v.consoled = v.c !== colour && giveSomun(g, g.players[v.player]); });
    return exits(g)[colour];
  }
  function moveTo(g, town) { g.pos = town; }
  /* sun: everyone gets a somun; snow: a road closes (null when no more roads can close) */
  function drawWeather(g) {
    const kind = g.bag.shift() || 'sun';
    if (kind === 'sun') return { kind, got: g.players.filter(p => giveSomun(g, p)).map(p => p.id) };
    return { kind, road: closeRoad(g) };
  }
  const tunnelHere = g => g.map.tunnels.has(g.pos) && g.cards[g.pos].length >= 3;
  /* who guessed: [player ids]. Points only if somebody guessed but not everybody; with two players a hit is enough. */
  function scoreClue(g, boss, right) {
    const others = g.players.length - 1, paid = right.length > 0 && (right.length < others || others === 1);
    if (paid) [boss, ...right].forEach(i => { g.players[i].clue += g.rules.clue; });
    return { open: right.length > 0, paid };
  }
  function grantWishes(g) {
    const got = [];
    g.players.forEach(p => { if (p.wishes.includes(g.pos) && !p.seen.includes(g.pos)) { p.seen.push(g.pos); got.push(p.id); } });
    return got;
  }
  const pickOrder = g => g.players.map((_, i) => (g.conductor + i) % g.players.length);
  const canTake = (g, p) => g.cards[g.pos].length > 0 && p.album.includes(null);
  function takeCard(g, p, type, slot) {
    g.cards[g.pos].splice(g.cards[g.pos].indexOf(type), 1);
    p.album[slot] = { type, town: g.pos };
  }
  function checkEnd(g) {
    if (g.pos === HOME && g.round >= g.rules.minRound) { g.over = true; g.home = true; }
    else if (g.round >= g.rules.last) { g.over = true; g.home = false; }
    return g.over;
  }

  /* scoring. During the game wishes count in full; only a train that is late halves them. */
  const same = (a, b) => a && b && a.type === b.type;
  function links(album) {
    const out = [];
    for (let i = 0; i < 9; i++) {
      if (i % 3 < 2 && same(album[i], album[i + 1])) out.push([i, i + 1]);
      if (i < 6 && same(album[i], album[i + 3])) out.push([i, i + 3]);
    }
    return out;
  }
  /* how many of the five types are in the album */
  const kindsIn = album => { const t = new Set(album.filter(Boolean).map(a => a.type)); return Math.min(5, t.size); };
  function score(g, p) {
    const cards = p.album.filter(Boolean).length, pairs = links(p.album).length;
    const full = p.seen.reduce((s, t) => s + wishValue(g, t), 0);
    const kinds = kindsIn(p.album), set = kinds === 5 ? g.rules.setBonus : 0;
    const wishes = g.over && !g.home ? Math.floor(full / 2) : full;
    return { cards, pairs, set, kinds, wishes, full, clue: p.clue, total: cards + pairs + set + wishes + p.clue };
  }

  /* computer players */
  const smart = (g, p) => g.r() < p.skill;
  function want(g, p, town) {
    const left = g.rules.last - g.round, d = g.dist, open = p.wishes.filter(t => !p.seen.includes(t));
    const hurry = !open.length || d[town][HOME] >= left - 1;
    let s = 0.4 * (g.cards[town].length > 0);
    if (hurry) s -= 3 * d[town][HOME];
    if (open.length) s -= Math.min(...open.map(t => d[town][t] - 0.15 * wishValue(g, t))) * (hurry ? 1 : 3);
    return s;
  }
  const bestBy = (list, f) => list.reduce((b, x) => { const v = f(x); return b === null || v > b.v ? { x, v } : b; }, null).x;
  function botKeep(g, p) {
    let w = p.dealt.slice(); const d = g.map.dist;
    if (p.skill < 1) return w.slice(0, g.rules.keep);
    while (w.length > g.rules.keep) {
      const opts = w.map((_, i) => w.filter((_, j) => j !== i));
      w = bestBy(opts, c => -c.reduce((s, a) => s + c.reduce((q, b) => q + d[a][b], 0), 0) + 0.5 * c.reduce((s, t) => s + wishValue(g, t) - d[g.start][t], 0));
    }
    return w;
  }
  function botVote(g, p) {
    const ex = exits(g), cs = Object.keys(ex).map(Number);
    if (!smart(g, p)) return { c: pick(g.r, cs), v: pick(g.r, p.coal), somun: g.r() < 0.4 ? p.somun : 0 };
    const c = bestBy(cs, x => want(g, p, ex[x])), w = cs.map(x => want(g, p, ex[x])), care = Math.max(...w) - Math.min(...w);
    return { c, v: care >= 3 ? Math.max(...p.coal) : Math.min(...p.coal), somun: care >= 3 ? p.somun : 0 };
  }
  const botTie = (g, p, best) => smart(g, p) ? bestBy(best, c => want(g, p, exits(g)[c])) : pick(g.r, best);
  function slotFor(album, type, bonus) {
    let b = null; const gain = bonus && kindsIn(album.concat({ type })) > kindsIn(album) ? bonus / 5 * (0.4 + 0.2 * album.filter(Boolean).length) : 0;
    for (let i = 0; i < 9; i++) if (!album[i]) {
      const a = album.slice(); a[i] = { type };
      const near = [i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1, i - 3, i + 3].filter(j => j >= 0 && j < 9 && !album[j]).length;
      const v = links(a).length - links(album).length + near * 0.1 + gain;
      if (!b || v > b.v) b = { slot: i, v };
    }
    return b;
  }
  function botTake(g, p) {
    const types = g.cards[g.pos];
    if (smart(g, p)) { const t = bestBy(types, t => slotFor(p.album, t, g.rules.setBonus).v); return { type: t, slot: slotFor(p.album, t).slot }; }
    const free = p.album.map((a, i) => a ? -1 : i).filter(i => i >= 0);
    return { type: pick(g.r, types), slot: pick(g.r, free) };
  }
  /* a whole game without a person, for tests */
  function autoplay(map, players, seed, over) {
    const g = newGame(map, players, seed, over); g.stat = { forced: 0, shut: 0 };
    g.players.forEach(p => { if (!p.junior) keepWishes(p, botKeep(g, p)); });
    while (!g.over) {
      startRound(g); const boss = g.players[g.conductor], cs = Object.keys(exits(g));
      let colour = Number(cs[0]);
      if (cs.length > 1) {
        const res = countVotes(g, g.players.map(p => botVote(g, p)));
        colour = res.best.length > 1 ? botTie(g, boss, res.best) : res.best[0];
        moveTo(g, settleVote(g, res, colour));
      } else { g.stat.forced++; moveTo(g, exits(g)[colour]); }
      if (drawWeather(g).road) g.stat.shut++;
      if (tunnelHere(g)) {
        const right = g.players.filter(p => p !== boss && g.r() < g.rules.tunnelChance).map(p => p.id);
        if (scoreClue(g, boss.id, right).open && g.closed.length) openRoad(g, pick(g.r, g.closed));
      }
      grantWishes(g);
      pickOrder(g).forEach(i => { const p = g.players[i]; if (canTake(g, p)) { const t = botTake(g, p); takeCard(g, p, t.type, t.slot); } else giveSomun(g, p); });
      checkEnd(g);
    }
    return g;
  }

  const api = { HOME, RULES, rng, shuffle, pick, buildMap, newGame, keepWishes, exits, closeRoad, openRoad, startRound, countVotes, settleVote, giveSomun, moveTo, drawWeather, tunnelHere, scoreClue, grantWishes, pickOrder, kindsIn, canTake, takeCard, checkEnd, links, score, wishValue, botKeep, botVote, botTie, botTake, slotFor, want, autoplay };
  if (typeof module !== 'undefined') module.exports = api; else root.Ciro = api;
})(this);
