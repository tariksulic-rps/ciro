/* Ćiro: towns, track lines, postcards and their drawings. */
(function (root) {
  /* postcard types */
  const TYPES = [
    { name: 'Znamenitost', color: '#e2574a', dark: '#a5332b' },
    { name: 'Priroda', color: '#3f9b62', dark: '#24693f' },
    { name: 'Hrana', color: '#eeb43a', dark: '#96680b' },
    { name: 'Zanat', color: '#3a86bd', dark: '#1f5884' },
    { name: 'Priča', color: '#9a5a9c', dark: '#673969' },
  ];
  const TRACKS = [
    { name: 'Rijeka', color: '#2d86c9' },
    { name: 'Planina', color: '#c9643b' },
    { name: 'Šuma', color: '#2f8a4e' },
  ];
  /* x, y on the board; lab: where the name plate sits (dx, dy); za = "za ...", u = "stigli smo ..." */
  const TOWNS = {
    'Bihać':      { x: 92, y: 142, lab: [12, -38], za: 'Bihać', u: 'u Bihać' },
    'Banja Luka': { x: 308, y: 132, lab: [0, -36], za: 'Banju Luku', u: 'u Banju Luku' },
    'Doboj':      { x: 463, y: 150, lab: [0, -36], za: 'Doboj', u: 'u Doboj' },
    'Tuzla':      { x: 563, y: 204, lab: [6, 38], za: 'Tuzlu', u: 'u Tuzlu' },
    'Bijeljina':  { x: 650, y: 146, lab: [-6, -36], za: 'Bijeljinu', u: 'u Bijeljinu' },
    'Jajce':      { x: 306, y: 246, lab: [-58, 4], za: 'Jajce', u: 'u Jajce' },
    'Travnik':    { x: 396, y: 268, lab: [34, -34], za: 'Travnik', u: 'u Travnik' },
    'Livno':      { x: 262, y: 366, lab: [-20, 38], za: 'Livno', u: 'u Livno' },
    'Sarajevo':   { x: 518, y: 344, lab: [6, -44], za: 'Sarajevo', u: 'u Sarajevo' },
    'Višegrad':   { x: 668, y: 362, lab: [-28, 38], za: 'Višegrad', u: 'u Višegrad' },
    'Konjic':     { x: 436, y: 396, lab: [-62, -8], za: 'Konjic', u: 'u Konjic' },
    'Mostar':     { x: 404, y: 476, lab: [-66, 4], za: 'Mostar', u: 'u Mostar' },
    'Sutjeska':   { x: 570, y: 462, lab: [74, 6], za: 'Sutjesku', u: 'na Sutjesku' },
    'Neum':       { x: 384, y: 566, lab: [-58, 10], za: 'Neum', u: 'u Neum' },
    'Trebinje':   { x: 508, y: 606, lab: [74, 2], za: 'Trebinje', u: 'u Trebinje' },
  };
  /* a, b, colour (0 river, 1 mountain, 2 forest), bend of the line */
  const EDGES = [
    ['Sarajevo', 'Konjic', 0, 10], ['Sarajevo', 'Višegrad', 1, -14], ['Sarajevo', 'Travnik', 2, 12],
    ['Konjic', 'Mostar', 2, 8], ['Konjic', 'Sutjeska', 1, -12], ['Mostar', 'Neum', 0, 10],
    ['Mostar', 'Livno', 1, -14], ['Neum', 'Trebinje', 1, 12], ['Trebinje', 'Sutjeska', 0, 14],
    ['Sutjeska', 'Višegrad', 2, 12], ['Višegrad', 'Bijeljina', 0, 16], ['Bijeljina', 'Tuzla', 2, 8],
    ['Tuzla', 'Doboj', 1, 8], ['Doboj', 'Banja Luka', 2, 12], ['Doboj', 'Travnik', 0, -10],
    ['Banja Luka', 'Bihać', 1, 12], ['Banja Luka', 'Jajce', 0, 8], ['Bihać', 'Livno', 0, 20],
    ['Jajce', 'Travnik', 1, 8], ['Jajce', 'Bihać', 2, -14],
  ];
  /* town: [type, name, drawing] */
  const CARDS = {
    'Sarajevo': [[0, 'Sebilj', 'fountain'], [0, 'Vijećnica', 'hall'], [1, 'Vrelo Bosne', 'spring'], [2, 'Ćevapi u somunu', 'cevapi'], [3, 'Bakreni ibrik', 'pot']],
    'Mostar': [[0, 'Stari most', 'bridge1'], [1, 'Vrelo Bune', 'spring'], [2, 'Slatke smokve', 'figs'], [3, 'Kujundžiluk', 'ring'], [4, 'Skakači s mosta', 'diver']],
    'Konjic': [[0, 'Stara ćuprija', 'bridge3'], [1, 'Boračko jezero', 'lake'], [3, 'Rezbarena škrinja', 'chest'], [3, 'Drvorezbar', 'chisel'], [4, 'Konj koji je dao ime gradu', 'horse']],
    'Višegrad': [[0, 'Most na Drini', 'bridge5'], [1, 'Kanjon Drine', 'canyon'], [3, 'Splavari', 'raft'], [4, 'Knjiga o mostu', 'book'], [4, 'Ćiro se vratio', 'train']],
    'Travnik': [[0, 'Tvrđava', 'fort'], [1, 'Plava voda', 'spring'], [2, 'Vlašićki sir', 'cheese'], [2, 'Travnički ćevapi', 'cevapi'], [3, 'Vuna s Vlašića', 'wool']],
    'Jajce': [[0, 'Jajačka tvrđava', 'fort'], [1, 'Vodopad Plive', 'waterfall'], [1, 'Plivsko jezero', 'lake'], [3, 'Mlinčići', 'mill'], [4, 'Grad kraljeva', 'crown']],
    'Banja Luka': [[0, 'Kastel', 'fort'], [1, 'Vrbas', 'canyon'], [2, 'Banjalučki ćevap', 'cevapi'], [3, 'Dajak čamac', 'boat'], [4, 'Safikada', 'heart']],
    'Bihać': [[0, 'Kapetanova kula', 'tower'], [1, 'Štrbački buk', 'waterfall'], [1, 'Otoci na Uni', 'lake'], [3, 'Mlinovi na Uni', 'mill'], [4, 'Kako je Una dobila ime', 'helmet']],
    'Livno': [[1, 'Divlji konji', 'horse'], [1, 'Buško jezero', 'lake'], [2, 'Livanjski sir', 'cheese'], [3, 'Kosci', 'scythe'], [4, 'Konji bez gospodara', 'horse']],
    'Tuzla': [[1, 'Panonska jezera', 'lake'], [2, 'So', 'salt'], [2, 'Pita', 'pita'], [3, 'Solari', 'salt'], [4, 'Grad na soli', 'sea']],
    'Bijeljina': [[0, 'Etno selo', 'house'], [2, 'Semberski kupus', 'cabbage'], [2, 'Kukuruz', 'corn'], [3, 'Stara vodenica', 'mill'], [4, 'Guslar Filip Višnjić', 'gusle']],
    'Doboj': [[0, 'Gradina', 'fort'], [2, 'Pekmez od šljiva', 'plums'], [3, 'Željezničari', 'signal'], [4, 'Rimski vojnici', 'helmet'], [4, 'Velika raskrsnica', 'train']],
    'Sutjeska': [[0, 'Spomenik na Tjentištu', 'monument'], [1, 'Prašuma Perućica', 'forest'], [1, 'Vodopad Skakavac', 'waterfall'], [2, 'Šumske borovnice', 'berries'], [4, 'Vila sa Zelengore', 'fairy']],
    'Trebinje': [[0, 'Arslanagića most', 'bridge3'], [0, 'Stari grad', 'tower'], [2, 'Grožđe', 'grapes'], [3, 'Dolap', 'wheel'], [4, 'Most koji se preselio', 'bridge1']],
    'Neum': [[1, 'Jadransko more', 'sea'], [2, 'Masline', 'olives'], [2, 'Školjke', 'shell'], [3, 'Ribarska mreža', 'net'], [4, 'Jedini grad na moru', 'boat']],
  };
  const STARTS = ['Bihać', 'Banja Luka', 'Tuzla', 'Bijeljina', 'Neum', 'Trebinje'];
  const TUNNELS = ['Konjic', 'Višegrad', 'Jajce', 'Tuzla'];

  /* clue words for the tunnel game, by drawing */
  const WORDS = {
    fountain: ['voda', 'golubovi', 'drvo'], hall: ['knjige', 'prozori', 'visoko'], spring: ['voda', 'hladno', 'tišina'], cevapi: ['miris', 'glad', 'toplo'],
    pot: ['kahva', 'toplo', 'metal'], bridge1: ['kamen', 'visoko', 'luk'], bridge3: ['kamen', 'voda', 'luk'], bridge5: ['kamen', 'dugo', 'voda'], figs: ['slatko', 'ljeto', 'drvo'],
    ring: ['sjaj', 'metal', 'poklon'], diver: ['skok', 'hrabrost', 'visoko'], lake: ['voda', 'tišina', 'ljeto'], chest: ['drvo', 'tajna', 'poklon'], chisel: ['drvo', 'ruke', 'strpljenje'],
    horse: ['trka', 'sloboda', 'griva'], canyon: ['visoko', 'voda', 'duboko'], raft: ['drvo', 'voda', 'hrabrost'], book: ['riječi', 'tišina', 'dugo'], train: ['dim', 'put', 'zvuk'],
    fort: ['kamen', 'visoko', 'straža'], cheese: ['mlijeko', 'glad', 'bijelo'], wool: ['toplo', 'meko', 'bijelo'], waterfall: ['voda', 'buka', 'visoko'], mill: ['brašno', 'voda', 'drvo'],
    crown: ['sjaj', 'kralj', 'tajna'], boat: ['voda', 'put', 'drvo'], heart: ['ljubav', 'tuga', 'tajna'], tower: ['kamen', 'straža', 'visoko'], helmet: ['vojska', 'metal', 'hrabrost'],
    scythe: ['trava', 'ljeto', 'ruke'], salt: ['bijelo', 'slano', 'more'], pita: ['toplo', 'glad', 'nana'], sea: ['slano', 'ljeto', 'duboko'], house: ['krov', 'nana', 'drvo'],
    cabbage: ['zeleno', 'list', 'zima'], corn: ['žuto', 'polje', 'ljeto'], gusle: ['pjesma', 'drvo', 'zvuk'], plums: ['slatko', 'zima', 'nana'], signal: ['stani', 'put', 'zvuk'],
    monument: ['kamen', 'sjećanje', 'planina'], forest: ['zeleno', 'tišina', 'drvo'], berries: ['plavo', 'slatko', 'šuma'], fairy: ['čarolija', 'ples', 'tajna'], grapes: ['slatko', 'sunce', 'list'],
    wheel: ['krug', 'voda', 'drvo'], olives: ['zeleno', 'ulje', 'sunce'], shell: ['more', 'biser', 'tajna'], net: ['ribe', 'more', 'strpljenje'],
  };

  /* drawings: 120 x 84, flat shapes */
  const c = { w: '#fff6e6', d: '#17363c', r: '#c93a2e', y: '#f3c04b', b: '#4aa3d8', lb: '#bfe3f2', g: '#3f8f52', dg: '#25613a', lg: '#8cc56a', n: '#8a5630', ln: '#c98d57', s: '#d9d2c3', ds: '#a79d8b', p: '#6f4a8e' };
  const R = (x, y, w, h, f, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const O = (x, y, r, f, ry) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry || r}" fill="${f}"/>`;
  const P = (d, f) => `<path d="${d}" fill="${f}"/>`;
  const L = (d, s, w = 3) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const water = (y = 62) => R(0, y, 120, 84 - y, c.b) + L(`M8 ${y + 8}q6-5 12 0t12 0M52 ${y + 14}q6-5 12 0t12 0M88 ${y + 7}q6-5 12 0t12 0`, c.lb, 2.5);
  const ground = (f = c.lg, y = 64) => P(`M0 ${y}Q60 ${y - 10} 120 ${y}V84H0z`, f);
  const hills = P('M0 60L26 26L46 48L70 18L96 46L108 34L120 48V84H0z', c.dg) + P('M70 18L60 31L68 35L74 30L82 32z', c.w) + P('M26 26L18 36L26 40L34 35z', c.w);
  const plate = O(60, 62, 44, '#fff', 12) + O(60, 60, 34, '#e9eff0', 8);
  const bridge = n => { const w = 108 / n; return hills + water(60) + P(`M4 ${n === 1 ? 44 : 38}Q60 ${n === 1 ? 8 : 28} 116 ${n === 1 ? 44 : 38}V66H4z`, c.s) + L(`M4 ${n === 1 ? 44 : 38}Q60 ${n === 1 ? 8 : 28} 116 ${n === 1 ? 44 : 38}`, c.w, 4) + rep(n, i => { const a = 6 + i * w + 5, b = a + w - 10, t = n === 1 ? 22 : 46; return P(`M${a} 68V${n === 1 ? 58 : 60}Q${(a + b) / 2} ${t - 6} ${b} ${n === 1 ? 58 : 60}V68z`, c.b); }); };
  const fort = ground(c.dg, 58) + R(18, 36, 84, 28, c.s) + rep(7, i => R(18 + i * 12.6, 30, 7, 8, c.s)) + R(12, 22, 20, 42, c.ds) + R(88, 22, 20, 42, c.ds) + rep(3, i => R(12 + i * 7.5, 16, 5, 8, c.ds) + R(88 + i * 7.5, 16, 5, 8, c.ds)) + P('M52 64V52Q60 42 68 52V64z', c.d) + L('M60 30V12', c.d, 2) + P('M60 12L76 17L60 22z', c.r);
  const horse = ground(c.lg, 66) + P('M34 44Q38 34 58 36Q72 38 78 26L82 16L88 14L89 19Q100 24 103 32L98 37L90 33Q90 46 82 52L82 72H76L74 56Q60 60 48 55L44 72H38L38 54Q32 52 34 44z', c.n) + P('M82 15Q70 18 68 34L76 34Q80 26 84 20z', c.d) + P('M35 44Q24 46 24 62Q32 58 38 50z', c.d) + O(92, 24, 1.6, c.w);
  const mill = hills + ground(c.lg, 60) + water(72) + R(34, 40, 46, 30, c.n) + P('M26 42L57 16L88 42z', c.d) + rep(4, i => R(36 + i * 12, 40, 1.8, 30, c.ln)) + R(50, 50, 13, 20, c.w) + L('M96 44V74M81 59H111M85 48L107 70M107 48L85 70', c.ln, 3.5) + `<circle cx="96" cy="59" r="14" fill="none" stroke="${c.ln}" stroke-width="4"/>`;
  const cevapi = plate + P('M22 56Q22 34 60 32Q98 34 98 56Q60 66 22 56z', '#e7b36a') + P('M30 52Q60 42 90 52L86 58Q60 50 34 58z', c.w) + rep(5, i => `<rect x="${32 + i * 12}" y="40" width="9" height="22" rx="4.5" fill="#74391f" transform="rotate(-24 ${36 + i * 12} 51)"/>`) + O(94, 62, 6, c.w, 4) + O(22, 64, 5, '#d98cc0', 3.5) + O(29, 67, 4, '#f2d7ea', 3);
  const drop = (x, y, f, r) => O(x, y, r, f) + O(x - r * .3, y - r * .35, r * .25, 'rgba(255,255,255,.75)');
  const ART = {
    fountain: ground(c.s, 62) + R(42, 40, 36, 28, c.n, 3) + R(47, 44, 26, 18, c.ln, 2) + rep(4, i => R(48 + i * 6.6, 44, 2.4, 18, c.n)) + P('M28 42Q32 24 60 14Q88 24 92 42z', '#5e8f86') + P('M52 18Q60 2 68 18z', '#7fb3a8') + L('M60 8V2', c.d, 2) + R(36, 66, 48, 6, c.ds, 2) + P('M14 60q5-7 10-2l4-2-3 6q-6 5-11-4z', c.w) + P('M98 64q5-7 10-2l4-2-3 6q-6 5-11-4z', c.w),
    hall: ground(c.s, 70) + R(16, 26, 88, 46, '#e8923f') + rep(4, i => R(16, 32 + i * 10, 88, 4, c.y)) + R(46, 16, 28, 56, '#d9792f') + P('M46 16Q60 2 74 16z', '#5e8f86') + rep(5, i => i === 2 ? '' : P(`M${21 + i * 17} 60V46Q${26 + i * 17} 38 ${31 + i * 17} 46V60z`, c.d)) + P('M52 72V46Q60 34 68 46V72z', c.d),
    spring: hills + P('M36 62Q38 36 60 34Q84 36 86 62z', c.ds) + P('M48 62Q50 46 61 45Q73 46 75 62z', c.d) + water(60) + P('M50 60Q60 54 74 60L84 84H38z', c.lb),
    cevapi, 
    pot: O(60, 74, 30, c.d, 5) + P('M42 72Q34 48 50 38L48 24H70L68 38Q86 48 78 72z', c.ln) + P('M50 38H68L70 30H48z', c.n) + P('M50 24Q59 10 68 24z', c.ln) + O(59, 14, 3, c.n) + L('M76 44Q98 38 92 60Q88 70 78 66', c.n, 5) + P('M44 50L24 34L30 30L48 42z', c.ln) + L('M46 58Q60 64 76 58', c.y, 3),
    bridge1: bridge(1), bridge3: bridge(3), bridge5: bridge(5),
    figs: ground(c.lg, 70) + P('M20 34Q50 4 94 24Q66 26 60 40Q44 28 20 34z', c.g) + [[42, 54], [66, 58], [88, 48]].map(([x, y]) => P(`M${x} ${y - 20}Q${x + 4} ${y - 8} ${x + 13} ${y + 2}Q${x + 12} ${y + 16} ${x} ${y + 16}Q${x - 12} ${y + 16} ${x - 13} ${y + 2}Q${x - 4} ${y - 8} ${x} ${y - 20}z`, c.p) + L(`M${x - 5} ${y - 2}Q${x - 7} ${y + 6} ${x - 4} ${y + 11}`, '#b896cf', 2)).join(''),
    ring: O(60, 72, 28, 'rgba(0,0,0,.2)', 5) + `<circle cx="60" cy="50" r="21" fill="none" stroke="${c.y}" stroke-width="8"/>` + P('M46 22L53 12H67L74 22L60 36z', c.lb) + P('M53 12L60 22L67 12zM46 22H60L60 36z', c.b) + L('M92 18v12M86 24h12M24 30v10M19 35h10', c.w, 2.5),
    diver: P('M0 24Q24 12 50 30V84H0z', c.s) + L('M0 24Q24 12 50 30', c.w, 4) + water(66) + P('M70 26L98 12L100 17L78 32L92 38L90 43L70 38z', '#e9b48a') + O(66, 32, 6, '#e9b48a') + P('M84 27L78 32L92 38L97 33z', c.r) + L('M60 46l-4 8M70 48l-3 9', c.w, 2.5),
    lake: hills + water(54) + P('M14 60Q22 54 36 58Q34 64 18 64z', c.g) + P('M82 70L104 70L98 77H88z', c.r) + L('M93 70V54', c.d, 2) + P('M94 54L106 67H94z', c.w),
    chest: O(60, 76, 40, 'rgba(0,0,0,.2)', 5) + R(22, 40, 76, 34, c.n, 3) + P('M22 42Q22 22 40 22H80Q98 22 98 42z', c.ln) + R(20, 39, 80, 5, c.d) + [38, 82].map(x => `<circle cx="${x}" cy="59" r="8" fill="none" stroke="${c.ln}" stroke-width="2.5"/>` + L(`M${x - 8} 59h16M${x} 51v16`, c.ln, 2)).join('') + R(54, 40, 12, 14, c.y, 2) + O(60, 47, 2, c.d),
    chisel: R(12, 50, 96, 24, c.ln, 3) + L('M20 62q8-10 16 0t16 0t16 0t16 0t16 0', c.n, 3) + `<g transform="rotate(32 74 30)">` + R(66, 0, 14, 26, c.r, 5) + R(69, 26, 8, 22, c.ds) + P('M69 48H77L73 56z', c.ds) + '</g>' + L('M30 44q6-12 12-4q2 8-6 6', c.n, 3),
    horse, 
    canyon: P('M0 0H40L34 30L46 52L40 84H0z', c.ds) + P('M120 0H82L88 26L76 50L82 84H120z', c.s) + P('M0 0H40L38 12L0 20zM120 0H82L84 10L120 18z', c.g) + P('M46 52L76 50L82 84H40z', c.b) + L('M52 62q5-4 9 0t9 0M48 74q6-4 12 0t12 0', c.lb, 2.5),
    raft: hills + water(52) + `<g transform="rotate(-4 60 66)">` + rep(5, i => R(22, 56 + i * 4.6, 76, 4, i % 2 ? c.n : c.ln, 2)) + '</g>' + R(56, 32, 9, 22, c.r, 3) + O(60, 27, 6, '#e9b48a') + P('M53 25Q60 14 67 25z', c.d) + L('M68 34L100 18M68 34L46 62', c.d, 2.5),
    book: O(60, 74, 44, 'rgba(0,0,0,.2)', 5) + P('M14 24Q38 14 60 26Q82 14 106 24V70Q82 60 60 72Q38 60 14 70z', c.r) + P('M20 22Q40 14 60 26V66Q40 56 20 64z', c.w) + P('M100 22Q80 14 60 26V66Q80 56 100 64z', '#f1e4cb') + L('M27 30q12-4 25 3M27 39q12-4 25 3M27 48q12-4 25 3', c.ds, 2) + P('M68 48Q80 34 94 46L94 52Q88 44 81 46Q73 47 70 53z', c.ds),
    train: '', // filled in by the game with the real train
    fort,
    cheese: O(60, 72, 42, c.n, 6) + P('M22 40Q60 20 98 40V64Q60 78 22 64z', c.y) + O(60, 40, 38, '#fbe08c', 11) + P('M60 40L98 36V60L66 70z', '#fff3c4') + O(80, 52, 4, c.y) + O(72, 60, 3, c.y) + O(90, 48, 2.5, c.y),
    wool: O(60, 74, 34, 'rgba(0,0,0,.18)', 5) + O(56, 48, 26, c.w) + L('M34 40Q56 28 78 40M32 50Q56 38 81 50M36 60Q56 50 77 60M46 26Q36 48 48 71M66 25Q76 48 64 71', c.ds, 2.5) + L('M78 62Q100 78 108 62', c.w, 3.5) + L('M22 20L88 74', c.n, 3.5) + O(21, 19, 4, c.r),
    waterfall: R(0, 0, 120, 84, 'none') + P('M0 24H120V84H0z', c.dg) + P('M0 24H36V62L0 70zM86 24H120V70L86 62z', c.ds) + P('M34 22H88V66H34z', c.b) + rep(5, i => L(`M${41 + i * 10} 26V${58 + (i % 2) * 5}`, c.lb, 4)) + water(66) + rep(6, i => O(36 + i * 10, 67, 7, c.w, 4)) + P('M0 24Q18 8 36 24zM86 24Q104 10 120 24z', c.g),
    mill,
    crown: O(60, 72, 34, 'rgba(0,0,0,.2)', 5) + P('M26 66L20 26L42 44L60 16L78 44L100 26L94 66z', c.y) + R(26, 60, 68, 9, '#d99a1f', 2) + O(20, 24, 5, c.r) + O(60, 14, 5, c.r) + O(100, 24, 5, c.r) + drop(44, 64, c.b, 3.5) + drop(60, 64, c.r, 3.5) + drop(76, 64, c.b, 3.5),
    boat: hills + water(56) + P('M16 58Q60 70 104 56Q96 76 60 76Q26 76 16 58z', c.n) + P('M16 58Q60 70 104 56L102 61Q60 74 19 63z', c.ln) + L('M66 20L48 74', c.d, 3) + R(60, 40, 9, 22, c.r, 3) + O(65, 35, 6, '#e9b48a') + P('M58 33Q65 24 72 33z', c.d),
    heart: P('M60 74Q18 48 24 28Q32 10 50 18Q58 22 60 30Q62 22 70 18Q88 10 96 28Q102 48 60 74z', c.r) + P('M34 28Q38 20 46 22', 'none') + L('M34 34Q34 24 44 23', '#f0958c', 4) + L('M14 18v8M10 22h8M104 60v8M100 64h8', c.w, 2.5),
    tower: ground(c.lg, 66) + R(44, 22, 34, 48, c.s) + R(44, 22, 11, 48, c.ds) + P('M38 24L61 4L84 24z', c.r) + P('M56 70V56Q61 49 66 56V70z', c.d) + R(58, 32, 7, 10, c.d, 3) + R(10, 48, 34, 20, c.ds) + rep(3, i => R(10 + i * 12, 43, 7, 6, c.ds)),
    helmet: O(60, 76, 30, 'rgba(0,0,0,.2)', 4) + P('M32 14Q60 -4 90 16L86 26Q60 10 38 24z', c.r) + P('M34 50Q32 20 62 20Q90 22 88 52L88 60H70V48L62 44V54L52 74H40Q36 62 34 50z', c.y) + P('M34 50Q32 20 62 20L58 26Q40 28 41 52L46 74H40Q36 62 34 50z', '#d99a1f') + R(66, 44, 20, 5, c.d, 2),
    scythe: ground(c.y, 58) + rep(12, i => L(`M${6 + i * 10} 84V${64 + (i % 3) * 4}`, '#c98f22', 3)) + L('M80 14L52 78', c.n, 4) + P('M81 12Q52 2 22 26Q50 14 78 21z', c.s) + L('M66 44l12 5', c.n, 4),
    salt: ground(c.lb, 68) + P('M22 72Q36 30 60 26Q86 30 98 72z', '#fff') + P('M60 26Q86 30 98 72H68Q74 44 60 26z', '#dbe8ee') + rep(7, i => R(30 + i * 9, 58 + (i % 3) * 4, 4, 4, c.lb)) + L('M84 20L66 52', c.n, 4) + P('M62 46L74 52L66 66L54 60z', c.ln),
    pita: plate + O(60, 52, 36, '#c97a2b', 15) + O(60, 49, 36, '#eba84d', 15) + `<ellipse cx="60" cy="49" rx="27" ry="10" fill="none" stroke="#b9661f" stroke-width="3"/><ellipse cx="60" cy="49" rx="16" ry="6" fill="none" stroke="#b9661f" stroke-width="3"/>` + O(60, 49, 5, '#b9661f', 2) + L('M44 26q-5-6 0-12M60 24q-5-6 0-12M76 26q-5-6 0-12', c.w, 3),
    sea: O(92, 22, 11, c.y) + R(0, 42, 120, 42, c.b) + P('M0 42Q18 32 40 42z', c.dg) + L('M10 54q6-5 12 0t12 0t12 0M56 64q6-5 12 0t12 0t12 0M16 74q6-5 12 0t12 0', c.lb, 3) + P('M58 50H88L82 58H64z', c.r) + P('M72 48V24L88 47z', c.w) + P('M69 48V30L58 47z', c.w),
    house: hills + ground(c.lg, 60) + R(36, 42, 48, 30, c.w) + P('M26 44L60 12L94 44z', c.n) + rep(3, i => L(`M${46 + i * 12} ${26 + Math.abs(i - 1) * 6}V42`, c.ln, 2)) + R(54, 52, 12, 20, c.n) + R(41, 50, 9, 9, c.b) + R(70, 50, 9, 9, c.b) + R(74, 14, 7, 14, c.ds),
    cabbage: ground(c.n, 68) + O(60, 50, 30, c.g, 25) + O(60, 48, 22, c.lg, 20) + O(60, 46, 13, '#d3ec9d', 13) + L('M60 70V34M60 58Q44 52 40 40M60 58Q76 52 80 40', '#e9f7c9', 2.5) + P('M30 54Q18 42 26 32Q40 42 42 66z', c.dg) + P('M90 54Q102 42 94 32Q80 42 78 66z', c.dg),
    corn: ground(c.lg, 72) + `<g transform="rotate(18 60 44)">` + O(60, 38, 14, c.y, 30) + rep(6, r => rep(4, i => O(51.5 + i * 5.8, 18 + r * 8, 2.5, '#d99a1f', 3))) + P('M60 78Q34 66 40 26Q56 46 60 78z', c.g) + P('M60 78Q86 66 80 30Q64 48 60 78z', c.dg) + '</g>',
    gusle: O(60, 78, 30, 'rgba(0,0,0,.2)', 4) + P('M44 54Q42 38 58 38Q74 38 74 54Q74 74 59 74Q44 74 44 54z', c.n) + O(59, 55, 11, c.ln, 13) + R(56, 8, 6, 34, c.n, 2) + P('M52 10Q56 -2 68 4L64 12z', c.d) + L('M59 12V68', c.w, 1.5) + L('M22 44Q60 28 100 60', c.d, 3) + L('M22 44L100 60', c.w, 1.5),
    plums: ground(c.lg, 72) + R(58, 30, 36, 42, '#5b2f59', 6) + R(56, 24, 40, 9, c.r, 3) + R(63, 44, 26, 16, c.w, 2) + drop(34, 58, c.p, 12) + drop(50, 66, '#54387a', 9) + P('M34 46Q38 34 52 34Q46 46 34 46z', c.g),
    signal: ground(c.lg, 68) + L('M0 78H120', c.d, 3) + rep(9, i => R(4 + i * 14, 76, 7, 7, c.n)) + R(56, 10, 6, 62, c.d) + R(22, 12, 38, 11, c.r, 2) + R(28, 12, 6, 11, c.w) + O(72, 30, 7, c.d) + O(72, 30, 4.5, '#7de08b') + O(96, 50, 6, '#e9b48a') + P('M88 48Q96 36 104 48z', c.r) + R(90, 56, 13, 18, c.b, 3),
    monument: hills + ground(c.lg, 62) + P('M20 70L30 18L52 34L46 50L56 70z', '#eef1ee') + P('M100 70L90 18L68 34L74 50L64 70z', c.s) + P('M30 18L38 40L34 70H20z', c.s) + P('M90 18L82 40L86 70H100z', c.ds),
    forest: ground(c.lg, 66) + [[22, 1, c.dg], [48, 1.25, c.g], [76, 1.1, c.dg], [100, .95, c.g]].map(([x, s, f]) => R(x - 2.5, 60, 5, 12, c.n) + P(`M${x} ${64 - 56 * s}L${x + 17 * s} 64H${x - 17 * s}zM${x} ${64 - 38 * s}L${x + 19 * s} 66H${x - 19 * s}z`, f)).join(''),
    berries: ground(c.dg, 70) + P('M18 40Q34 18 56 34Q40 48 18 40zM100 34Q84 14 64 32Q80 44 100 34z', c.g) + [[42, 52], [60, 46], [78, 53], [52, 66], [70, 66]].map(([x, y]) => drop(x, y, '#3b4f9e', 10) + O(x, y - 4, 2.5, '#22306b')).join(''),
    fairy: hills + ground(c.g, 62) + O(96, 18, 9, c.w) + P('M52 36Q30 14 24 34Q28 46 52 42zM68 36Q90 14 96 34Q92 46 68 42z', c.lb) + P('M60 34L76 74H44z', c.w) + O(60, 27, 7, '#f0c9a4') + P('M52 28Q52 16 60 17Q69 16 69 30L72 44Q64 38 66 26Q58 24 52 28z', c.y) + L('M22 60v8M18 64h8M100 58v8M96 62h8', c.y, 2.5),
    grapes: P('M56 22Q40 4 26 20Q34 36 54 30zM64 22Q82 4 96 20Q86 36 66 30z', c.g) + L('M60 28V12', c.n, 4) + [[44, 36], [60, 36], [76, 36], [52, 49], [68, 49], [60, 62], [45, 48], [76, 48], [60, 74]].map(([x, y]) => drop(x, y, '#7a3b7d', 8.5)).join(''),
    wheel: hills + water(64) + `<circle cx="60" cy="44" r="30" fill="none" stroke="${c.n}" stroke-width="6"/>` + L('M60 14V74M30 44H90M39 23L81 65M81 23L39 65', c.ln, 4) + rep(8, i => { const a = i * Math.PI / 4; return R(60 + 32 * Math.cos(a) - 5, 44 + 32 * Math.sin(a) - 4, 10, 8, c.d, 2); }) + O(60, 44, 5, c.d),
    olives: ground(c.s, 74) + L('M14 58Q60 40 106 16', c.n, 4) + [[34, 50, 40], [58, 40, 38], [82, 28, 35]].map(([x, y]) => P(`M${x} ${y}Q${x - 6} ${y - 22} ${x - 22} ${y - 24}Q${x - 20} ${y - 6} ${x} ${y}z`, '#8aa66b')).join('') + drop(48, 60, '#6d7f2e', 9) + drop(70, 52, '#4d5a22', 9) + drop(92, 38, '#6d7f2e', 8),
    shell: ground('#f1dcae', 66) + P('M60 74L24 44Q26 16 60 14Q94 16 96 44z', '#f3a58f') + L('M60 72V18M60 72L42 20M60 72L78 20M60 72L29 32M60 72L91 32', '#d9735c', 2.5) + P('M48 70H72L68 78H52z', '#d9735c') + drop(98, 70, '#fff', 5),
    net: R(0, 48, 120, 36, c.b) + L('M14 12H106', c.n, 4) + rep(6, i => L(`M${18 + i * 17} 12Q${28 + i * 12} 44 ${40 + i * 8} 66`, c.w, 1.8)) + rep(4, i => L(`M${20 + i * 6} ${24 + i * 11}Q60 ${32 + i * 12} ${100 - i * 6} ${24 + i * 11}`, c.w, 1.8)) + P('M48 50q12-9 22 0l8-5v10l-8-5q-10 9-22 0z', c.y) + P('M42 36q9-7 17 0l6-4v8l-6-4q-8 7-17 0z', c.r) + rep(4, i => O(22 + i * 25, 12, 5, c.r)),
  };
  const MAP = { edges: EDGES.map(e => e.slice(0, 3)), starts: STARTS, tunnels: TUNNELS, mix: Object.fromEntries(Object.entries(CARDS).map(([t, l]) => [t, l.map(x => x[0])])) };
  const api = { TYPES, TRACKS, TOWNS, EDGES, CARDS, STARTS, TUNNELS, WORDS, ART, MAP };
  if (typeof module !== 'undefined') module.exports = api; else root.CiroData = api;
})(this);
