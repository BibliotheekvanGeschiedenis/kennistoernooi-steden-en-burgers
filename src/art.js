/* =================== Pixelkunst: ridders, kruisboogschutter en decor =================== */
const SHIRTS = ['#b3262e','#2456a6','#2f7a3a','#d9a51f','#6d3a94','#e8e2d0','#26262e','#d5722a','#2f8a86','#8a5a34'];
// h = helm, m = metaalkleur, c = helmteken, p = wapenteken op wapenrok en schild, k = kleur wapenteken, shirt = standaardkleur
const AVATARS = [
  {n:'Leeuwenridder', h:'great', m:'#aab2bc', c:'lion', p:'lion', k:'#26262e', shirt:3},
  {n:'Kruisridder', h:'great', m:'#b8bfc7', c:'cross', p:'cross', k:'#b3262e', shirt:5},
  {n:'Zwarte ridder', h:'hound', m:'#4a4d58', c:'plume', ck:'#b3262e', p:'plain', k:'#8c93a0', shirt:6},
  {n:'Gouden ridder', h:'sallet', m:'#dcae3c', c:'plume', ck:'#f3efe0', p:'pale', k:'#f2d26a', shirt:0},
  {n:'Adelaarsridder', h:'hound', m:'#aab2bc', c:'wings', p:'chevron', k:'#f2d26a', shirt:1},
  {n:'Lelieridder', h:'great', m:'#c3c9d0', c:'lily', p:'lily', k:'#f2c230', shirt:1},
  {n:'Stierenridder', h:'great', m:'#9aa3ad', c:'horns', p:'bars', k:'#e8e2d0', shirt:0},
  {n:'Koningsridder', h:'open', m:'#aab2bc', c:'crown', p:'lion', k:'#f2c230', beard:'#7a4a22', skin:'#e6b98e', shirt:4},
  {n:'Ridderes', h:'open', m:'#c3c9d0', c:'circlet', p:'quarter', k:'#e8e2d0', hair:'#a8502a', skin:'#f0c8a0', shirt:8},
  {n:'IJzeren ridder', h:'barbute', m:'#8a929c', c:'none', p:'bend', k:'#26262e', skin:'#c98f62', shirt:9},
  {n:'Stadsridder', h:'kettle', m:'#9aa3ad', c:'none', p:'tower', k:'#e8e2d0', skin:'#8d5a38', shirt:0},
  {n:'Toernooiridder', h:'sallet', m:'#aab2bc', c:'plume', ck:'#2456a6', p:'checks', k:'#e8e2d0', shirt:1},
  {n:'Drakenridder', h:'hound', m:'#7d8a80', c:'dragon', p:'chevron', k:'#e8c84a', shirt:2},
  {n:'Rozenridder', h:'barbute', m:'#c3c9d0', c:'rose', p:'rose', k:'#e8e2d0', skin:'#e6b98e', shirt:0},
  {n:'Witte ridder', h:'great', m:'#dfe3e8', c:'plume', ck:'#e8e2d0', p:'cross', k:'#2456a6', shirt:5},
  {n:'Oude ridder', h:'kettle', m:'#7d858f', c:'none', p:'pale', k:'#d9a51f', beard:'#d8d8d8', skin:'#e6b98e', shirt:2}
];
function shade(hex, f) { const n = parseInt(hex.slice(1), 16), c = s => Math.max(0, Math.min(255, Math.round((n >> s & 255) * f))); return '#' + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1); }
function pixGrid(W, H, S) {
  const g = Array.from({length: H}, () => Array(W).fill(null));
  const P = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
  return {g, P, R: (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) P(i, j, c); },
    M: (x, y, rows, pal) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) P(x + i, y + j, pal[ch]); })),
    L: (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) P(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); },
    outline(c) { const o = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!g[y][x] && [[1,0],[-1,0],[0,1],[0,-1]].some(([a, b]) => g[y + b] && g[y + b][x + a])) o.push([x, y]); o.forEach(([x, y]) => g[y][x] = c); },
    url() { const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S; const t = cv.getContext('2d');
      g.forEach((r, y) => r.forEach((c, x) => { if (!c) return; const h = ((x * 73856093) ^ (y * 19349663)) >>> 0; t.fillStyle = shade(c, .95 + (h % 9) / 100); t.fillRect(x * S, y * S, S, S); })); return cv.toDataURL(); }};
}
// Wapentekens op een veld van w x h vakjes
function heraldry(G, p, x, y, w, h, k, inside) {
  const put = (i, j, c) => { if (inside(i, j)) G.P(x + i, y + j, c || k); }; const mx = (w - 1) / 2;
  const small = {lion: ['.kk.k.','kkkk.k','.kkkkk','.kkkk.','kk..k.','k..kk.'], lily: ['..kk..','k.kk.k','kkkkkk','.kkkk.','..kk..','.kkkk.'], rose: ['.kkkk.','kkyykk','kyyyyk','kkyykk','.kkkk.','..gg..'], tower: ['k.kk.k','kkkkkk','.kkkk.','.kkkk.','.k..k.','.k..k.']}[p];
  if (small) { const ox = Math.round(mx - 2.5), oy = Math.max(1, Math.floor((h - 7) / 2)); small.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') put(ox + i, oy + j, ch === 'y' ? '#f2c230' : ch === 'g' ? '#2f7a3a' : k); })); return; }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const d = Math.abs(i - mx), cy = Math.floor(h * .38);
    if (p === 'cross' && (d < 1.1 || j === cy || j === cy + 1)) put(i, j);
    if (p === 'pale' && Math.floor(i / 2) % 2) put(i, j);
    if (p === 'bars' && j % 4 > 1) put(i, j);
    if (p === 'chevron' && Math.abs(j - d - h * .3) < 1.2) put(i, j);
    if (p === 'quarter' && (i < w / 2) !== (j < h / 2)) put(i, j);
    if (p === 'checks' && (Math.floor(i / 2) + Math.floor(j / 2)) % 2) put(i, j);
    if (p === 'bend' && Math.abs(i - j * w / h) < 1.3) put(i, j);
  }
}
const avCache = {};
function avatarURL(code) {
  if (avCache[code]) return avCache[code];
  const [ai, si] = String(code || '0-0').split('-').map(Number);
  const A = AVATARS[ai] || AVATARS[0], col = SHIRTS[isNaN(si) ? A.shirt : si] || SHIRTS[A.shirt];
  const m = A.m, md = shade(m, .72), ml = shade(m, 1.18), dk = '#15161c', kk = A.k.toLowerCase() === col.toLowerCase() ? (col === '#e8e2d0' ? '#26262e' : '#e8e2d0') : A.k, sk = A.skin || '#e6b98e';
  const G = pixGrid(24, 44, 5), {P, R, M} = G;
  // benen: maliënkolder en beenplaten
  R(8, 32, 4, 10, md); R(13, 32, 4, 10, md); R(8, 32, 3, 9, m); R(13, 32, 3, 9, m); R(8, 36, 4, 1, ml); R(13, 36, 4, 1, ml); R(7, 41, 5, 2, md); R(13, 41, 5, 2, md);
  // romp met wapenrok
  R(7, 18, 11, 15, col); R(16, 18, 2, 15, shade(col, .82)); R(7, 33, 4, 2, col); R(14, 33, 4, 2, shade(col, .82));
  heraldry(G, A.p, 9, 18, 9, 9, kk, (i, j) => i < 8);
  R(7, 28, 11, 1, '#5a3a1e'); R(12, 28, 1, 1, '#f2c230');
  // armen
  R(4, 18, 3, 3, ml); R(18, 18, 3, 3, m); R(4, 21, 3, 8, m); R(18, 21, 3, 6, md); R(18, 27, 3, 2, '#5a4030');
  // zwaard (rechts)
  R(20, 8, 1, 18, '#dfe5ea'); R(21, 9, 1, 17, '#9aa3ad'); R(18, 26, 6, 1, '#d9a51f'); R(20, 27, 2, 3, '#5a3a1e'); R(20, 30, 2, 1, '#d9a51f');
  // schild (links)
  const sw = 9, sh = 13, ins = (i, j) => i >= 0 && i < sw && j >= 0 && j < sh && (j < 7 || Math.abs(i - 4) <= 4 - (j - 6) * .7);
  for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) if (ins(i, j)) P(i, 21 + j, col);
  heraldry(G, A.p, 0, 21, sw, 11, kk, ins);
  for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) if (ins(i, j) && (!ins(i - 1, j) || !ins(i + 1, j) || !ins(i, j + 1) || j === 0)) P(i, 21 + j, '#d9b45a');
  // hoofd
  R(8, 15, 9, 3, md); for (let x = 8; x < 17; x += 2) { P(x, 16, m); P(x + 1, 17, m); }
  const face = (x, y, w, h) => { R(x, y, w, h, sk); };
  const eyes = y => { P(10, y, '#fff'); P(11, y, dk); P(13, y, dk); P(14, y, '#fff'); };
  if (A.h === 'great') { R(7, 6, 11, 11, m); R(16, 6, 2, 11, md); R(7, 6, 11, 1, ml); R(8, 10, 9, 1, dk); R(12, 7, 1, 10, '#d9a51f'); R(8, 9, 9, 1, '#d9a51f'); R(8, 11, 9, 1, '#d9a51f'); for (const [x, y] of [[9,13],[9,15],[10,14],[14,14],[15,13],[15,15]]) P(x, y, dk); }
  if (A.h === 'hound') { R(8, 5, 9, 12, m); R(10, 4, 5, 1, ml); R(7, 7, 11, 9, m); R(16, 7, 2, 9, md); R(9, 9, 3, 1, dk); R(13, 9, 3, 1, dk); R(10, 11, 5, 5, ml); R(11, 10, 3, 1, ml); for (const [x, y] of [[11,12],[13,12],[12,13],[11,14],[13,14]]) P(x, y, dk); P(7, 9, '#d9a51f'); P(17, 9, '#d9a51f'); }
  if (A.h === 'sallet') { R(8, 5, 9, 1, ml); R(7, 6, 11, 5, m); R(16, 6, 2, 6, md); R(8, 9, 9, 1, dk); R(6, 11, 13, 1, ml); R(8, 12, 9, 5, md); R(9, 13, 7, 1, m); R(12, 5, 1, 4, ml); }
  if (A.h === 'barbute') { R(8, 5, 9, 1, ml); R(7, 6, 11, 11, m); R(16, 6, 2, 11, md); R(9, 9, 7, 3, sk); R(11, 12, 3, 5, sk); eyes(10); R(12, 6, 1, 6, ml); R(11, 14, 3, 1, shade(sk, .6)); R(8, 8, 9, 1, '#d9a51f'); }
  if (A.h === 'kettle') { R(8, 9, 9, 8, md); face(9, 9, 7, 7); eyes(11); R(11, 14, 3, 1, shade(sk, .6)); P(12, 12, shade(sk, .8)); R(8, 4, 9, 4, m); R(9, 3, 7, 1, ml); R(15, 4, 2, 4, md); R(5, 8, 15, 1, ml); R(5, 9, 15, 1, md); }
  if (A.h === 'open') { R(7, 6, 11, 11, A.hair || md); if (!A.hair) for (let y = 6; y < 17; y++) for (let x = 7; x < 18; x++) if ((x + y) % 2) P(x, y, m); face(9, 8, 7, 8); eyes(10); P(12, 12, shade(sk, .8)); R(11, 14, 3, 1, A.hair ? '#b04040' : shade(sk, .6)); if (A.hair) { R(6, 9, 2, 12, A.hair); R(17, 9, 2, 12, A.hair); } }
  if (A.beard) { R(9, 13, 7, 4, A.beard); R(10, 17, 5, 2, A.beard); R(11, 14, 3, 1, '#5a2a1a'); }
  // helmteken
  const ck = A.ck || kk;
  if (A.c === 'plume') { R(12, 1, 2, 5, ck); R(13, 0, 4, 2, ck); R(16, 1, 3, 3, shade(ck, .85)); R(18, 3, 2, 4, shade(ck, .75)); }
  if (A.c === 'lion') M(8, 0, ['..yyyy...','.yoooy.y.','.yokoy..y','.yyoyyyyy','..yyyyyy.','..y.yy.y.'], {y: '#d9a51f', o: '#f6dc8a', k: dk});
  if (A.c === 'cross') { R(12, 0, 1, 6, '#b3262e'); R(10, 2, 5, 1, '#b3262e'); }
  if (A.c === 'horns') { M(3, 1, ['w.....','ww....','ww....','.www..','..www.'], {w: '#efe6c8'}); M(16, 1, ['.....w','....ww','....ww','..www.','.www..'], {w: '#efe6c8'}); }
  if (A.c === 'wings') { M(3, 1, ['w.w...','wwww..','.wwww.','..wwww','...www'], {w: '#f3efe0'}); M(16, 1, ['...w.w','..wwww','.wwww.','wwww..','www...'], {w: '#d9d3bd'}); }
  if (A.c === 'lily') M(9, 0, ['...y...','y.yyy.y','yyyyyyy','.yyyyy.','..yyy..','.yyyyy.'], {y: '#f2c230'});
  if (A.c === 'dragon') M(7, 0, ['.gg......','gkgg...g.','rggggg.gg','...gggggg','...ggggg.'], {g: '#3f9a4c', k: '#ffe36b', r: '#e04545'});
  if (A.c === 'rose') M(10, 0, ['.rrr.','rryrr','ryyyr','.rrr.','.ggg.'], {r: '#d23b4b', y: '#f2c230', g: '#2f7a3a'});
  if (A.c === 'crown') { R(8, 5, 9, 2, '#f2c230'); for (const x of [8, 10, 12, 14, 16]) P(x, 4, '#f2c230'); P(12, 3, '#f2c230'); P(10, 6, '#b3262e'); P(14, 6, '#2456a6'); }
  if (A.c === 'circlet') { R(8, 7, 9, 1, '#f2c230'); P(12, 7, '#b3262e'); }
  G.outline('#14131a');
  return avCache[code] = G.url();
}
// Kruisboogschutter, kijkt naar rechts. stage 0 = net afgeschoten/leeg, 1 = pees half gespannen, 2 = gespannen met pijl, 3 = schot
const shooterCache = {};
function shooterURL(stage) {
  if (shooterCache[stage]) return shooterCache[stage];
  const G = pixGrid(46, 40, 5), {P, R, L} = G, m = '#9aa3ad', md = '#6d757f', w = '#8a5a2e', wd = '#5f3b1c', g1 = '#7d2f2a', g2 = '#94403a', dk = '#15161c';
  // benen
  R(12, 28, 4, 9, '#4a4334'); R(18, 28, 4, 9, '#5a523f'); R(11, 36, 6, 2, '#33241a'); R(18, 36, 6, 2, '#33241a');
  // gewatteerd wambuis
  R(11, 15, 11, 14, g1); for (let x = 12; x < 22; x += 3) R(x, 15, 1, 14, g2); R(11, 23, 11, 1, '#3a2616'); P(16, 23, '#d9a51f'); R(12, 29, 10, 1, shade(g1, .8));
  // pijlkoker
  R(8, 19, 4, 9, wd); R(8, 19, 4, 1, '#d9a51f'); P(8, 17, '#e8e2d0'); P(9, 16, '#b3262e'); P(10, 17, '#e8e2d0'); P(11, 16, '#b3262e'); R(8, 18, 4, 1, '#c9b27a');
  // hoofd met ijzerhoed
  R(12, 6, 9, 9, md); for (let y = 7; y < 15; y++) for (let x = 12; x < 16; x++) if ((x + y) % 2) P(x, y, m);
  R(15, 7, 6, 7, '#e6b98e'); P(18, 9, dk); P(19, 9, '#fff'); P(21, 10, '#e6b98e'); P(21, 11, '#d8a478'); R(18, 12, 3, 1, '#7a4a22'); R(17, 8, 3, 1, '#7a4a22');
  R(12, 2, 9, 4, m); R(13, 1, 7, 1, '#c3c9d0'); R(9, 6, 15, 1, '#c3c9d0'); R(9, 7, 15, 1, md);
  // kruisboog
  const y = 17; R(18, y, 22, 2, w); R(18, y + 1, 22, 1, wd); R(17, y, 3, 4, wd); R(26, y + 2, 1, 3, md); R(40, y - 1, 2, 4, m);
  const bend = [0, 1, 3, 0][stage], tx = 35 - bend, top = y - 9 + bend, bot = y + 10 - bend;
  for (const o of [0, 1]) { L(39 + o, y, 38 + o, y - 5, o ? m : md); L(38 + o, y - 5, tx + o, top, o ? m : md); L(39 + o, y + 1, 38 + o, y + 6, o ? m : md); L(38 + o, y + 6, tx + o, bot, o ? m : md); }
  const nx = [35, 31, 26, 36][stage]; L(tx, top, nx, y, '#f3efe0'); L(tx, bot, nx, y + 1, '#f3efe0');
  if (stage === 2) { R(26, y - 1, 17, 1, '#e8d9a8'); P(43, y - 1, '#dfe5ea'); P(44, y - 1, '#dfe5ea'); P(42, y - 2, '#dfe5ea'); P(42, y, '#dfe5ea'); R(27, y - 2, 3, 1, '#b3262e'); }
  // armen
  R(14, 17, 5, 3, g2); R(18, 19, 8, 2, g2); R(25, 19, 3, 2, '#e6b98e'); if (stage === 1) { R(20, 15, 11, 2, g2); R(30, 15, 2, 3, '#e6b98e'); } else { R(20, 20, 13, 2, g2); R(32, 19, 3, 2, '#e6b98e'); }
  G.outline('#14131a');
  return shooterCache[stage] = G.url();
}
function weaponURL() { return shooterURL(2); }
// Decor: stad in de Lage Landen met stadsmuur, trapgevels, belfort en molen
function sceneryURL() {
  const W = 340, H = 84, G = pixGrid(W, H, 4), {P, R, L} = G;
  for (let y = 0; y < H; y++) R(0, y, W, 1, ['#6f9cc4', '#82abcd', '#98bbd6', '#b1cbdd', '#cbd9dc', '#e2dfcc'][Math.min(5, Math.floor(y / 9))]);
  for (const [x, y, w] of [[14, 8, 24], [96, 5, 20], [168, 12, 30], [228, 5, 18], [290, 10, 26]]) { R(x, y, w, 3, '#f3efe0'); R(x + 4, y - 2, w - 10, 2, '#fbf9f0'); }
  const win = (x, y) => { R(x, y, 2, 3, '#2b2a33'); P(x, y, '#e8c84a'); };
  const house = (x, w, top, c) => { const b = 58; const steps = Math.floor(w / 4); for (let i = 0; i < steps; i++) R(x + i * 2, top + (steps - i) * 2 - 2, w - i * 4, 2, shade(c, .92)); R(x, top + steps * 2, w, b - top - steps * 2, c); for (let y = top + steps * 2 + 2; y < b - 6; y += 6) for (let i = x + 2; i < x + w - 2; i += 4) win(i, y); };
  const cols = ['#a4523a', '#b8693f', '#8f4433', '#c08a52', '#9c5b48', '#b5774d']; let x = 0, i = 0;
  while (x < W) { const w = [14, 18, 14, 22, 18][i % 5]; house(x, w, 25 + (i * 7) % 11, cols[i % 6]); x += w; i++; }
  // belfort
  R(162, 23, 16, 44, '#b59a6a'); R(174, 23, 4, 44, '#957d52'); R(160, 21, 20, 3, '#cdb27e'); R(164, 14, 12, 7, '#b59a6a'); for (let k = 0; k < 6; k++) R(164 + k, 14 - k, 12 - 2 * k, 1, '#4a5564'); R(167, 27, 6, 6, '#f3efe0'); L(170, 28, 170, 30, '#26262e'); L(170, 30, 172, 30, '#26262e'); R(168, 16, 4, 4, '#2b2a33'); R(169, 17, 2, 2, '#d9a51f'); R(168, 39, 4, 7, '#2b2a33'); R(168, 51, 4, 7, '#2b2a33');
  // standerdmolen
  R(264, 26, 12, 16, '#7a5230'); R(269, 42, 2, 16, '#4d331c'); L(263, 58, 270, 46, '#4d331c'); L(277, 58, 270, 46, '#4d331c'); for (let k = 0; k < 6; k++) R(264 + k, 25 - k, 12 - 2 * k, 1, '#5a3a1e'); L(256, 18, 284, 46, '#efe6c8'); L(284, 18, 256, 46, '#efe6c8'); L(257, 18, 285, 46, '#c9b27a'); L(285, 18, 257, 46, '#c9b27a');
  // stadsmuur
  R(0, 52, W, 16, '#8b8779'); for (let k = 0; k < W; k += 8) R(k, 48, 5, 4, '#8b8779');
  for (let y = 52; y < 68; y += 4) { R(0, y + 3, W, 1, '#6f6b5f'); for (let k = (y / 4 % 2) * 4; k < W; k += 8) R(k, y, 1, 3, '#6f6b5f'); }
  for (const bx of [30, 92, 134, 206, 252, 304]) { const c = SHIRTS[(bx / 2) % 4 | 0]; R(bx, 50, 9, 12, c); R(bx, 50, 9, 1, '#d9a51f'); for (let k = 0; k < 3; k++) R(bx + k * 3, 62, 2, 2, c); R(bx + 3, 54, 3, 4, '#f2d26a'); }
  // toernooiveld
  R(0, 68, W, 16, '#8f9a4c'); for (let k = 0; k < 380; k++) P((k * 97) % W, 68 + (k * 31) % 16, k % 3 ? '#7f8b41' : '#a5ad5c'); R(0, 68, W, 1, '#5f6a34');
  return G.url();
}
