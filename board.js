/* Ćiro: everything drawn that is not a postcard: icons, the train, the start poster and the map. */
(function (root) {
  const D = CiroData, HOME = 'Sarajevo', P = D.TOWNS;
  const TRACK_ICON = [
    '<path d="M3 13q5-6 9.5 0t9.5 0t7 0M3 21q5-6 9.5 0t9.5 0t7 0" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>',
    '<path d="M2 27L12 7L18 17L22 11L30 27z" fill="#fff"/>',
    '<path d="M16 3L25 16H20L27 25H18V30H14V25H5L12 16H7z" fill="#fff"/>'];
  const trackIcon = c => `<svg viewBox="0 0 32 32" aria-hidden="true">${TRACK_ICON[c]}</svg>`;
  const FLAKE = '<path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17M9 3.5l3 3 3-3M9 20.5l3-3 3 3" fill="none" stroke="#3b91c4" stroke-width="2.2" stroke-linecap="round"/>';
  const SOMUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="13" rx="11" ry="8" fill="#c98a45"/><ellipse cx="12" cy="11.5" rx="11" ry="7.5" fill="#f0c98a"/><path d="M6 9l12 5M6 14l12-5M12 6v11" stroke="#c98a45" stroke-width="1.5" fill="none"/></svg>';
  const WHISTLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 7h12v4h7a1 1 0 0 1 1 1v2h-6a7 7 0 1 1-13-3z" fill="#f6c64f"/><circle cx="9" cy="15" r="3" fill="#0c2f36"/></svg>';
  const CAP = '<svg class="cap" viewBox="0 0 34 22" aria-hidden="true"><path d="M3 15Q4 2 17 2T31 15z" fill="#12343b" stroke="#fff" stroke-width="1.5"/><rect x="1" y="14" width="32" height="6" rx="3" fill="#d5392d" stroke="#fff" stroke-width="1.5"/><circle cx="17" cy="9" r="3.2" fill="#f6c64f"/></svg>';
  const COAL = '<svg viewBox="0 0 15 12" aria-hidden="true"><path d="M1 8L4 2L10 1L14 6L12 11H3z" fill="#22363b"/><path d="M4 2L10 1L8 5z" fill="#5d7478"/></svg>';
  const STAR = f => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l3.2 6.7 7.3.9-5.4 5 1.4 7.3L12 17.8l-6.5 3.6 1.4-7.3-5.4-5 7.3-.9z" fill="${f}"/></svg>`;
  const SUN = '<svg viewBox="0 0 80 80" role="img" aria-label="Sunce"><circle cx="40" cy="40" r="38" fill="#f6c64f"/><circle cx="40" cy="40" r="16" fill="#e8782c"/>' + Array.from({ length: 8 }, (_, i) => `<path d="M40 8v10" stroke="#e8782c" stroke-width="6" stroke-linecap="round" transform="rotate(${i * 45} 40 40)"/>`).join('') + '</svg>';
  const SNOWDISC = `<svg viewBox="0 0 80 80" role="img" aria-label="Snijeg"><circle cx="40" cy="40" r="38" fill="#fff"/><g transform="translate(12 12) scale(2.34)">${FLAKE}</g></svg>`;

  /* pictures on the three kinds of track card */
  const SCENE = [
    '<rect width="120" height="66" fill="#bfe3f2"/><path d="M0 34L26 14L50 32L78 10L120 34V66H0z" fill="#5d9fc4"/><path d="M78 10L68 20L76 22L84 17z" fill="#fff"/><rect y="38" width="120" height="28" fill="#2d86c9"/><path d="M0 30H120M14 30Q30 46 46 30M46 30Q62 46 78 30M78 30Q94 46 110 30" stroke="#17363c" stroke-width="3.5" fill="none"/><path d="M8 50q7-6 14 0t14 0M60 57q7-6 14 0t14 0" stroke="#bfe3f2" stroke-width="3" fill="none" stroke-linecap="round"/>',
    '<rect width="120" height="66" fill="#f4c9a4"/><circle cx="96" cy="15" r="9" fill="#fff3d6"/><path d="M-6 66L34 12L58 44L82 20L126 66z" fill="#c9643b"/><path d="M34 12L58 44L50 66H-6z" fill="#a94e2b"/><path d="M34 12L22 28L31 26L37 32L45 27zM82 20L72 30L80 30L86 34L94 32z" fill="#fff"/>',
    '<rect width="120" height="66" fill="#cfe6b8"/><path d="M0 46Q60 34 120 46V66H0z" fill="#7dbb62"/>' + [[16, 1], [40, 1.25], [66, 1.05], [90, 1.3], [110, .9]].map(([x, s], i) => `<path d="M${x} ${58 - 46 * s}L${x + 13 * s} 58H${x - 13 * s}z" fill="${i % 2 ? '#2f8a4e' : '#226a3b'}"/><rect x="${x - 2}" y="57" width="4" height="7" fill="#8a5630"/>`).join(''),
  ];

  const wheel = (x, r = 7) => `<circle cx="${x}" cy="0" r="${r}" fill="#d5392d"/><circle cx="${x}" cy="0" r="${r * .42}" fill="#fff"/>`;
  const TRAIN = `<g><rect x="-74" y="-31" width="44" height="26" rx="4" fill="#2f8a4e"/><rect x="-77" y="-35" width="50" height="6" rx="3" fill="#0c2f36"/><g fill="#ffe9a8"><rect x="-69" y="-26" width="9" height="10" rx="1.5"/><rect x="-57" y="-26" width="9" height="10" rx="1.5"/><rect x="-45" y="-26" width="9" height="10" rx="1.5"/></g>${wheel(-64, 5.5)}${wheel(-41, 5.5)}<path d="M-31-7h6" stroke="#0c2f36" stroke-width="4"/>
    <rect x="-25" y="-9" width="62" height="7" rx="2" fill="#b02a20"/><rect x="-4" y="-29" width="40" height="21" rx="9" fill="#1a2f33"/><path d="M0-25q16-3 32 0" stroke="#4d686d" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M-25-8V-41H-2V-8z" fill="#1a2f33"/><rect x="-29" y="-46" width="31" height="6" rx="2" fill="#d5392d"/><rect x="-20" y="-36" width="13" height="12" rx="2" fill="#ffe9a8"/>
    <path d="M22-28V-42L18-49H34L30-42V-28z" fill="#1a2f33"/><rect x="17" y="-51" width="18" height="4" rx="2" fill="#d5392d"/><path d="M5-28q0-9 6-9t6 9z" fill="#e0a534"/><rect x="0" y="-30" width="3" height="22" fill="#e0a534"/><circle cx="37" cy="-20" r="5" fill="#ffe28a"/>${wheel(-14, 8.5)}${wheel(6, 8.5)}${wheel(26, 6.5)}<path d="M-14 1H6" stroke="#fff" stroke-width="2.5"/></g>`;
  D.ART.train = `<path d="M0 58L30 26L56 54L84 20L120 58V84H0z" fill="#25613a"/><path d="M84 20L73 33L82 37L90 30z" fill="#fff6e6"/><path d="M0 74H120V84H0z" fill="#8a5630"/><path d="M0 74H120" stroke="#17363c" stroke-width="3"/><g transform="translate(74 67) scale(.86)">${TRAIN}</g><circle cx="88" cy="14" r="8" fill="#fff"/><circle cx="76" cy="8" r="6" fill="#fff"/>`;
  const art = k => `<svg viewBox="0 0 120 84" aria-hidden="true">${D.ART[k]}</svg>`;

  const fir = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-112L30-52H-30z" fill="#1d5a50"/><path d="M0-84L38-18H-38z" fill="#17483f"/><rect x="-5" y="-18" width="10" height="18" fill="#5a3b28"/><path d="M0-112L13-86Q3-92-5-84L-13-86zM-20-54Q0-64 20-54L26-42Q0-56-26-42z" fill="#fff"/></g>`;
  const poster = `<svg viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b6672"/><stop offset="1" stop-color="#f0a566"/></linearGradient></defs>
    <rect y="-600" width="800" height="1120" fill="#1b6672"/><rect width="800" height="420" fill="url(#sky)"/><circle cx="610" cy="250" r="78" fill="#ffe2a0" opacity=".25"/><circle cx="610" cy="250" r="52" fill="#ffe2a0"/>
    <path d="M0 330L110 200L190 280L300 150L420 300L520 210L640 320L720 250L800 320V520H0z" fill="#7d8f8f"/><path d="M110 200L190 280L150 520H60zM300 150L420 300L380 520H270zM520 210L640 320L600 520H500z" fill="#6a7d7f"/><path d="M300 150L248 212L282 206L306 228L330 200L356 220zM110 200L72 245L104 238L128 252L146 236zM520 210L484 243L516 238L536 256L556 243z" fill="#fff"/>
    <path d="M0 390Q120 300 260 360T520 350T800 370V520H0z" fill="#2f7a72"/><path d="M0 430Q200 370 420 410T800 400V520H0z" fill="#f5fafa"/><path d="M0 470Q260 430 800 450V520H0z" fill="#d7e8ea"/>
    ${[[60, 1.2], [118, .85], [700, 1.25], [752, .9], [640, .8]].map(([x, s]) => fir(x, 440, s)).join('')}
    <path d="M0 462H800" stroke="#0c2f36" stroke-width="6"/>${Array.from({ length: 34 }, (_, i) => `<rect x="${i * 24 + 4}" y="465" width="12" height="8" fill="#5a3b28"/>`).join('')}
    <g transform="translate(400 436) scale(2.9)">${TRAIN}</g><g fill="#fff"><circle cx="470" cy="266" r="17"/><circle cx="441" cy="250" r="22"/><circle cx="402" cy="244" r="25" opacity=".85"/><circle cx="358" cy="246" r="19" opacity=".65"/></g>
    ${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 137) % 800}" cy="${(i * 89) % 500}" r="${2 + i % 3}" fill="#fff" opacity=".85"/>`).join('')}</svg>`;

  /* ---------- the map ---------- */
  const geo = {};
  D.EDGES.forEach(([a, b, c, bend]) => {
    const A = P[a], B = P[b], mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, l = Math.hypot(B.x - A.x, B.y - A.y);
    const qx = mx - (B.y - A.y) / l * bend * 1.6, qy = my + (B.x - A.x) / l * bend * 1.6;
    geo[a + '|' + b] = { c, d: `M${A.x} ${A.y}Q${qx.toFixed(1)} ${qy.toFixed(1)} ${B.x} ${B.y}`, m: [(A.x + 2 * qx + B.x) / 4, (A.y + 2 * qy + B.y) / 4] };
  });
  const edgeOf = (a, b) => geo[a + '|' + b] ? { id: a + '|' + b, back: false } : { id: b + '|' + a, back: true };
  const smooth = (p, k = 6) => p.map((q, i) => { const n = p.length, a = p[(i + n - 1) % n], b = p[(i + 1) % n], c = p[(i + 2) % n]; return (i ? '' : `M${q[0]} ${q[1]}`) + `C${(q[0] + (b[0] - a[0]) / k).toFixed(1)} ${(q[1] + (b[1] - a[1]) / k).toFixed(1)} ${(b[0] - (c[0] - q[0]) / k).toFixed(1)} ${(b[1] - (c[1] - q[1]) / k).toFixed(1)} ${b[0]} ${b[1]}`; }).join('') + 'z';
  const LAND = smooth([[50, 132], [66, 82], [118, 52], [190, 76], [232, 56], [300, 62], [372, 80], [430, 66], [520, 82], [585, 100], [640, 90], [698, 100], [690, 150], [668, 190], [682, 240], [716, 276], [716, 330], [708, 392], [640, 416], [616, 452], [584, 490], [588, 545], [566, 612], [520, 652], [466, 624], [420, 598], [360, 580], [318, 516], [262, 448], [200, 378], [134, 300], [84, 226]]);
  const LOW = smooth([[50, 132], [84, 226], [134, 300], [200, 378], [262, 448], [318, 516], [360, 580], [330, 490], [276, 412], [220, 330], [160, 250], [110, 170]]);
  const hill = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="4" cy="16" rx="42" ry="6" fill="#12343b" opacity=".13"/><path d="M-34 16L-6-26L8-8L18-20L42 16z" fill="#6f9f78"/><path d="M-6-26L8-8L2 16H-34z" fill="#527f5f"/><path d="M18-20L28-4L22 16H42z" fill="#5a8a67"/><path d="M-6-26L-17-10L-9-6L-3-12L4-10zM18-20L11-12L18-9L25-11z" fill="#fff"/></g>`;
  const tree = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="2" cy="8" rx="13" ry="3.5" fill="#12343b" opacity=".14"/><path d="M0-20L10 0H-10z" fill="#37804f"/><path d="M0-11L12 8H-12z" fill="#2a6a41"/></g>`;
  const MEDAL = { 'Sarajevo': 'fountain', 'Mostar': 'bridge1', 'Konjic': 'bridge3', 'Višegrad': 'bridge5', 'Travnik': 'fort', 'Jajce': 'waterfall', 'Banja Luka': 'boat', 'Bihać': 'tower', 'Livno': 'horse', 'Tuzla': 'salt', 'Bijeljina': 'house', 'Doboj': 'signal', 'Sutjeska': 'monument', 'Trebinje': 'grapes', 'Neum': 'sea' };
  const SKY = { 'Sarajevo': '#f3bcb6', 'Livno': '#cfe9f3', 'Tuzla': '#f8e0ab', 'Trebinje': '#d6e9c4', 'Doboj': '#cfe9f3', 'Neum': '#f8e0ab', 'Banja Luka': '#f3bcb6' };
  const R = t => t === HOME ? 30 : 24;
  const plateW = t => t.length * 14.2 + 22;
  const lab = t => { const p = P[t], [dx, dy] = p.lab, side = Math.abs(dx) > 50; return [p.x + dx + (side ? Math.sign(dx) * 9 : 0), p.y + dy + (side ? 0 : Math.sign(dy) * (t === HOME ? 7 : 7))]; };
  const medal = t => { const p = P[t], r = R(t), tun = D.TUNNELS.includes(t), id = 'm' + p.x; return `<g data-t="${t}"><ellipse cx="${p.x + 2}" cy="${p.y + r - 1}" rx="${r}" ry="7" fill="#12343b" opacity=".2"/><circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${t === HOME ? '#d5392d' : tun ? '#12343b' : '#fff'}"/><clipPath id="${id}"><circle cx="${p.x}" cy="${p.y}" r="${r - 4.5}"/></clipPath><g clip-path="url(#${id})"><rect x="${p.x - r}" y="${p.y - r}" width="${2 * r}" height="${2 * r}" fill="${SKY[t] || '#cfe9f3'}"/><svg x="${p.x - r + 3}" y="${p.y - r + 3}" width="${2 * r - 6}" height="${2 * r - 6}" viewBox="18 0 84 84">${D.ART[MEDAL[t]]}</svg></g>${tun ? `<g transform="translate(${p.x + 15} ${p.y + 15})"><circle r="11" fill="#12343b" stroke="#fff" stroke-width="2"/><path d="M-6 5v-4a6 6 0 0 1 12 0v4z" fill="#f6c64f"/></g>` : ''}</g>`; };
  const map = `<svg viewBox="26 30 716 646" role="img" aria-label="Igraća mapa s 15 gradova">
    <rect width="800" height="720" fill="#7fb9d0"/><g fill="none" stroke="#a9d3e2" stroke-width="3.5" stroke-linecap="round" opacity=".7"><path d="M60 420q9-8 18 0t18 0M120 500q9-8 18 0t18 0M70 580q9-8 18 0t18 0M210 610q9-8 18 0t18 0M640 560q9-8 18 0t18 0M680 480q9-8 18 0t18 0M640 640q9-8 18 0t18 0"/></g>
    <path d="${LAND}" transform="translate(5 9)" fill="#12343b" opacity=".22"/><path d="${LAND}" fill="#fff" stroke="#fff" stroke-width="13" stroke-linejoin="round"/><path class="land" d="${LAND}"/><path class="lowland" d="${LOW}"/>
    <g fill="none" stroke="#6bb6da" stroke-width="7" stroke-linecap="round" opacity=".85"><path d="M128 300Q70 210 104 76"/><path d="M340 372Q290 250 306 72"/><path d="M500 356Q420 300 440 200T470 76"/><path d="M612 430Q700 330 660 230T684 112"/><path d="M500 440Q420 410 408 480T360 566"/></g>
    ${[[170, 196, 1.15], [206, 268, 1.25], [366, 194, 1], [342, 332, 1.25], [492, 424, 1.1], [600, 414, .85], [616, 262, 1.05], [482, 268, .95], [326, 450, 1.05], [470, 528, 1.15], [250, 116, .8], [236, 176, .8]].map(a => hill(...a)).join('')}
    ${[[150, 246], [246, 216], [372, 116], [398, 200], [522, 116], [600, 170], [560, 264], [584, 306], [430, 318], [292, 312], [372, 416], [440, 456], [530, 500], [452, 574], [630, 316], [190, 326], [610, 214], [360, 262], [250, 300], [540, 560]].map(([x, y]) => tree(x, y) + tree(x + 15, y + 7, .8)).join('')}
    <g id="edges">${Object.entries(geo).map(([id, e]) => `<g class="edge" data-e="${id}"><path class="glow" d="${e.d}" fill="none" stroke="#ffe08a" stroke-width="29" stroke-linecap="round" opacity="0"/><path d="${e.d}" fill="none" stroke="#12343b" stroke-width="19" opacity=".16" transform="translate(1 3)"/><path d="${e.d}" fill="none" stroke="#fff" stroke-width="17"/><path d="${e.d}" fill="none" stroke="${D.TRACKS[e.c].color}" stroke-width="12.5"/><path d="${e.d}" fill="none" stroke="#fff" stroke-width="8" stroke-dasharray="3 8" opacity=".55"/><g transform="translate(${e.m[0] - 14} ${e.m[1] - 14})"><circle cx="14" cy="14" r="15.5" fill="#fff"/><circle cx="14" cy="14" r="13" fill="${D.TRACKS[e.c].color}"/><g transform="translate(5.5 5) scale(.53)">${TRACK_ICON[e.c]}</g></g></g>`).join('')}</g>
    <g id="towns">${Object.keys(P).map(medal).join('')}</g>
    <g id="train"><g fill="#fff">${[0, .6, 1.2].map(d => `<circle class="puff" cx="26" cy="-56" r="8" style="animation-delay:${d}s"/>`).join('')}</g><g>${TRAIN}</g></g>
    <g id="plates" font-family="Rubik,sans-serif" font-weight="700" font-size="24" text-anchor="middle">${Object.keys(P).map(t => { const [x, y] = lab(t), w = plateW(t); return `<g data-p="${t}"><rect x="${x - w / 2}" y="${y - 13}" width="${w}" height="32" rx="7" fill="#12343b" opacity=".25"/><rect x="${x - w / 2}" y="${y - 16}" width="${w}" height="32" rx="7" fill="${t === HOME ? '#d5392d' : '#fff'}"/><text x="${x}" y="${y + 8.5}" fill="${t === HOME ? '#fff' : '#12343b'}">${t}</text><g class="ws"></g></g>`; }).join('')}</g>
    <g fill="#fff">${Array.from({ length: 24 }, (_, i) => `<circle class="flake" cx="${40 + (i * 131) % 690}" cy="0" r="${3 + i % 3}" style="animation-delay:-${(i * 1.7) % 7}s;animation-duration:${5 + i % 5}s" opacity="0"/>`).join('')}</g></svg>`;
  root.CiroBoard = { trackIcon, FLAKE, SOMUN, WHISTLE, CAP, COAL, STAR, SUN, SNOWDISC, SCENE, TRAIN, art, poster, map, edgeOf, plateW, lab };
})(this);
