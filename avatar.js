/* Ćiro: passengers drawn from five small choices: [background, skin, hair, hair colour, extra]. */
(function (root) {
  const BG = ['#d5392d', '#2f8a4e', '#2d86c9', '#e6a63c', '#8d5a9e', '#1f8f8a', '#d9698a', '#5b6f8f'];
  const SKIN = ['#fbdcc0', '#f1c9a5', '#e2ab7f', '#c4875a', '#8f5b3a', '#5e3a26'];
  const HAIR = ['#2b1a14', '#5a3423', '#9a5a2b', '#d9a441', '#c4502c', '#b9bcc2', '#3a86bd', '#d9698a'];
  const PARTS = [
    { name: 'Boja', n: BG.length }, { name: 'Lice', n: SKIN.length }, { name: 'Kosa', n: 10 },
    { name: 'Boja kose', n: HAIR.length }, { name: 'Dodatak', n: 9 },
  ];
  const back = [
    '', '', '', '', c => `<path d="M12 52Q8 12 30 11T48 52Q42 56 40 48H20Q18 56 12 52z" fill="${c}"/>`,
    c => `<circle cx="30" cy="8.500" r="7.500" fill="${c}"/>`,
    c => `<path d="M14 26Q2 30 7 46Q14 46 17 36zM46 26Q58 30 53 46Q46 46 43 36z" fill="${c}"/>`, '',
    c => `<path d="M11 60Q8 11 30 10T49 60z" fill="${c}"/>`, '',
  ];
  const front = [
    '', c => `<path d="M15 28Q13 11 30 11T45 28Q43 20 36 19Q24 20 18 21Q16 23 15 28z" fill="${c}"/>`,
    c => `<path d="M15 30Q11 10 31 10Q49 10 45 30Q43 22 38 17Q31 25 17 23Q16 26 15 30z" fill="${c}"/>`,
    c => [[17, 22, 6], [22, 15, 6.5], [30, 12, 7], [38, 15, 6.5], [43, 22, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join(''),
    c => `<path d="M15 32Q13 13 30 12T45 32Q41 26 37 18Q30 25 19 24Q16 27 15 32z" fill="${c}"/>`,
    c => `<path d="M15 28Q14 13 30 13T45 28Q40 18 30 18T15 28z" fill="${c}"/>`,
    c => `<path d="M15 28Q14 12 30 12T45 28Q42 20 30 18Q18 20 15 28z" fill="${c}"/><path d="M30 12V18" stroke="rgba(0,0,0,.25)" stroke-width="1.500"/>`,
    c => `<path d="M14 27L13 16L19 18L20 9L27 14L31 6L36 14L43 9L42 18L48 17L46 28Q42 21 30 20T14 27z" fill="${c}"/>`,
    c => `<path d="M14 36Q12 13 30 13T46 36Q43 21 30 20T14 36z" fill="${c}"/><path d="M15 33Q14 14 30 14T45 33" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.800" stroke-dasharray="1.500 3.500" stroke-linecap="round"/>`,
    c => `<path d="M16 25Q18 18 21 17M44 25Q42 18 39 17" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  ];
  const extra = [
    '', '<g fill="#fff" fill-opacity=".35" stroke="#12343b" stroke-width="2"><circle cx="23.500" cy="31.500" r="5"/><circle cx="36.500" cy="31.500" r="5"/><path d="M28.500 31.500h3" fill="none"/></g>',
    '<path d="M20.500 38.500q5-5 9.500-.5q4.500-4.500 9.500.5q-4.500 4.500-9.500 1.500q-5 3-9.500-1.500z" fill="#4a2f22"/>',
    '<path d="M15.500 32Q16 50 30 50T44.500 32Q43 38 37 37Q30 34 23 37Q17 38 15.500 32z" fill="#6b4a35"/><path d="M25.500 41q4.500 3 9 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>',
    '<path d="M13 23Q13 8 30 8T47 23z" fill="#12343b"/><rect x="11" y="21" width="38" height="5" rx="2.500" fill="#0a2227"/><circle cx="30" cy="15.500" r="3.500" fill="#f6c64f"/>',
    '<path d="M14 23Q14 7 30 7T46 23z" fill="#d5392d"/><rect x="12" y="19" width="36" height="7" rx="3.500" fill="#fff"/><circle cx="30" cy="6" r="4.500" fill="#fff"/>',
    '<g transform="translate(44 19)"><g fill="#fff"><circle cy="-4.500" r="3.500"/><circle cx="4.300" cy="-1.400" r="3.500"/><circle cx="2.700" cy="3.700" r="3.500"/><circle cx="-2.700" cy="3.700" r="3.500"/><circle cx="-4.300" cy="-1.400" r="3.500"/></g><circle r="3" fill="#f6c64f"/></g>',
    '<path d="M17 18L15 5L23 10L30 3L37 10L45 5L43 18z" fill="#f6c64f"/><path d="M17 15.500h26" stroke="#d5392d" stroke-width="2.500"/>',
    '<path d="M13 30V26Q13 9 30 9T47 26V30" fill="none" stroke="#12343b" stroke-width="3.500"/><rect x="9.500" y="26" width="7.500" height="12" rx="3.500" fill="#d5392d"/><rect x="43" y="26" width="7.500" height="12" rx="3.500" fill="#d5392d"/>',
  ];
  let uid = 0;
  const run = (f, c) => typeof f === 'function' ? f(c) : f;
  const clean = a => PARTS.map((p, i) => { const v = Array.isArray(a) ? Math.floor(Number(a[i])) : 0; return v >= 0 && v < p.n ? v : 0; });
  function avatar(a, cls = 'face') {
    const [b, s, h, hc, e] = clean(a), id = 'av' + (++uid), c = HAIR[hc];
    return `<svg class="${cls}" viewBox="0 0 60 60" aria-hidden="true"><clipPath id="${id}"><circle cx="30" cy="30" r="30"/></clipPath><g clip-path="url(#${id})"><rect width="60" height="60" fill="${BG[b]}"/><circle cx="46" cy="10" r="22" fill="#fff" opacity=".13"/>${run(back[h], c)}<path d="M8 64Q10 49 30 49T52 64z" fill="#fff" opacity=".92"/><path d="M24 44h12v7q-6 5-12 0z" fill="${SKIN[s]}"/><path d="M24 47q6 5 12 0v3q-6 5-12 0z" fill="rgba(0,0,0,.14)"/><ellipse cx="15.500" cy="32.500" rx="3" ry="4" fill="${SKIN[s]}"/><ellipse cx="44.500" cy="32.500" rx="3" ry="4" fill="${SKIN[s]}"/><path d="M15.500 29Q15.500 15 30 15T44.500 29Q44.500 47 30 47T15.500 29z" fill="${SKIN[s]}"/><circle cx="20" cy="38" r="3" fill="#e2574a" opacity=".28"/><circle cx="40" cy="38" r="3" fill="#e2574a" opacity=".28"/><ellipse cx="23.800" cy="31.500" rx="2" ry="2.600" fill="#241612"/><ellipse cx="36.200" cy="31.500" rx="2" ry="2.600" fill="#241612"/><circle cx="24.500" cy="30.500" r=".8" fill="#fff"/><circle cx="36.900" cy="30.500" r=".8" fill="#fff"/><path d="M25 39.500q5 4.500 10 0" fill="none" stroke="#8f2f25" stroke-width="2.200" stroke-linecap="round"/>${run(front[h], c)}${extra[e]}</g></svg>`;
  }
  const BOTS = [{ name: 'Nana', av: [5, 1, 8, 6, 0] }, { name: 'Dedo', av: [3, 1, 9, 5, 2] }, { name: 'Amar', av: [2, 2, 7, 0, 0] }, { name: 'Lejla', av: [4, 0, 4, 1, 6] }];
  const random = () => PARTS.map(p => Math.floor(Math.random() * p.n));
  root.CiroAvatar = { PARTS, avatar, BOTS, random, clean };
})(this);
