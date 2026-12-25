/* Ćiro: screens, the room, and turn order. Rules are in engine.js, the connection in net.js, drawings in board.js.

   How playing together works: every phone runs the whole game itself, from the same seed. A choice by a person is
   "input number n". Everyone asks for the same inputs in the same order, so only the choices are sent. The list of
   choices (S.log) is the game: a phone that joins late or reloads gets the list and plays it through quickly.
   Never use g.r (the shared random) for anything that is not the same on every phone. */
{
  const C = Ciro, D = CiroData, B = CiroBoard, A = CiroAvatar, HOME = C.HOME, P = D.TOWNS, $ = id => document.getElementById(id);
  const FAST = window.CIRO_FAST === true;               // used by the automatic tests
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const map = C.buildMap(D.MAP);
  const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const store = { get(k) { try { return JSON.parse(localStorage.getItem('ciro-' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('ciro-' + k, JSON.stringify(v)); } catch (e) { /* private window */ } } };
  let g = null, me = null, run = 0, sound = true, ac = null;

  /* ---------- me ---------- */
  const mine = Object.assign({ id: Math.random().toString(36).slice(2, 11), name: '', av: A.random(), jr: false }, store.get('putnik') || {});
  mine.av = A.clean(mine.av);
  if (window.CIRO_ME) Object.assign(mine, window.CIRO_ME);
  const cleanName = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 12);
  const saveMe = () => store.set('putnik', mine);

  /* ---------- the running game: seed, players and every choice so far ---------- */
  const S = { k: 0, start: null, log: {}, n: 0, need: {}, waiters: {}, replayTo: 0, wait: null, sent: {}, auto: {} };
  const room = { net: null, code: '', host: false, bots: 0, seen: {}, lastLog: 0 };
  const online = () => !!room.net;
  const put = (n, v) => { if (n in S.log) return; S.log[n] = v; const w = S.waiters[n]; if (w) { delete S.waiters[n]; w(v); } drawCrew(); drawWait(); };
  const logged = n => n in S.log ? Promise.resolve(S.log[n]) : new Promise(ok => { S.waiters[n] = ok; });
  function submit(n, v) {
    if (!online()) return put(n, v);
    const m = { t: 'in', k: S.k, n, v }; S.sent[n] = m; room.net.send(m);        // counts only when it comes back, so all phones agree on the order
  }
  /* one choice. ui(): asks the person here; bot(): what a computer would do. Call in the same order on every phone. */
  function ask(p, ui, bot) {
    const n = S.n++, id = run;
    if (p.bot) return Promise.resolve(bot());
    S.need[n] = { p, bot, since: Date.now() };
    const got = logged(n);
    if (p === me && !(n in S.log)) ui().then(v => { if (id === run && !(n in S.log)) { submit(n, v); if (online()) { S.wait = S.wait || ''; panel('<p>Šaljem…</p>'); } } });
    drawCrew();
    return new Promise(ok => got.then(v => { if (id !== run) return; delete S.need[n]; if (p === me) dropChoice(); drawCrew(); ok(v); }));
  }
  function takeOver(n) {                                 // the computer answers for someone who is gone
    const x = S.need[n]; if (!x || n in S.log) return;
    const r = g.r; g.r = Math.random; let v; try { v = x.bot(); } finally { g.r = r; }
    submit(n, v);
  }
  const catching = () => S.n < S.replayTo;               // playing back what already happened

  /* ---------- waiting, clicking ---------- */
  const wait = ms => new Promise(ok => { const id = run; setTimeout(() => { if (id === run) ok(); }, FAST || catching() ? 0 : ms); });
  const panel = html => { S.waitDrawn = null; $('panel').innerHTML = html; };
  const toast = t => { $('toast').textContent = t; };
  let drop = null;
  const dropChoice = () => { if (drop) { drop(); drop = null; } };
  const choice = () => new Promise(ok => {               // a click on [data-v] in the panel or the album
    dropChoice();
    const h = e => { const b = e.target.closest('#panel [data-v],#album [data-v]'); if (!b || b.disabled) return; let v = b.dataset.v; if (v === 'own') { v = $('ownWord').value.trim().slice(0, 16); if (!v) { $('ownWord').focus(); return; } v = 'w:' + v; } dropChoice(); play('tap'); ok(v); };
    document.addEventListener('click', h); drop = () => document.removeEventListener('click', h);
  });
  /* reading pause. Together with others it goes on by itself, so nobody waits for one phone. */
  async function next(label = 'Dalje', ms = 7000) {
    if (catching()) return;
    const auto = online();
    $('panel').insertAdjacentHTML('beforeend', `<div class="bot"><button class="go" data-v="ok">${label}${auto ? `<i class="bar" style="animation-duration:${ms}ms"></i>` : ''}</button></div>`);
    if (!auto) { await choice(); return; }
    await Promise.race([choice(), wait(ms)]); dropChoice();
  }
  /* what to show while others choose */
  function setWait(html) { S.wait = html; drawWait(); }
  function drawWait() {
    if (online() && g) Object.entries(S.need).forEach(([n, x]) => { const id = x.p.pid; if (x.p !== me && S.auto[id] && !(n in S.log) && !x.auto && Date.now() - x.since > 1200) { if (alive(id)) delete S.auto[id]; else { x.auto = true; takeOver(+n); } } });
    if (S.wait === null || !g || $('game').hidden) return;
    const open = Object.entries(S.need).filter(([n, x]) => !(n in S.log));
    if (!open.length || open.some(([n, x]) => x.p === me && !S.sent[n])) return;   // it is my turn to choose
    const gone = open.filter(([, x]) => x.p !== me && (!alive(x.p.pid) || Date.now() - x.since > 60000) && Date.now() - x.since > 12000);
    const html = `${S.wait || '<h2>Čekamo ostale</h2>'}<p>Bira: ${open.map(([, x]) => x.p === me ? 'ti' : esc(x.p.name)).join(', ')}</p>${gone.map(([n, x]) => `<button class="alt" data-gone="${n}">Neka računar odigra za putnika ${esc(x.p.name)}</button>`).join('')}`;
    if (S.waitDrawn !== html) { panel(html); S.waitDrawn = html; }
  }
  $('panel').addEventListener('click', e => { const b = e.target.closest('[data-gone]'); if (b) { const n = +b.dataset.gone; b.disabled = true; S.auto[S.need[n].p.pid] = true; takeOver(n); } });
  setInterval(drawWait, 1000);

  const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c;
  const who = p => p === me ? 'Ti' : esc(p.name);
  const face = p => A.avatar(p.av);
  const pcard = (card, i, extra = '', below = '') => { const t = D.TYPES[card[0]], tag = i === null ? 'div' : 'button'; return `<${tag} class="pc ${extra}" ${i === null ? '' : `data-v="${i}"`} style="--c:${t.dark}"><span class="im" style="--c:${t.color}">${B.art(card[2])}</span><span class="nm">${esc(card[1])}</span><span class="ty">${t.name}</span>${below}</${tag}>`; };

  /* ---------- sound ---------- */
  function play(kind) {
    if (!sound || FAST || catching()) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime, tone = (f, at, len, vol, type = 'sine', to) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); if (to) o.frequency.linearRampToValueAtTime(to, t + at + len); v.gain.setValueAtTime(0, t + at); v.gain.linearRampToValueAtTime(vol, t + at + .02); v.gain.exponentialRampToValueAtTime(.0008, t + at + len); o.connect(v).connect(ac.destination); o.start(t + at); o.stop(t + at + len + .05); };
      if (kind === 'tap') tone(520, 0, .08, .08, 'triangle');
      if (kind === 'turn') [587, 784].forEach((f, i) => tone(f, i * .12, .25, .07, 'triangle'));
      if (kind === 'whistle') [523, 659, 784].forEach(f => { tone(f, 0, .28, .06, 'triangle', f * 1.02); tone(f, .34, .75, .07, 'triangle', f * .97); });
      if (kind === 'chug') for (let i = 0; i < 7; i++) tone(95, i * .17, .1, .12, 'square', 55);
      if (kind === 'sun') [660, 880].forEach((f, i) => tone(f, i * .1, .35, .07));
      if (kind === 'snow') [440, 330, 247].forEach((f, i) => tone(f, i * .14, .5, .08));
      if (kind === 'wish') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .1, .4, .08));
    } catch (e) { sound = false; }
  }
  const sndIcon = () => { $('snd').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3z" fill="#fff"/>${sound ? '<path d="M16 8q4 4 0 8M18.5 5q7 7 0 14" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>' : '<path d="M16 9l6 6M22 9l-6 6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'}</svg>`; $('snd').setAttribute('aria-pressed', sound); };

  /* ---------- drawing the state ---------- */
  $('poster').insertAdjacentHTML('afterbegin', B.poster);
  $('map').insertAdjacentHTML('afterbegin', B.map);
  const trainEl = $('train'); let facing = 1;
  const putTrain = (x, y) => trainEl.setAttribute('transform', `translate(${x + 15 * facing} ${y + 15}) scale(${.92 * facing} .92)`);
  function drawBar(fresh = 0) {
    $('round').textContent = g.round ? `Krug ${g.round}` : 'Polazak';
    $('snow').setAttribute('aria-label', `Snijeg ${g.snow} od ${g.rules.storm}`);
    $('snow').innerHTML = Array.from({ length: g.rules.storm }, (_, i) => `<i class="${i < g.snow ? 'on' : ''} ${i < g.snow && i >= g.snow - fresh ? 'new' : ''}"><svg viewBox="0 0 24 24">${B.FLAKE}</svg></i>`).join('');
    $('map').style.setProperty('--sn', Math.min(100, g.snow * 15));
    document.querySelectorAll('.flake').forEach((f, i) => f.setAttribute('opacity', i < g.snow * 3.5 ? .95 : 0));
  }
  const CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.5 3.5L13 4.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function drawCrew() {
    if (!g || $('game').hidden) return;
    const open = Object.entries(S.need), many = open.length > 1;
    $('car').innerHTML = g.players.map((p, i) => {
      const x = open.find(([, x]) => x.p === p), done = x && (x[0] in S.log || S.sent[x[0]]);
      return `<div class="seat ${i === g.conductor ? 'boss' : ''} ${online() && !p.bot && p !== me && !alive(p.pid) ? 'off' : ''}">${i === g.conductor ? B.CAP : ''}${x ? done ? `<span class="mark ok">${CHECK}</span>` : online() || many ? '<span class="mark wait"><i></i></span>' : '' : ''}<div class="win">${face(p)}</div><b>${who(p)}</b><div class="st"><span aria-label="Somuni: ${p.somun}">${B.SOMUN}${p.somun}</span><span aria-label="Zviždaljke: ${p.whistles}">${B.WHISTLE}${p.whistles}</span></div></div>`;
    }).join('');
  }
  function drawMine(card = null) {
    $('wishBox').hidden = $('albBox').hidden = !me || !me.chosen; if (!me) return;
    $('wishes').innerHTML = me.wishes.map(t => `<span class="wish ${me.seen.includes(t) ? 'ok' : ''}">${B.STAR(me.seen.includes(t) ? '#d5392d' : '#f0b32c')}${t} +${C.wishValue(g, t)}</span>`).join('');
    document.querySelectorAll('#plates [data-p]').forEach(e => { const t = e.dataset.p, w = me.chosen && me.wishes.includes(t), [x, y] = B.lab(t); e.querySelector('.ws').innerHTML = w ? `<g transform="translate(${x + B.plateW(t) / 2 - 12} ${y - 30}) scale(1.15)"><circle cx="12" cy="12" r="14" fill="#12343b"/>${B.STAR(me.seen.includes(t) ? '#7de08b' : '#f6c64f').replace('<svg', '<svg x="1" y="0" width="22" height="22"')}</g>` : ''; });
    const lk = C.links(me.album);
    $('album').innerHTML = me.album.map((a, i) => {
      if (!a) { const gain = card === null ? 0 : (() => { const x = me.album.slice(); x[i] = { type: card }; return C.links(x).length - lk.length; })(); return `<button class="slot ${card !== null ? 'can' : ''}" ${card !== null ? `data-v="slot${i}"` : 'disabled'} aria-label="Mjesto ${i + 1}">${gain ? `<em>+${gain}</em>` : ''}</button>`; }
      return `<div class="got" style="--c:${D.TYPES[a.type].color}" title="${esc(a.card[1])}">${B.art(a.card[2])}${lk.filter(x => x[0] === i).map(x => `<i class="lk ${x[1] - i === 1 ? 'h' : 'v'}"></i>`).join('')}</div>`;
    }).join('');
  }
  function lightExits(on) {
    const ids = on ? Object.values(C.exits(g)).map(t => B.edgeOf(g.pos, t).id) : null;
    document.querySelectorAll('.edge').forEach(e => { const x = ids && ids.includes(e.dataset.e); e.classList.toggle('exit', !!x); e.classList.toggle('dim', !!ids && !x); });
  }
  const drawAll = () => { drawBar(); drawCrew(); drawMine(); };
  function ride(from, to) {
    const { id, back } = B.edgeOf(from, to), path = document.querySelector(`[data-e="${id}"] .glow`), len = path.getTotalLength();
    facing = P[to].x >= P[from].x ? 1 : -1; play('chug');
    if (FAST || calm || catching() || document.hidden) { putTrain(P[to].x, P[to].y); return Promise.resolve(); }
    const ms = 700 + len * 5, id0 = run;
    return new Promise(ok => {
      let done = false; const end = () => { if (!done && id0 === run) { done = true; putTrain(P[to].x, P[to].y); ok(); } };
      setTimeout(end, ms + 400);                          // a sleeping phone gets no animation frames
      let t0 = null; const step = t => { if (done || id0 !== run) return; if (t0 === null) t0 = t; const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2, p = path.getPointAtLength(len * (back ? 1 - e : e)); putTrain(p.x, p.y); k < 1 ? requestAnimationFrame(step) : end(); }; requestAnimationFrame(step);
    });
  }

  /* ---------- one turn, step by step ---------- */
  async function chooseWishes() {
    const ui = p => async () => {
      const on = new Set(); let v;
      play('turn');
      do {
        panel(`<h2>Odaberi tri tajne želje</h2><p>To su mjesta koja želiš posjetiti. Što su dalje od Sarajeva, više vrijede. Polazak: ${g.pos}.</p><div class="row">${p.dealt.map(t => `<button class="wish" data-v="${t}" aria-pressed="${on.has(t)}">${B.STAR(on.has(t) ? '#d5392d' : '#c4d3d5')}${t} +${C.wishValue(g, t)}</button>`).join('')}</div><button class="go" data-v="ok" ${on.size === 3 ? '' : 'disabled'}>Ovo su moje želje</button>`);
        v = await choice(); if (v !== 'ok') on.has(v) ? on.delete(v) : on.size < 3 && on.add(v);
      } while (v !== 'ok');
      return [...on];
    };
    setWait('<h2>Svi biraju tajne želje</h2>');
    const got = await Promise.all(g.players.map(p => p.junior ? Promise.resolve(p.dealt) : ask(p, ui(p), () => C.botKeep(g, p))));
    S.wait = null;
    g.players.forEach((p, i) => { const w = got[i].filter(t => p.dealt.includes(t)); C.keepWishes(p, w.length >= 3 ? w : p.dealt.slice(0, 3)); p.chosen = true; });
  }
  async function askVote() {
    let card = null, som = 0; const ex = C.exits(g); play('turn');
    for (;;) {
      const c = card === null ? null : me.hand[card], can = c && c.c in ex;
      if (!can) som = 0;
      panel(`<h2>Kuda dalje?</h2>${g.round < 3 ? '<p>Svi biraju tajno. Pobjeđuje pruga s najviše uglja.</p>' : ''}<div class="cards">${me.hand.map((h, i) => { const t = ex[h.c]; return `<button class="tc ${i === card ? 'sel' : ''} ${t ? '' : 'off'}" data-v="${i}" style="--c:${D.TRACKS[h.c].color}" aria-label="${D.TRACKS[h.c].name}, ugalj ${h.v}${t ? ', za ' + P[t].za : ', ovdje nema te pruge'}"><span class="sc"><svg viewBox="0 0 120 66" aria-hidden="true">${B.SCENE[h.c]}</svg></span><span class="num">${h.v}</span><span class="coal">${B.COAL.repeat(h.v)}</span><span class="to">${t ? 'za ' + P[t].za : 'nema pruge'}</span></button>`; }).join('')}</div>${me.somun && can ? `<div class="step"><button class="alt" data-v="less" aria-label="Manje" ${som ? '' : 'disabled'}>−</button>${B.SOMUN}<span>Somun za ložača: <b>+${som}</b></span><button class="alt" data-v="more" aria-label="Više" ${som < me.somun ? '' : 'disabled'}>+</button></div>` : c && !can ? '<p>Ova karta se ovdje ne broji, ali dobijaš somun.</p>' : ''}<button class="go" data-v="ok" ${c ? '' : 'disabled'}>Glasaj</button>`);
      const v = await choice();
      if (v === 'ok') return { card, somun: som };
      if (v === 'more') som++; else if (v === 'less') som--; else { card = +v; som = 0; }
    }
  }
  const showVotes = (res, win) => { const ex = C.exits(g); return `<div class="res">${Object.keys(ex).map(Number).sort((a, b) => res.sum[b] - res.sum[a]).map(c => `<div class="${c === win ? 'win' : ''}"><span class="badge" style="--c:${D.TRACKS[c].color}">${B.trackIcon(c)}</span><strong>${res.sum[c]}</strong><span>za ${P[ex[c]].za}</span><span class="who">${res.played.filter(v => v.card.c === c).map(v => `<span>${face(g.players[v.player])}<em>${v.card.v + v.somun}</em></span>`).join('')}${res.ghost && res.ghost.c === c ? `<span><svg viewBox="-80 -66 130 84">${B.TRAIN}</svg><em>${res.ghost.v}</em></span>` : ''}</span></div>`).join('')}</div>`; };

  async function weather(n) {
    const out = C.drawWeather(g, n), snow = out.filter(x => x === 'snow').length;
    play(snow ? 'snow' : 'sun'); drawBar(snow);
    const left = g.rules.storm - g.snow;
    toast(!snow ? 'Sunce. Pruga je čista.' : left ? `Snijeg! Još ${left} do zatvaranja pruge.` : 'Sedmi snijeg!');
    panel(`<h2>${snow ? 'Pada snijeg' : 'Sunčano je'}</h2><div class="disc">${out.map(x => x === 'snow' ? B.SNOWDISC : B.SUN).join('')}</div>`);
    await wait(1600);
  }

  const shelf = t => g.shelf[t];                         // postcards still lying in a town, with names
  async function tunnel() {
    if (!C.tunnelHere(g) || g.snow === 0) return;
    const boss = g.players[g.conductor], cards = shelf(g.pos), wordsOf = i => D.WORDS[cards[i][2]];
    setWait(`<h2>Tunel</h2><div class="say">${face(boss)}<span>${who(boss)} smišlja jednu riječ za jednu od ovih razglednica</span></div><div class="pcs">${cards.map(c => pcard(c, null)).join('')}</div>`);
    const clue = await ask(boss, async () => {
      play('turn');
      panel(`<h2>Tunel: ti smišljaš</h2><p>Potajno odaberi jednu razglednicu. Zatim reci jednu riječ, a ostali pogađaju.</p><div class="pcs">${cards.map((c, i) => pcard(c, i)).join('')}</div>`);
      const s = +await choice();
      panel(`<h2>Koju riječ ćeš reći?</h2><div class="pcs thin">${pcard(cards[s], null, 'sel')}</div><div class="words">${wordsOf(s).map(w => `<button data-v="w:${w}">${w}</button>`).join('')}</div><div class="own"><input id="ownWord" maxlength="16" autocomplete="off" placeholder="ili upiši svoju riječ" aria-label="Tvoja riječ"><button class="alt" data-v="own">Reci</button></div>`);
      return { s, w: (await choice()).slice(2) };
    }, () => { const s = Math.floor(g.r() * cards.length); return { s, w: C.pick(g.r, wordsOf(s)) }; });
    const secret = clue.s in cards ? clue.s : 0, word = String(clue.w).slice(0, 16), say = `<div class="say">${face(boss)}<span>${who(boss)}: <br><b>${esc(word)}</b></span></div>`;
    setWait(`<h2>Tunel</h2>${say}<div class="pcs">${cards.map(c => pcard(c, null)).join('')}</div>`);
    if (boss === me && online()) drawWait();
    const others = g.players.filter(p => p !== boss);
    const guess = await Promise.all(others.map(p => ask(p, async () => {
      play('turn');
      panel(`<h2>Koju razglednicu?</h2>${say}<div class="pcs">${cards.map((c, i) => pcard(c, i)).join('')}</div>`);
      return +await choice();
    }, () => { const fits = cards.map((c, i) => wordsOf(i).includes(word) ? i : -1).filter(i => i >= 0); return fits.length && g.r() < .75 ? C.pick(g.r, fits) : Math.floor(g.r() * cards.length); })));
    S.wait = null;
    const right = guess.filter(x => cards[x] && cards[x][2] === cards[secret][2]).length, won = right * 2 >= others.length;
    if (won) { C.tunnelWon(g); play('wish'); }
    drawBar();
    panel(`<h2>${won ? 'Pogodili ste, jedan snijeg se topi' : 'Ovaj put nije uspjelo'}</h2><p>Riječ je bila „${esc(word)}“. Tačno: ${right} od ${others.length}.</p><div class="pcs">${cards.map((c, i) => pcard(c, null, i === secret ? 'sel' : 'off', guess.some(x => x === i) ? `<span class="who">${others.filter((_, j) => guess[j] === i).map(p => `<span>${face(p)}</span>`).join('')}</span>` : '')).join('')}</div>`);
    await next('Dalje', 6500);
  }

  async function arrive() {
    toast(`Stigli smo ${P[g.pos].u}`);
    await tunnel();
    const got = C.grantWishes(g);
    if (me && got.includes(me.id)) { play('wish'); drawMine(); const v = C.wishValue(g, g.pos); panel(`<h2>Želja ti je ispunjena</h2><p>${g.pos} ti donosi ${v} ${plural(v, 'bod', 'boda', 'bodova')} ako stignete kući na vrijeme.</p>`); await next('Dalje', 3500); }
    const here = g.pos, placing = [], title = P[here].u[0].toUpperCase() + P[here].u.slice(1);
    for (const i of C.pickOrder(g)) {
      const p = g.players[i];
      if (!C.canTake(g, p)) {
        const s = C.noCard(g, p); drawCrew();
        if (p === me && !catching()) { panel(`<h2>${me.album.includes(null) ? 'Ovdje više nema razglednica' : 'Album ti je pun'}</h2><p>${s ? 'Umjesto razglednice dobijaš somun.' : 'Već imaš tri somuna.'}</p>`); await next('Dalje', 3000); }
        continue;
      }
      const cards = shelf(here), hint = g.round > 2 ? '' : '<p>Dvije iste vrste jedna do druge nose bod. Svih pet vrsta u albumu nosi četiri boda.</p>';
      let bot = null; const plan = () => { const t = C.botTake(g, p); return bot = { idx: cards.findIndex(c => c[0] === t.type), slot: t.slot }; };
      setWait(`<h2>${title}</h2><div class="say">${face(p)}<span>${who(p)} bira razglednicu</span></div><div class="pcs">${cards.map(c => pcard(c, null)).join('')}</div>`);
      let idx = await ask(p, async () => {
        play('turn'); panel(`<h2>Odaberi razglednicu</h2>${hint}<div class="pcs">${cards.map((c, k) => pcard(c, k)).join('')}</div>`);
        return +await choice();
      }, () => plan().idx);
      S.wait = null;
      if (!(idx in cards)) idx = 0;
      const card = cards.splice(idx, 1)[0]; g.cards[here].splice(g.cards[here].indexOf(card[0]), 1);
      const lay = slot => { const s = p.album[slot] === null ? slot : p.album.indexOf(null); p.album[s] = { type: card[0], town: here, card }; if (p === me) drawMine(); };
      const slotAsk = ask(p, async () => {
        panel(`<h2>Sada odaberi mjesto u albumu</h2>${hint}<div class="pcs thin">${pcard(card, null, 'sel')}</div>`);
        drawMine(card[0]); if (innerWidth < 900 && !FAST) $('album').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'end' });
        return +(await choice()).slice(4);
      }, () => bot ? bot.slot : C.slotFor(p.album, card[0], g.rules.setBonus).slot);
      if (p === me) { lay(await slotAsk); if (!FAST && !catching()) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); }
      else {
        placing.push(slotAsk.then(lay));                   // others may go on while this player looks for a place
        panel(`<h2>${title}</h2><div class="say">${face(p)}<span>${who(p)} uzima:<br><b>${esc(card[1])}</b></span></div>`); await wait(online() ? 1100 : 1000);
      }
    }
    setWait('<h2>Slažemo albume</h2>'); await Promise.all(placing); S.wait = null;
  }
  const go = async to => { const from = g.pos; lightExits(false); await ride(from, to); C.moveTo(g, to); };

  async function whistle() {
    const order = C.whistleOrder(g).map(i => g.players[i]).filter(p => p.whistles);
    if (!order.length) return;
    setWait('<h2>Hoće li neko zviždati?</h2>');
    const says = await Promise.all(order.map(p => ask(p, async () => {
      play('turn'); lightExits(true);
      panel(`<h2>Voziš još jednu stanicu?</h2><p>Potrošit ćeš jednu zviždaljku, a iz vreće izlaze dva diska.</p><div class="bot">${Object.entries(C.exits(g)).map(([c, t]) => `<button class="alt" data-v="${t}" style="background:${D.TRACKS[c].color}">Za ${P[t].za}</button>`).join('')}</div><button class="go" data-v="no">Ne, stajemo ovdje</button>`);
      const v = await choice(); lightExits(false); return v;
    }, () => C.botPush(g, p) || 'no')));
    S.wait = null; lightExits(false);
    const k = says.findIndex(t => Object.values(C.exits(g)).includes(t)); if (k < 0) return;
    const p = order[k], to = says[k];
    p.whistles--; drawCrew(); play('whistle'); toast(`${p === me ? 'Ti' : p.name}: idemo dalje, za ${P[to].za}!`);
    panel(`<h2>Zviždaljka!</h2><div class="say">${face(p)}<span>${p === me ? 'Vodiš' : esc(p.name) + ' vodi'} voz još jednu stanicu,<br><b>za ${P[to].za}</b></span></div>`);
    await wait(1500); await go(to); await weather(2);
    if (!C.lastChance(g)) await arrive();
  }

  async function playGame() {
    await chooseWishes(); drawAll();
    while (!g.over) {
      C.startRound(g); drawAll(); lightExits(true);
      const boss = g.players[g.conductor];
      toast(boss === me ? 'Ti si mašinovođa' : `${boss.name} je mašinovođa`);
      setWait('<h2>Glasovi stižu</h2>');
      const votes = await Promise.all(g.players.map(p => ask(p, askVote, () => C.botVote(g, p))));
      votes.forEach((v, i) => { if (!(v.card in g.players[i].hand)) v.card = 0; });
      const res = C.countVotes(g, votes.map(v => ({ card: v.card, somun: v.somun })));
      let win = res.best[0];
      if (res.best.length > 1) {
        setWait(`<h2>Izjednačeno, odlučuje ${who(boss)}</h2>${showVotes(res, -1)}`);
        win = +await ask(boss, async () => { panel(`<h2>Izjednačeno, ti odlučuješ</h2>${showVotes(res, -1)}<div class="bot">${res.best.map(c => `<button class="go" data-v="${c}">Za ${P[C.exits(g)[c]].za}</button>`).join('')}</div>`); return +await choice(); }, () => C.botTie(g, boss, res.best));
        if (!res.best.includes(win)) win = res.best[0];
      }
      S.wait = null;
      const to = C.exits(g)[win], html = showVotes(res, win); C.settleVote(g, res, win); drawCrew();
      const mv = me && res.played[me.id];
      panel(`<h2>Idemo za ${P[to].za}</h2>${res.best.length > 1 && boss !== me ? `<p>Bilo je izjednačeno, pa odlučuje ${esc(boss.name)}.</p>` : ''}${html}${mv && mv.consoled ? '<p>Tvoj smjer nije prošao. Dobijaš somun.</p>' : ''}`);
      await next('Kreni', 6000); play('whistle');
      await go(to); await weather(1);
      if (!C.lastChance(g)) { await arrive(); if (!C.checkEnd(g)) await whistle(); }
      C.checkEnd(g);
    }
    finish();
  }

  function finish() {
    S.wait = null; S.need = {}; drawAll(); toast(''); lightExits(false);
    const s = g.players.map(p => C.score(g, p)), top = Math.max(...s.map(x => x.total)), won = g.players.filter((p, i) => s[i].total === top);
    if (g.home) play('whistle');
    const row = (n, f) => `<tr><td>${n}</td>${s.map((x, i) => `<td class="${n === 'Ukupno' && x.total === top ? 'top' : ''}">${f(x, g.players[i])}</td>`).join('')}</tr>`;
    panel(`<h2>${g.home ? 'Stigli ste kući prije snijega' : 'Snijeg je zatvorio prugu'}</h2><p>${won.length > 1 ? 'Izjednačeno: ' + won.map(who).join(' i ') : won[0] === me ? 'Pobjeda je tvoja' : 'Najviše bodova: ' + who(won[0])}.${g.home ? '' : ' Želje zato vrijede upola.'}</p>
      <div class="tbl"><table class="score"><thead><tr><th></th>${g.players.map(p => `<th>${face(p)}${who(p)}</th>`).join('')}</tr></thead><tbody>${row('Razglednice', x => x.cards)}${row('Parovi', x => x.pairs)}${row('Svih pet vrsta', x => x.set)}${row('Želje', (x, p) => `${x.wishes}<br><span class="small">${p.seen.length}/${p.wishes.length}</span>`)}${row('Ukupno', x => x.total)}</tbody></table></div>
      <div class="bot"><button class="go" id="again">Igraj ponovo</button><button class="alt" id="toStart">${online() ? 'Nazad u sobu' : 'Početak'}</button></div>`);
    $('again').onclick = () => online() ? depart() : begin(S.start.players, Math.floor(Math.random() * 2 ** 31));
    $('toStart').onclick = () => { run++; dropChoice(); online() ? showLobby() : showHome(); };
    window.CIRO_DONE = { home: g.home, round: g.round, score: s.map(x => x.total), n: S.n };
  }

  /* ---------- starting ---------- */
  function begin(players, seed, k = S.k + 1, log = {}) {
    run++; dropChoice();
    Object.assign(S, { k, start: { seed, players }, log, n: 0, need: {}, waiters: {}, wait: null, sent: {}, auto: {}, replayTo: Math.max(-1, ...Object.keys(log).map(Number)) + 1 });
    window.CIRO_DONE = null;
    g = C.newGame(map, players.map(p => ({ name: cleanName(p.name) || 'Putnik', av: A.clean(p.av), junior: !!p.jr, bot: !!p.bot, pid: p.id, skill: p.bot ? (players.some(x => x.jr) ? .6 : .9) : 1 })), seed);
    g.shelf = Object.fromEntries(Object.entries(D.CARDS).map(([t, l]) => [t, l.map(c => c.slice())]));
    me = g.players.find(p => p.pid === mine.id) || null;
    $('start').hidden = true; $('game').hidden = false; $('net').hidden = !online(); facing = P[g.pos].x > 520 ? -1 : 1;
    putTrain(P[g.pos].x, P[g.pos].y); lightExits(false); panel(''); drawAll(); scrollTo(0, 0);
    toast(me ? `Polazak: ${g.pos}` : 'Gledaš ovu vožnju'); keepAwake(); window.CIRO_G = g; window.CIRO_S = S;
    const id = run;
    playGame().catch(e => { if (id !== run) return; console.error(e); window.CIRO_ERR = String(e.stack || e); panel('<h2>Igra je stala zbog greške</h2><p>Osvježi stranicu. Ako ste u sobi, vraćaš se u istu vožnju.</p>'); });
  }
  let lock = null;
  async function keepAwake() { try { if ('wakeLock' in navigator && !document.hidden) lock = await navigator.wakeLock.request('screen'); } catch (e) { lock = null; } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (g && !$('game').hidden) keepAwake(); beat(); } });

  /* ---------- the room ---------- */
  const alive = id => id === mine.id || (room.seen[id] && Date.now() - room.seen[id].at < 14000);
  const people = () => [Object.assign({}, mine, { host: room.host, first: room.first })].concat(Object.values(room.seen).filter(p => alive(p.id))).sort((a, b) => (b.host - a.host) || a.first - b.first || (a.id < b.id ? -1 : 1));
  const botList = n => A.BOTS.slice(0, n).map((b, i) => ({ id: 'bot' + i, name: b.name, av: b.av, bot: true }));
  const count = () => Object.keys(S.log).length;
  const beat = () => { if (online()) room.net.send({ t: 'hb', id: mine.id, name: mine.name, av: mine.av, jr: mine.jr, host: room.host, bots: room.bots, first: room.first, k: S.k, c: count() }); };
  function sendLog() { if (S.start && Date.now() - room.lastLog > 1500) { room.lastLog = Date.now(); room.net.send({ t: 'log', k: S.k, start: S.start, log: S.log }); } }
  function onMessage(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hb' && typeof m.id === 'string') {
      if (m.id === mine.id) return;
      const fresh = !alive(m.id); room.seen[m.id] = { id: m.id, name: cleanName(m.name) || 'Putnik', av: A.clean(m.av), jr: !!m.jr, host: !!m.host, bots: m.bots | 0, first: +m.first || 0, at: Date.now() };
      if (fresh) beat();
      if (m.k < S.k || (m.k === S.k && m.c < count())) setTimeout(sendLog, Math.random() * 500);
      drawLobby(); if (fresh) drawCrew();
    } else if (m.t === 'bye') { if (room.seen[m.id]) room.seen[m.id].at = 0; drawLobby(); drawCrew(); }
    else if (m.t === 'start' && m.k > S.k && okStart(m.start)) begin(m.start.players, m.start.seed, m.k);
    else if (m.t === 'in' && m.k === S.k) put(m.n, m.v);
    else if (m.t === 'log') {
      room.lastLog = Date.now();
      if (!m.log || !okStart(m.start)) return;
      if (m.k > S.k) begin(m.start.players, m.start.seed, m.k, m.log);
      else if (m.k === S.k) Object.keys(m.log).forEach(n => put(+n, m.log[n]));
    }
  }
  const okStart = s => s && Array.isArray(s.players) && s.players.length > 1 && s.players.length <= 5 && Number.isFinite(s.seed);
  setInterval(() => {                                    // stay visible, repeat a choice that got lost
    if (!online()) return; beat(); drawLobby(); drawCrew();
    Object.keys(S.sent).forEach(n => { if (n in S.log) delete S.sent[n]; else room.net.send(S.sent[n]); });
  }, 3000);
  addEventListener('pagehide', () => { if (online()) room.net.send({ t: 'bye', id: mine.id }); });

  async function enterRoom(code, host) {
    say('Povezujem se…'); busy(true);
    try {
      room.code = code || await CiroNet.newCode();
      Object.assign(room, { host, bots: 0, seen: {}, first: Date.now(), lastLog: 0 }); S.k = 0; S.start = null; S.log = {};
      const net = await CiroNet.join(room.code, onMessage, up => $('net').classList.toggle('bad', !up));
      room.net = net; try { history.replaceState(null, '', '#' + room.code); } catch (e) { location.hash = room.code; }
      if (host) store.set('soba', room.code);
      say(''); beat(); showLobby(); keepAwake();
    } catch (e) { if (window.CIRO_DEBUG) console.warn(e); say('Veza nije uspjela. Provjeri internet i pokušaj ponovo.'); room.net = null; }
    busy(false);
  }
  function depart() {
    const list = people().slice(0, 5).map(p => ({ id: p.id, name: p.name, av: p.av, jr: p.jr })), all = list.concat(botList(Math.min(room.bots, 5 - list.length)));
    if (all.length < 2) return;
    room.net.send({ t: 'start', k: S.k + 1, start: { seed: Math.floor(Math.random() * 2 ** 31), players: all } });
  }
  const link = () => location.href.split('#')[0] + '#' + room.code;
  function drawLobby() {
    if ($('lobby').hidden || $('start').hidden) return;
    const all = people(), boss = all.find(p => p.host), lead = room.host || !boss, inside = all.slice(0, 5);
    if (!room.host && boss && boss.id !== mine.id) room.bots = boss.bots;
    room.bots = Math.max(0, Math.min(room.bots, 5 - inside.length, 4));
    const seats = inside.concat(botList(room.bots));
    $('seats').innerHTML = Array.from({ length: 5 }, (_, i) => seats[i] ? `<div class="seat">${i === 0 ? B.CAP : ''}<div class="win">${A.avatar(seats[i].av)}</div><b>${seats[i].id === mine.id ? 'Ti' : esc(seats[i].name)}</b></div>` : '<div class="seat free"><div class="win" aria-label="Slobodno mjesto"><i></i></div></div>').join('');
    $('botRow').hidden = !lead; $('botN').textContent = room.bots; $('botLess').disabled = !room.bots; $('botMore').disabled = room.bots >= 4 || seats.length >= 5;
    $('depart').hidden = !lead; $('depart').disabled = seats.length < 2;
    $('lobbyNote').textContent = lead ? (seats.length < 2 ? 'Voz kreće kad uđe još neko, ili dodaj putnika kojeg vodi računar.' : 'Kreni kad su svi tu. Najviše pet putnika.') : `Vožnju pokreće ${boss.name}.`;
  }
  function showLobby() {
    $('game').hidden = true; $('start').hidden = false; $('home').hidden = true; $('lobby').hidden = false; $('code').textContent = room.code;
    const q = qrcode(0, 'M'); q.addData(link()); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    drawLobby(); scrollTo(0, 0);
  }
  function showHome() { $('game').hidden = true; $('start').hidden = false; $('lobby').hidden = true; $('home').hidden = false; invite(); scrollTo(0, 0); }

  /* ---------- start screen ---------- */
  const say = t => { $('msg').textContent = t; }, busy = b => ['enter', 'make', 'solo', 'codeGo'].forEach(i => { $(i).disabled = b; });
  let part = 2;
  function drawMaker() {
    $('lookIn').innerHTML = A.avatar(mine.av);
    $('tabs').innerHTML = A.PARTS.map((p, i) => `<button data-i="${i}" aria-pressed="${i === part}">${p.name}</button>`).join('');
    $('opts').innerHTML = Array.from({ length: A.PARTS[part].n }, (_, v) => { const a = mine.av.slice(); a[part] = v; return `<button data-o="${v}" aria-pressed="${v === mine.av[part]}" aria-label="${A.PARTS[part].name} ${v + 1}">${A.avatar(a)}</button>`; }).join('');
    $('junior').setAttribute('aria-pressed', mine.jr);
  }
  const invited = () => { const c = CiroNet.cleanCode(location.hash.slice(1)); return CiroNet.validCode(c) ? c : ''; };
  function invite() {
    const c = invited(); $('enter').hidden = !c; $('enter').textContent = `Uđi u sobu ${c}`;
    $('make').className = c ? 'alt' : 'go'; $('make').textContent = c ? 'Napravi novu sobu' : 'Igraj s prijateljima'; $('codeRow').hidden = !!c;
    $('hello').textContent = c ? 'Čekaju te u vozu. Napravi svog putnika' : 'Napravi svog putnika';
  }
  const ready = () => { mine.name = cleanName($('nm').value); if (!mine.name) { say('Upiši ime, da te ostali prepoznaju.'); $('nm').focus(); return false; } saveMe(); say(''); return true; };
  $('nm').value = mine.name; drawMaker(); invite(); sndIcon();
  $('tabs').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { part = +b.dataset.i; drawMaker(); } };
  $('opts').onclick = e => { const b = e.target.closest('[data-o]'); if (b) { mine.av[part] = +b.dataset.o; drawMaker(); saveMe(); } };
  $('dice').onclick = () => { mine.av = A.random(); drawMaker(); saveMe(); };
  $('junior').onclick = () => { mine.jr = !mine.jr; drawMaker(); saveMe(); };
  $('enter').onclick = () => { if (ready()) enterRoom(invited(), store.get('soba') === invited()); };
  $('make').onclick = () => { if (ready()) enterRoom('', true); };
  $('codeGo').onclick = () => { const c = CiroNet.cleanCode($('codeIn').value); if (!CiroNet.validCode(c)) { say('Kod ima pet znakova, na primjer onako kako piše u sobi.'); return; } if (ready()) enterRoom(c, false); };
  $('codeIn').onkeydown = e => { if (e.key === 'Enter') $('codeGo').click(); };
  $('solo').onclick = () => { mine.name = cleanName($('nm').value) || 'Ti'; saveMe(); play('whistle'); begin([{ id: mine.id, name: mine.name, av: mine.av, jr: mine.jr }].concat(botList(window.CIRO_BOTS || 2)), window.CIRO_SEED || Math.floor(Math.random() * 2 ** 31)); };
  $('botLess').onclick = () => { room.bots--; drawLobby(); beat(); }; $('botMore').onclick = () => { room.bots++; drawLobby(); beat(); };
  $('depart').onclick = () => { play('whistle'); depart(); };
  $('leave').onclick = () => { if (room.net) { const n = room.net; n.send({ t: 'bye', id: mine.id }); room.net = null; setTimeout(() => n.close(), 400); } try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; } S.k = 0; S.start = null; showHome(); };
  $('send').onclick = async () => {
    const text = 'Uđi u voz, igramo Ćiru:', url = link();
    try { if (navigator.share) { await navigator.share({ title: 'Ćiro', text, url }); return; } await navigator.clipboard.writeText(url); $('send').textContent = 'Link je kopiran'; } catch (e) { if (e && e.name === 'AbortError') return; $('send').textContent = url; }
    setTimeout(() => { $('send').textContent = 'Pošalji link'; }, 3500);
  };
  addEventListener('hashchange', () => { if (!online()) invite(); });
  $('rulesBtn').onclick = $('help').onclick = () => { $('rules').showModal(); $('rules').scrollTop = 0; };
  $('closeRules').onclick = () => $('rules').close();
  $('snd').onclick = () => { sound = !sound; sndIcon(); };
}
