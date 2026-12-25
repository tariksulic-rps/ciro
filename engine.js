/* Ćiro: game rules and computer players. No drawing here, so the same file runs in the game and in the tests. */
(function (root) {
  const HOME = 'Sarajevo';
  const RULES = {
    deck: [[1, 6], [2, 5], [3, 3]],     // [coal, copies] for each of the 3 colours
    hand: 3, deal: 4, keep: 3, wishCopies: 2,
    sun: 14, snow: 10, storm: 7, minRound: 8, maxSomun: 3,
    value: { 1: 2, 2: 3, 3: 5, 4: 6, 5: 7 },   // points for a wish, by distance from Sarajevo
    late: [0, 0, 0, 0, 0],              // somuni at the start, by seat
    juniorSomun: 2, whistles: { 2: 3, 3: 2, 4: 1, 5: 1 },   // each whistle drives the train one stop more
    tunnelChance: 0.65, rescue: true,
    setBonus: 4,                        // points for all five types in the album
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
    const deck = [];
    for (let c = 0; c < 3; c++) rules.deck.forEach(([v, n]) => { for (let i = 0; i < n; i++) deck.push({ c, v }); });
    const g = {
      map, rules, r, deck: shuffle(r, deck), discard: [], round: 0, conductor: -1,
      pos: pick(r, map.starts), snow: 0, over: false, home: false, log: [],
      bag: shuffle(r, Array(rules.sun).fill('sun').concat(Array(rules.snow).fill('snow'))),
      cards: {}, visits: {},
    };
    g.start = g.pos;
    map.towns.forEach(t => { g.cards[t] = (map.mix[t] || [0, 1, 2, 3, 4]).slice(); g.visits[t] = 0; });
    const pool = shuffle(r, map.towns.filter(t => t !== HOME).flatMap(t => Array(rules.wishCopies).fill(t)));
    g.players = players.map((p, i) => {
      const w = [];
      while (w.length < rules.deal) { const t = pool.pop(); if (w.includes(t)) pool.unshift(t); else w.push(t); }
      const album = Array(9).fill(null);
      return Object.assign({ skill: 1 }, p, {
        id: i, hand: [], somun: Math.min(rules.maxSomun, (rules.late[i] || 0) + (p.junior ? rules.juniorSomun : 0)),
        whistles: rules.whistles[players.length], dealt: w, wishes: w.slice(), seen: [], album,
      });
    });
    g.players.forEach(p => { while (p.hand.length < rules.hand) p.hand.push(drawCard(g)); });
    return g;
  }
  function drawCard(g) {
    if (!g.deck.length) { g.deck = shuffle(g.r, g.discard); g.discard = []; }
    return g.deck.pop();
  }
  const keepWishes = (p, list) => { p.wishes = list.slice(); };
  const exits = g => g.map.next[g.pos];

  function startRound(g) { g.round++; g.conductor = (g.round - 1) % g.players.length; }

  /* votes: [{card: index in hand, somun: n}] in seat order */
  function countVotes(g, votes) {
    const ex = exits(g), sum = {}, played = [];
    Object.keys(ex).forEach(c => sum[c] = 0);
    let any = false;
    g.players.forEach((p, i) => {
      const card = p.hand.splice(votes[i].card, 1)[0], ok = card.c in ex;
      const extra = ok ? Math.min(votes[i].somun || 0, p.somun) : 0;
      p.somun -= extra; if (ok) { sum[card.c] += card.v + extra; any = true; }
      g.discard.push(card); played.push({ player: i, card, somun: extra, counts: ok });
    });
    let ghost = null;
    if (g.players.length === 2) {        // two players: Ćiro votes too
      ghost = drawCard(g); g.discard.push(ghost);
      if (ghost.c in ex) { sum[ghost.c] += ghost.v; any = true; }
    }
    const top = any ? Math.max(...Object.values(sum)) : 0;
    const best = Object.keys(sum).filter(c => sum[c] === top).map(Number);
    return { sum, played, ghost, best };
  }
  function settleVote(g, res, colour) {
    res.played.forEach(v => {
      const p = g.players[v.player];
      v.consoled = v.card.c !== colour && p.somun < g.rules.maxSomun;
      if (v.consoled) p.somun++;
      p.hand.push(drawCard(g));
    });
    return exits(g)[colour];
  }
  function moveTo(g, town) { g.pos = town; g.visits[town]++; }
  function drawWeather(g, n) {
    const out = [];
    for (let i = 0; i < n && g.bag.length && g.snow < g.rules.storm; i++) { const d = g.bag.pop(); out.push(d); if (d === 'snow') g.snow++; }
    return out;
  }
  const tunnelHere = g => g.map.tunnels.has(g.pos) && g.cards[g.pos].length >= 3;
  const lastChance = g => g.snow >= g.rules.storm && !(g.rules.rescue && tunnelHere(g));   // snow won, no tunnel to help
  function tunnelWon(g) { if (g.snow > 0) { g.snow--; return true; } return false; }
  function grantWishes(g) {
    const got = [];
    g.players.forEach(p => { if (p.wishes.includes(g.pos) && !p.seen.includes(g.pos)) { p.seen.push(g.pos); got.push(p.id); } });
    return got;
  }
  /* who may whistle first: most somuni (they lost votes), then furthest from the conductor */
  const whistleOrder = g => pickOrder(g).reverse().sort((a, b) => g.players[b].somun - g.players[a].somun);
  const pickOrder = g => g.players.map((_, i) => (g.conductor + i) % g.players.length);
  const canTake = (g, p) => g.cards[g.pos].length > 0 && p.album.includes(null);
  function takeCard(g, p, type, slot) {
    g.cards[g.pos].splice(g.cards[g.pos].indexOf(type), 1);
    p.album[slot] = { type, town: g.pos };
  }
  const noCard = (g, p) => { if (p.somun < g.rules.maxSomun) { p.somun++; return true; } return false; };
  function checkEnd(g) {
    if (g.snow >= g.rules.storm) { g.over = true; g.home = false; }
    else if (g.pos === HOME && g.round >= g.rules.minRound) { g.over = true; g.home = true; }
    return g.over;
  }

  /* scoring */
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
    const wishes = g.home ? full : Math.floor(full / 2);
    return { cards, pairs, set, kinds, wishes, full, total: cards + pairs + set + wishes };
  }

  /* computer players */
  const smart = (g, p) => g.r() < p.skill;
  function want(g, p, town) {
    const left = g.rules.storm - g.snow, d = g.map.dist, open = p.wishes.filter(t => !p.seen.includes(t));
    const hurry = left <= 2 || !open.length || d[town][HOME] >= left - 1;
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
      w = bestBy(opts, c => -c.reduce((s, a) => s + c.reduce((q, b) => q + d[a][b], 0), 0) + 0.5 * c.reduce((s, t) => s + wishValue(g, t), 0));
    }
    return w;
  }
  function botVote(g, p) {
    const ex = exits(g), all = p.hand.map((_, i) => i), ok = all.filter(i => p.hand[i].c in ex);
    if (!smart(g, p)) return { card: pick(g.r, ok.length ? ok : all), somun: g.r() < 0.5 ? p.somun : 0 };
    if (!ok.length) return { card: bestBy(all, i => -p.hand[i].v), somun: 0 };
    const fav = Number(bestBy(Object.keys(ex), c => want(g, p, ex[c])));
    const card = bestBy(ok, i => want(g, p, ex[p.hand[i].c]) * 10 + p.hand[i].v);
    return { card, somun: p.hand[card].c === fav ? p.somun : 0 };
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
  function botPush(g, p) {                // town to continue to, or null
    const near = Object.values(exits(g));
    if (!p.whistles) return null;
    if (!smart(g, p)) return g.r() < 0.35 ? pick(g.r, near) : null;
    const t = bestBy(near, x => want(g, p, x));
    return want(g, p, t) - want(g, p, g.pos) >= 2 && g.rules.storm - g.snow >= 3 ? t : null;
  }

  /* a whole game without a person, for tests */
  function autoplay(map, players, seed, over) {
    const g = newGame(map, players, seed, over);
    g.pushes = 0;
    g.players.forEach(p => { if (!p.junior) keepWishes(p, botKeep(g, p)); });
    const arrive = () => {
      if (tunnelHere(g) && g.r() < g.rules.tunnelChance) tunnelWon(g);
      grantWishes(g);
      pickOrder(g).forEach(i => { const p = g.players[i]; if (canTake(g, p)) { const t = botTake(g, p); takeCard(g, p, t.type, t.slot); } else noCard(g, p); });
    };
    while (!g.over && g.round < 60) {
      startRound(g); const boss = g.players[g.conductor];
      const res = countVotes(g, g.players.map(p => botVote(g, p)));
      const colour = res.best.length > 1 ? botTie(g, boss, res.best) : res.best[0];
      moveTo(g, settleVote(g, res, colour)); drawWeather(g, 1);
      if (lastChance(g)) { checkEnd(g); break; }
      arrive(); if (checkEnd(g)) break;
      let t = null, who = null;
      for (const i of whistleOrder(g)) { t = botPush(g, g.players[i]); if (t) { who = g.players[i]; break; } }
      if (t) { g.pushes++; who.whistles--; moveTo(g, t); drawWeather(g, 2); if (!lastChance(g)) arrive(); checkEnd(g); }
    }
    return g;
  }

  const api = { HOME, RULES, rng, shuffle, pick, buildMap, newGame, keepWishes, exits, startRound, countVotes, settleVote, moveTo, drawWeather, tunnelHere, lastChance, tunnelWon, grantWishes, pickOrder, whistleOrder, kindsIn, canTake, takeCard, noCard, checkEnd, links, score, wishValue, botKeep, botVote, botTie, botTake, botPush, slotFor, want, autoplay };
  if (typeof module !== 'undefined') module.exports = api; else root.Ciro = api;
})(this);
