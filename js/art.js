// 內建插圖：動物、地圖、阿瓦隆角色。assets 資料夾放了同名圖片時會自動換成你的圖。
const ANIMALS = [
  { id: 'bluecat', name: '藍貓', dot: '#7c8ea8' }, { id: 'shiba', name: '柴犬', dot: '#e0943f' },
  { id: 'polarbear', name: '北極熊', dot: '#f4f3ec' }, { id: 'tapir', name: '馬來貘', dot: '#3a3744' },
  { id: 'platypus', name: '鴨嘴獸', dot: '#8a5b3b' }, { id: 'whitetiger', name: '白色老虎', dot: '#ffffff' },
  { id: 'horse', name: '黑馬', dot: '#37323f' }, { id: 'beaver', name: '河狸', dot: '#a56a38' },
  { id: 'penguin', name: '企鵝', dot: '#2c3550' }, { id: 'panda', name: '貓熊', dot: '#ffffff' },
];
const MAPS = [
  { id: 'snow', name: '冰天雪地' }, { id: 'maple', name: '楓葉森林' }, { id: 'beach', name: '海島沙灘' },
  { id: 'town', name: '農村小鎮' }, { id: 'nemophila', name: '粉蝶花花海' },
];

// ---------- 載入自訂圖片（純綠色背景會自動去背） ----------
const Custom = {}, waiting = {};
function loadCustom(key, path, keyed, done) {
  (waiting[key] ??= new Set()).add(done); // 同一張圖可能有好幾個頁面在等
  if (key in Custom) return;
  Custom[key] = null;
  const im = new Image();
  im.onload = () => {
    let out = im;
    if (keyed) try {
      const s = Math.min(1, 512 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = im.width * s; c.height = im.height * s;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height);
      const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
      let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
      for (let i = 0; i < p.length; i += 4) {
        const g = p[i + 1] - Math.max(p[i], p[i + 2]);
        if (g > 25) { p[i + 3] = Math.min(p[i + 3], clamp(255 - (g - 25) * 4, 0, 255)); p[i + 1] = Math.max(p[i], p[i + 2]); }
        if (p[i + 3] > 40) { const X = i / 4 % c.width, Y = (i / 4 / c.width) | 0; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      }
      x.putImageData(d, 0, 0);
      const t = document.createElement('canvas'); t.width = Math.max(1, x1 - x0 + 1); t.height = Math.max(1, y1 - y0 + 1);
      t.getContext('2d').drawImage(c, -x0, -y0); out = t;
    } catch {}
    Custom[key] = out; waiting[key].forEach(f => f());
  };
  im.onerror = () => {};
  im.src = path;
}

// ---------- 動物：腳底中心為原點，約 120×105，面向右 ----------
function drawAnimal(c, id, ph = null) {
  const run = ph !== null, S = run ? Math.sin(ph) : 0, hop = run ? Math.abs(Math.sin(ph)) * 7 : 0;
  const img = Custom['animal:' + id];
  c.save();
  if (img) { const k = Math.min(124 / img.width, 108 / img.height); c.translate(0, -hop); c.rotate(S * .07); c.drawImage(img, -img.width * k / 2, -img.height * k, img.width * k, img.height * k); c.restore(); return; }
  const O = '#26212f', L = 3; c.lineJoin = c.lineCap = 'round';
  const fin = (f, o = O, l = L) => { if (f) { c.fillStyle = f; c.fill(); } if (o) { c.strokeStyle = o; c.lineWidth = l; c.stroke(); } };
  const E = (x, y, a, b, f, r = 0, o = O) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); fin(f, o); };
  const P = (d, f, o = O, l) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (o) { c.strokeStyle = o; c.lineWidth = l || L; c.stroke(p); } };
  const limb = (x, y, len, a, w, col, paw) => {
    const X = x + Math.sin(a) * len, Y = y + Math.cos(a) * len;
    for (const [lw, s] of [[w + L * 2, O], [w, col]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.lineWidth = lw; c.strokeStyle = s; c.stroke(); }
    if (paw) { c.beginPath(); c.arc(X, Y, w / 2, 0, 7); c.fillStyle = paw; c.fill(); }
  };
  const eye = (x, y, r = 3.4, iris) => { if (iris) E(x, y, r + 2.2, r + 2.6, iris, 0, O); E(x, y, r * (iris ? .62 : 1), r * (iris ? 1 : 1.15), O, 0, null); E(x + 1.1, y - 1.4, r * .36, r * .36, '#fff', 0, null); };
  const mouth = (x, y) => P(`M${x - 5} ${y}q2.500 4 5 0q2.500 4 5 0`, null, O, 2.2);
  const blush = (x, y, f = '#f58f8f99') => E(x, y, 4, 2.6, f, 0, null);

  if (id === 'penguin') {
    c.translate(0, -hop * .7); c.rotate(run ? S * .16 + .08 : 0);
    const f = run ? Math.cos(ph) * 7 : 0;
    E(-9 + f, -4, 11, 5, '#f39a2b'); E(11 - f, -4, 11, 5, '#f39a2b');
    P(`M-27 -58Q${-48 - S * 8} ${-46 - Math.abs(S) * 14} ${-42 - S * 4} -26Q-30 -30 -26 -40Z`, '#232b45');
    P('M0 -100C31 -100 33 -66 33 -44C33 -18 22 -7 0 -7C-22 -7 -33 -18 -33 -44C-33 -66 -31 -100 0 -100Z', '#2c3550');
    P('M6 -58C28 -60 29 -40 27 -30C25 -15 17 -9 3 -9C-11 -9 -18 -18 -17 -34C-16 -50 -8 -58 6 -58Z', '#fff', null);
    P('M7 -72C3 -90 -17 -86 -14 -70C-12 -58 6 -56 8 -56C22 -56 31 -62 30 -74C28 -88 12 -88 7 -72Z', '#fff', null);
    eye(-3, -72); eye(20, -72); P('M4 -67L19 -67L14 -58Q11 -56 8 -59Z', '#f7b731'); blush(-8, -63); blush(26, -63);
    P(`M22 -56Q${44 + S * 8} ${-48 - Math.abs(S) * 14} ${42 + S * 5} -28Q30 -30 24 -40Z`, '#2c3550');
    c.restore(); return;
  }

  // 四足動物設定
  const A = {
    bluecat: { col: '#8496b0', far: '#6b7c95', leg: [17, 13, '#8496b0'], body: [34, 21, -33], head: [29, -61] },
    shiba: { col: '#e39a45', far: '#c47f30', leg: [20, 11, '#e39a45', '#fff6e6'], body: [33, 19, -36], head: [30, -63] },
    polarbear: { col: '#faf9f3', far: '#dcdcd6', leg: [16, 17, '#faf9f3'], body: [39, 25, -36], head: [33, -62] },
    tapir: { col: '#37333f', far: '#24212b', leg: [18, 14, '#37333f'], body: [39, 23, -37], head: [36, -56] },
    platypus: { col: '#8d5d3c', far: '#4b4552', leg: [10, 12, '#5b5462'], body: [40, 19, -25], head: [32, -40] },
    whitetiger: { col: '#fdfdfb', far: '#d9d9dc', leg: [19, 14, '#fdfdfb'], body: [36, 21, -36], head: [31, -63] },
    horse: { col: '#3c3746', far: '#292531', leg: [33, 9, '#3c3746', '#8c8298'], body: [34, 18, -50], head: [40, -80] },
    beaver: { col: '#a86c39', far: '#7f4e26', leg: [12, 13, '#8f5a2d'], body: [35, 24, -31], head: [29, -59] },
    panda: { col: '#fdfdfb', far: '#1f1c28', leg: [16, 17, '#2d2937'], body: [37, 24, -35], head: [30, -63] },
  }[id];
  const [len, w, lc, paw] = A.leg, [bx, by, yy] = A.body, hip = -len - w / 2 + 1, sw = id === 'platypus' ? .65 : .8;
  if (id === 'platypus') c.scale(.92, .92);
  c.translate(0, -hop); c.rotate(run ? Math.cos(ph) * .06 : 0);
  const a = k => run ? Math.sin(ph + k) * sw : 0;
  limb(-bx * .5, hip, len, a(2.6) - .1, w, A.far); limb(bx * .62, hip, len, a(.5) + .1, w, A.far);
  // 尾巴
  const t = S * 5;
  if (id === 'bluecat' || id === 'whitetiger') {
    const d = `M-28 -38Q-54 ${-36 + t} -50 ${-60 + t}Q-48 ${-74 + t} -56 ${-78 + t}`; P(d, null, O, 16); P(d, null, A.col, 10);
    if (id === 'whitetiger') { c.setLineDash([5, 8]); P(d, null, '#37323f', 10); c.setLineDash([]); c.lineCap = 'round'; }
  }
  if (id === 'shiba') { P(`M-26 -44C-50 -44 ${-54 + t} -72 -36 ${-74 + t * .4}C-22 -76 -18 -58 -30 -56`, '#e39a45'); P(`M-40 -62C-41 -70 -30 -71 -28 -64`, null, '#fff6e6', 5); }
  if (id === 'polarbear' || id === 'panda') E(-bx - 1, yy - 7, 7, 6, A.col);
  if (id === 'tapir') E(-bx, yy - 6, 5, 5, A.col);
  if (id === 'platypus') { P(`M-32 -33Q-50 ${-40 + t} -64 ${-30 + t}Q-67 ${-20 + t} -55 ${-16 + t}Q-42 -14 -32 -17Z`, '#71482c'); }
  if (id === 'beaver') {
    P(`M-29 -28Q-44 ${-44 + t} -62 ${-38 + t}Q-72 ${-28 + t} -62 ${-17 + t}Q-46 -10 -29 -17Z`, '#5b4a45');
    P(`M-40 ${-33 + t}L-54 ${-18 + t}M-51 ${-38 + t}L-63 ${-24 + t}M-40 ${-20 + t * .6}L-54 ${-36 + t}M-52 ${-17 + t}L-65 ${-31 + t}`, null, '#3a2e2c', 2);
  }
  if (id === 'horse') P(`M-31 -60C-46 -64 ${-56 - t} -50 ${-60 - t} -30C-50 -34 -42 -36 -32 -46Z`, '#75688a');
  // 身體與花紋
  if (id === 'horse') P('M14 -52L30 -82L46 -70L33 -44Z', A.col);
  c.beginPath(); c.ellipse(0, yy, bx, by, 0, 0, 7); c.save(); c.fillStyle = A.col; c.fill(); c.clip();
  if (id === 'shiba') E(6, yy + 18, 34, 12, '#fff6e6', 0, null);
  if (id === 'tapir') P(`M-27 ${yy - 30}Q-14 ${yy} -24 ${yy + 30}L10 ${yy + 30}Q2 ${yy} 8 ${yy - 30}Z`, '#f3f1ee', null);
  if (id === 'platypus') E(6, yy + 16, 36, 11, '#c79a6d', 0, null);
  if (id === 'beaver') E(8, yy + 20, 26, 14, '#c98f58', 0, null);
  if (id === 'panda') P(`M8 ${yy - 30}L32 ${yy - 30}L32 ${yy + 30}L12 ${yy + 30}Q4 ${yy} 8 ${yy - 30}Z`, '#2d2937', null);
  if (id === 'whitetiger') for (const X of [-26, -13, 0, 12]) { P(`M${X} ${yy - 24}q5 9 1 17`, null, '#37323f', 4.500); P(`M${X - 3} ${yy + 22}q4 -5 2 -10`, null, '#37323f', 3.500); }
  c.restore(); c.beginPath(); c.ellipse(0, yy, bx, by, 0, 0, 7); fin(null);
  limb(-bx * .66, hip, len, a(3.1), w, lc, paw); limb(bx * .45, hip, len, a(0), w, lc, paw);
  if (id === 'whitetiger') { P(`M${-bx * .66 - 6} ${hip + 3}h7M${bx * .45 - 6} ${hip + 3}h7`, null, '#37323f', 3); }

  // 頭
  c.translate(A.head[0], A.head[1]); c.rotate(run ? -Math.cos(ph) * .05 : 0);
  switch (id) {
    case 'bluecat':
      P('M-22 -8L-21 -34L-3 -21ZM22 -8L23 -34L5 -21Z', A.col); P('M-18 -15L-17 -26L-9 -20ZM18 -15L19 -26L11 -20Z', '#d8a3ab', null);
      E(0, 0, 28, 23, A.col); E(3, 9, 12, 8, '#a5b4c9', 0, null); eye(-8, -2, 4.2, '#f2a92c'); eye(14, -2, 4.2, '#f2a92c');
      P('M0 5h7l-3.500 4Z', '#4b4a60', O, 1.5); mouth(3.5, 10); P('M-13 8l-13 -2M-13 12l-12 3M20 8l12 -2M20 12l11 3', null, O, 1.6); break;
    case 'shiba':
      P('M-21 -8L-19 -33L-2 -20ZM21 -8L22 -33L6 -20Z', A.col); P('M-16 -16L-15 -25L-8 -19ZM17 -16L18 -25L11 -19Z', '#fff6e6', null);
      E(0, 0, 26, 22, A.col); c.save(); c.beginPath(); c.ellipse(0, 0, 24.500, 20.500, 0, 0, 7); c.clip(); E(-16, 12, 16, 13, '#fff6e6', 0, null); E(21, 12, 15, 13, '#fff6e6', 0, null); E(4, 12, 13, 11, '#fff6e6', 0, null); c.restore();
      E(-7, -11, 3.500, 2.500, '#fff6e6', 0, null); E(14, -11, 3.500, 2.500, '#fff6e6', 0, null); eye(-7, -2); eye(14, -2); E(5, 5, 4.500, 3.400, O, 0, null); P('M-1 10Q5 19 11 10Z', '#e8626a', O, 2); break;
    case 'polarbear':
      E(-17, -17, 8, 8, A.col); E(16, -18, 8, 8, A.col); E(-17, -17, 3.600, 3.600, '#cfcfd2', 0, null); E(16, -18, 3.600, 3.600, '#cfcfd2', 0, null);
      E(0, 0, 25, 22, A.col); E(9, 7, 14, 10.500, '#fff'); eye(-6, -5, 3); eye(14, -6, 3); E(12, 1.500, 5, 3.600, O, 0, null); mouth(11, 8); break;
    case 'panda':
      E(-18, -18, 9, 9, '#2d2937'); E(18, -18, 9, 9, '#2d2937'); E(0, 0, 27, 23, A.col);
      E(-8, 0, 7.500, 9, '#2d2937', .5, null); E(15, 0, 7.500, 9, '#2d2937', -.5, null); E(-7, -1, 2.800, 3, '#fff', 0, null); E(14, -1, 2.800, 3, '#fff', 0, null); E(-6.500, -1, 1.500, 1.800, O, 0, null); E(14.500, -1, 1.500, 1.800, O, 0, null);
      E(4, 7, 4, 2.800, O, 0, null); mouth(4, 11); break;
    case 'whitetiger':
      E(-18, -17, 8, 8, A.col); E(18, -17, 8, 8, A.col); E(-18, -17, 3.600, 3.600, '#37323f', 0, null); E(18, -17, 3.600, 3.600, '#37323f', 0, null);
      E(0, 0, 27, 23, A.col); P('M3 -21v9M-5 -20l3 7M11 -20l-3 7M-26 -2l9 2M-25 7l9 0M26 -2l-6 2M25 7l-6 0', null, '#37323f', 3.600);
      eye(-7, -2, 3.800, '#7cc7ea'); eye(14, -2, 3.800, '#7cc7ea'); P('M-.5 5h8l-4 4.500Z', '#e8858f', O, 1.5); mouth(3.5, 11); P('M-10 10l-8 3M17 10l8 3', null, O, 1.5); break;
    case 'beaver':
      E(-17, -16, 6.500, 6.500, '#7f4e26'); E(17, -16, 6.500, 6.500, '#7f4e26'); E(0, 0, 25, 22, A.col); P('M1 9h5.800v9h-5.800ZM6.800 9h5.800v9h-5.800Z', '#fff', O, 2);
      E(6, 6, 13, 7.500, '#d9a873'); eye(-6, -5); eye(15, -5); E(7, 1, 5.200, 3.600, O, 0, null); break;
    case 'tapir':
      E(-12, -17, 7, 9, A.col, -.3); P('M-17 -23q4 -4 8 0', null, '#fff', 3.500);
      P('M-24 10C-26 -14 -8 -23 6 -19C20 -16 30 -8 35 4C40 12 38 22 32 23C27 24 27 17 23 13C14 20 -12 24 -24 10Z', A.col); P('M34 15q-5 1 -7 4', null, '#7a7386', 2.200); eye(8, -6, 3.200); P('M7 -10q3 -3 6 -1', null, '#8a8396', 2); P('M9 12q7 1 13 -3', null, '#8a8396', 2.200); break;
    case 'platypus':
      E(0, 0, 21, 18, A.col); P('M12 -3C24 -7 44 -4 46 3C47 10 28 13 12 10Z', '#56637d'); P('M14 5q16 3 31 -1', null, O, 2); E(27, -1, 1.500, 1.200, O, 0, null); E(7, -5, 6, 6, '#c79a6d', 0, null); eye(7, -5, 3.200); break;
    case 'horse':
      P('M-13 8C-30 2 -30 -18 -12 -20C-22 -8 -14 0 -8 4ZM-14 26C-30 20 -32 8 -24 2C-22 12 -14 16 -8 16Z', '#75688a');
      P('M3 -13L10 -27L14 -11Z', A.far); P('M-8 -14L-3 -28L5 -14Z', A.col); P('M-15 8C-18 -12 -2 -18 10 -13C20 -8 28 4 32 12C34 20 26 24 19 20C10 15 2 18 -8 18Z', A.col);
      P('M-8 -19C6 -24 10 -14 6 -5C2 -12 -4 -12 -8 -10Z', '#75688a'); eye(8, -2, 3.400); E(9.200, -3.500, 1.300, 1.300, '#fff', 0, null); E(27, 13, 1.800, 1.600, '#8c8298', 0, null); P('M20 18q4 -1 6 -3', null, '#8c8298', 2); break;
  }
  c.restore();
}
// 把動物畫進一張小圖卡
function portrait(cv, id, ph = null) {
  const [x, w, h] = fitCanvas(cv), k = Math.min(w / 134, h / 114);
  x.clearRect(0, 0, w, h); x.translate(w / 2 + (id === 'penguin' ? 0 : -3 * k), h - 6 * k); x.scale(k, k); drawAnimal(x, id, ph);
}

// ---------- 地圖 ----------
const rnd = (i, s = 1) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const TRACK = { snow: ['#eef6fa', '#c2dbe6'], maple: ['#d19a5c', '#b67c40'], beach: ['#f6dfa8', '#e2c27e'], town: ['#c6a46c', '#a98649'], nemophila: ['#d8c9a0', '#bda978'] };
// 畫背景：cam 為鏡頭位置，h 為風景高度（地平線到跑道）
function drawScene(c, map, cam, w, h, time = 0) {
  const U = h / 220, img = Custom['map:' + map];
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  if (img) { // 自訂圖：左右鏡射接續，無縫捲動
    const iw = img.width * h / img.height, off = cam * .35;
    for (let i = Math.floor(off / iw); i * iw - off < w; i++) { c.save(); c.translate(i * iw - off, 0); if (i & 1) { c.translate(iw, 0); c.scale(-1, 1); } c.drawImage(img, 0, 0, iw + 1, h); c.restore(); }
    c.restore(); return;
  }
  const sky = { snow: ['#7fc4e8', '#e4f5fb'], maple: ['#f8b96b', '#ffeccb'], beach: ['#3fb4e4', '#c5f0f5'], town: ['#6fc2ee', '#e3f6e4'], nemophila: ['#79c5f2', '#e6f6ff'] }[map];
  const g = c.createLinearGradient(0, 0, 0, h * .8); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const el = (x, y, a, b, f, r = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); };
  const poly = (f, ...p) => { c.fillStyle = f; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.fill(); };
  // 重複物件：step 間距、f 視差係數；fn 以地面點為原點、單位已縮放
  const rep = (step, f, y, fn) => { const s = step * U, o = cam * f; for (let i = Math.floor((o - s * 1.5) / s); i * s - o < w + s * 1.5; i++) { c.save(); c.translate(i * s - o + rnd(i, step) * s * .35, y * U); c.scale(U, U); fn(i); c.restore(); } };
  const cloud = col => rep(230, .06, 45, i => { c.translate(0, rnd(i, 3) * 34); el(0, 0, 34, 12, col); el(-12, -9, 16, 13, col); el(11, -11, 19, 16, col); });
  const hills = (col, y, A, step, f) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 6; x += 6) { const q = (x + cam * f) / (step * U); c.lineTo(x, (y - A * (Math.sin(q * 6.283) * .6 + Math.sin(q * 2.7 + 1) * .4)) * U); } c.lineTo(w, h); c.fill(); };

  if (map === 'snow') {
    cloud('#ffffffcc');
    rep(190, .15, 190, i => { const H = 95 + rnd(i) * 45; poly('#86b4d3', [-120, 0], [0, -H], [120, 0]); poly('#6b9cc0', [0, -H], [120, 0], [24, 0]); poly('#fff', [0, -H], [-34, -H * .72], [-14, -H * .77], [0, -H * .66], [14, -H * .78], [34, -H * .72]); });
    hills('#d5eaf4', 178, 10, 330, .3);
    rep(105, .5, 208, i => { if (i % 4 === 0) { el(0, 0, 42, 38, '#fff'); poly('#d5eaf4', [-50, 0], [50, 0], [50, 30], [-50, 30]); c.strokeStyle = '#a9cbdd'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 41, Math.PI, 0); c.moveTo(-36, -18); c.lineTo(36, -18); c.moveTo(0, -18); c.lineTo(0, -41); c.moveTo(-20, -18); c.lineTo(-24, 0); c.stroke(); el(14, 0, 13, 17, '#54809c'); poly('#d5eaf4', [-2, 0], [30, 0], [30, 20], [-2, 20]); }
      else { const s = .8 + rnd(i, 5) * .5; c.scale(s, s); poly('#70523e', [-4, 0], [4, 0], [4, -14], [-4, -14]); for (const [y, r] of [[-10, 26], [-28, 21], [-45, 15]]) { poly('#2f7a6e', [-r, y], [0, y - 30], [r, y]); poly('#fff', [-r * .6, y - 12], [0, y - 30], [r * .6, y - 12], [r * .2, y - 8], [-r * .2, y - 14]); } } });
    hills('#f7fcff', 208, 4, 200, .8);
  }
  if (map === 'maple') {
    el(w * .78, 50 * U, 24 * U, 24 * U, '#fff3d6'); hills('#e59a58', 130, 22, 420, .1); hills('#cf7238', 155, 14, 300, .22);
    const tree = (i, cols, s) => { c.scale(s, s); poly('#6b4330', [-6, 4], [-3, -50], [3, -50], [7, 4]); const k = cols[Math.abs(i) % cols.length]; el(-18, -58, 23, 20, k[1]); el(19, -56, 23, 20, k[1]); el(0, -76, 27, 24, k[0]); el(-10, -62, 18, 14, k[0]); el(15, -66, 12, 10, k[2]); };
    rep(66, .4, 184, i => tree(i, [['#d9622b', '#b94a20', '#ee8a4a'], ['#e8952f', '#c9771c', '#f7b757']], .75 + rnd(i) * .25));
    hills('#a8562a', 190, 5, 240, .6);
    rep(118, .75, 212, i => tree(i, [['#cf3325', '#a5231b', '#ec6148'], ['#f0a52e', '#d18018', '#ffcf66'], ['#e2572a', '#bd3f1b', '#f78a55']], 1.05 + rnd(i, 2) * .35));
    hills('#8f4522', 214, 3, 160, .9);
  }
  if (map === 'beach') {
    el(w * .8, 46 * U, 20 * U, 20 * U, '#fff6c9'); cloud('#fff');
    rep(520, .07, 122, i => { el(0, 2, 75, 24, '#3f9a63'); el(38, 4, 45, 15, '#57b276'); });
    c.fillStyle = '#1d93c4'; c.fillRect(0, 118 * U, w, h); c.fillStyle = '#35b5d2'; c.fillRect(0, 144 * U, w, h);
    rep(74, .2, 132, i => { c.fillStyle = '#ffffff88'; c.fillRect(Math.sin(time + i) * 8, (i & 1) * 18, 30, 2.6); });
    rep(430, .16, 140, () => { poly('#8d4f32', [-22, 0], [26, 0], [18, 10], [-15, 10]); poly('#fff', [0, -3], [0, -46], [26, -3]); poly('#ff8a5c', [-4, -3], [-4, -38], [-22, -3]); });
    hills('#fff', 183 + Math.sin(time * 1.5) * 3, 3, 130, .5); hills('#f9e6b6', 190 + Math.sin(time * 1.5) * 3, 3, 130, .5);
    rep(170, .75, 214, i => { if (i % 3 === 0) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -62); c.stroke(); for (let k = 0; k < 6; k++) poly(k & 1 ? '#fff' : '#ec4b3c', [0, -74], [-42 + k * 14, -48 - Math.sin((k) / 6 * Math.PI) * 8], [-42 + (k + 1) * 14, -48 - Math.sin((k + 1) / 6 * Math.PI) * 8]); }
      else { const b = 8 + rnd(i) * 16, H = 92 + rnd(i, 4) * 24; c.strokeStyle = '#a5713f'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 4); c.quadraticCurveTo(0, -H * .5, b, -H); c.stroke(); c.translate(b, -H); for (const r of [-2.9, -2.2, -1.2, -.4, .25, 3]) { c.save(); c.rotate(r + Math.sin(time * 1.3 + i) * .04); c.fillStyle = r < -1.3 && r > -2.5 ? '#3fae63' : '#2b9152'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(26, -17, 54, 8); c.quadraticCurveTo(26, 3, 0, 0); c.fill(); c.restore(); } el(-4, 5, 5, 5, '#7a4a28'); el(5, 6, 5, 5, '#7a4a28'); } });
  }
  if (map === 'town') {
    cloud('#fff'); hills('#8fcf8a', 138, 20, 400, .1); hills('#66b56a', 165, 10, 300, .25);
    for (let r = 0; r < 4; r++) hills(r & 1 ? '#8cc152' : '#a5d164', 176 + r * 8, 3, 360, .38);
    rep(175, .55, 206, i => { const k = Math.abs(i) % 4;
      if (k === 1) { poly('#efe6d5', [-15, 0], [-10, -70], [10, -70], [15, 0]); poly('#b5483a', [-14, -68], [0, -88], [14, -68]); c.translate(0, -66); c.rotate(time * 1.2); for (let q = 0; q < 4; q++) { c.rotate(1.571); c.fillStyle = '#fff'; c.fillRect(2, -5, 44, 12); c.fillStyle = '#7c5a3c'; c.fillRect(0, -1.500, 46, 3); } el(0, 0, 5, 5, '#7c5a3c'); }
      else { const R = ['#c8452f', '', '#3d6ea5', '#d98227'][k]; poly('#fff5e2', [-34, 0], [-34, -36], [34, -36], [34, 0]); poly(R, [-42, -34], [-24, -66], [24, -66], [42, -34]); c.fillStyle = '#8a5a3a'; c.fillRect(-7, -24, 14, 24); c.fillStyle = '#79bfe0'; c.fillRect(-27, -27, 13, 12); c.fillRect(14, -27, 13, 12); el(54, -14, 15, 18, '#3f9a52'); el(64, -8, 13, 13, '#56b066'); } });
    c.fillStyle = '#7fbe55'; c.fillRect(0, 205 * U, w, h); rep(26, .85, 214, () => { c.fillStyle = '#fff'; c.fillRect(0, -19, 6, 20); c.fillRect(-12, -14, 30, 3.500); c.fillRect(-12, -7, 30, 3.500); });
  }
  if (map === 'nemophila') { // 粉蝶花（Nemophila）：藍色小花海
    cloud('#fff'); hills('#b7dcf5', 122, 16, 420, .08); hills('#8dbdf0', 142, 22, 520, .16);
    rep(560, .16, 124, () => { poly('#6b4b38', [-4, 10], [-2, -36], [2, -36], [5, 10]); el(0, -48, 30, 25, '#4f9d58'); el(-15, -38, 18, 14, '#418a4a'); el(16, -40, 17, 14, '#62b069'); });
    hills('#6ea6ea', 166, 9, 330, .34);
    rep(9, .34, 172, i => el(0, rnd(i, 8) * 26, 2.2, 1.700, i & 1 ? '#fff' : '#a9d0fb'));
    hills('#5b93dd', 192, 5, 260, .62); hills('#4d8a58', 214, 3, 200, .85);
    const fl = (i, s) => { c.strokeStyle = '#4b9a55'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 14); c.lineTo(0, 0); c.stroke(); c.scale(s, s * .82); c.rotate(rnd(i, 9) * 2); for (let k = 0; k < 5; k++) { c.rotate(1.2566); el(0, -6.500, 5.400, 6.500, '#4f95ee'); el(0, -3, 3.600, 4.500, '#e9f5ff'); } el(0, 0, 2, 2, '#5c6b2a'); };
    rep(17, .62, 190, i => { c.translate(0, rnd(i, 6) * 12); fl(i, .62); }); rep(22, .85, 206, i => { c.translate(0, rnd(i, 7) * 8); fl(i, 1); });
    rep(210, .5, 120, i => { const f = Math.abs(Math.sin(time * 9 + i)); c.translate(Math.sin(time + i) * 18, Math.sin(time * 1.7 + i * 2) * 14); for (const s of [-1, 1]) { el(s * 5 * f, -3, 6 * f + .5, 6, '#fff3a8', s * .4); el(s * 4 * f, 4, 4 * f + .5, 4, '#ffe066'); } });
  }
  c.restore();
}
// 前景飄落物
function drawWeather(c, map, w, h, cam, t) {
  if (map === 'snow') { c.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { const z = .5 + rnd(i, 2), x = ((rnd(i) * w * 1.3 - cam * .3 * z - t * 20) % w + w) % w, y = (rnd(i, 3) * h + t * 55 * z) % h; c.globalAlpha = .9; c.beginPath(); c.arc(x, y, 1.5 + z * 1.6, 0, 7); c.fill(); } c.globalAlpha = 1; }
  if (map === 'maple') for (let i = 0; i < 16; i++) { const z = .6 + rnd(i, 2) * .6, x = ((rnd(i) * w - cam * .4 * z + Math.sin(t * 2 + i) * 18) % w + w) % w, y = (rnd(i, 3) * h + t * 60 * z) % h; c.save(); c.translate(x, y); c.rotate(t * 2 + i); c.scale(z, z); c.fillStyle = ['#d8351f', '#f0912b', '#e65a25'][i % 3]; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k & 1 ? 3.2 : 8; c.lineTo(Math.sin(k * .628) * r, -Math.cos(k * .628) * r); } c.fill(); c.restore(); }
}

// ---------- 阿瓦隆角色 ----------
const ROLES = [
  { id: 'merlin', name: '梅林' }, { id: 'percival', name: '派西維爾' }, { id: 'lancelot-good', name: '蘭斯洛特', side: '好' }, { id: 'lancelot-evil', name: '蘭斯洛特', side: '壞', bad: 1 },
  { id: 'morgana', name: '魔甘娜', side: '壞', bad: 1 }, { id: 'mordred', name: '墨德雷德', side: '壞', bad: 1 }, { id: 'assassin', name: '刺客', side: '壞', bad: 1 }, { id: 'oberon', name: '奧伯倫', side: '壞', bad: 1 },
];
const helm = (a, b, slit, plume) => `<path d="M50 22C46 4 70 0 82 12C74 12 66 16 58 24Z" fill="${plume}"/><path d="M22 100Q22 78 50 78T78 100Z" fill="${b}"/><path d="M28 44Q28 20 50 20T72 44V66Q66 80 50 84Q34 80 28 66Z" fill="${a}"/><path d="M50 20T72 44V66Q66 80 50 84Z" fill="${b}"/><path d="M30 46H70V53H54V72H46V53H30Z" fill="${slit}"/>`;
const ROLE_ART = {
  merlin: '<path d="M14 100Q18 74 50 72T86 100Z" fill="#3656a8"/><path d="M30 48H70V60H30Z" fill="#f1c9a5"/><path d="M28 54Q36 60 42 56Q50 52 58 56Q64 60 72 54Q74 84 50 97Q26 84 28 54Z" fill="#f4f4f7"/><path d="M42 62Q50 58 58 62Q50 67 42 62Z" fill="#b5655c"/><path d="M36 50Q40 46 44 50M56 50Q60 46 64 50" stroke="#26314f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M14 46Q50 34 86 46Q84 52 50 46Q16 52 14 46Z" fill="#27408a"/><path d="M28 42Q42 22 46 4Q62 18 72 42Q50 36 28 42Z" fill="#3656a8"/><path d="m54 18 2.500 5 5.500.7-4 3.800 1 5.500-5-2.700-5 2.700 1-5.500-4-3.800 5.500-.7Z" fill="#ffd55c"/>',
  percival: '<path d="M18 100Q22 76 50 74T82 100Z" fill="#c9d3de"/><path d="M36 96 50 78 64 96Z" fill="#e8b93c"/><path d="M34 42H66V60Q62 76 50 76T34 60Z" fill="#f1c9a5"/><path d="M42 56h2M56 56h2" stroke="#2a2a3a" stroke-width="5" stroke-linecap="round"/><path d="M44 66Q50 70 56 66" stroke="#a6594f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M28 60V40Q28 16 50 16T72 40V60L64 66V46Q50 40 36 46V66Z" fill="#dde5ed"/><path d="M46 8H54V42L50 46L46 42Z" fill="#e8b93c"/><path d="M50 16T72 40V60L64 66V46Q58 42 54 42V16Z" fill="#b3c0ce"/>',
  'lancelot-good': helm('#f0f4f8', '#b9c7d6', '#173f57', '#2d8fd8'),
  'lancelot-evil': helm('#4a4657', '#2f2b3a', '#ff5a3c', '#c9202c'),
  morgana: '<path d="M16 100Q8 20 50 18T84 100Z" fill="#231a33"/><path d="M26 100Q30 80 50 78T74 100Z" fill="#6e2f86"/><path d="M34 44Q34 30 50 30T66 44V56Q62 74 50 76T34 56Z" fill="#f3d9d3"/><path d="M34 46Q34 28 50 30Q42 36 34 50ZM66 46Q66 28 50 30Q58 36 66 50Z" fill="#231a33"/><path d="M39 51Q43 47 47 52M53 52Q57 47 61 51" stroke="#3a1d4c" stroke-width="3.500" fill="none" stroke-linecap="round"/><path d="M44 64Q50 61 56 64Q50 70 44 64Z" fill="#b3173a"/><path d="M30 28 28 8 40 18 50 4 60 18 72 8 70 28Q50 20 30 28Z" fill="#b48ad8"/><circle cx="50" cy="17" r="3.500" fill="#ff5577"/>',
  mordred: '<path d="M14 100Q16 74 50 74T86 100Z" fill="#26222f"/><path d="M24 30Q6 26 8 4Q18 18 34 20ZM76 30Q94 26 92 4Q82 18 66 20Z" fill="#d8c9a8"/><path d="M26 46Q26 16 50 16T74 46V62L60 86H40L26 62Z" fill="#3a3546"/><path d="M50 16T74 46V62L60 86H50Z" fill="#28242f"/><path d="M32 46 47 53 45 59 33 55ZM68 46 53 53 55 59 67 55Z" fill="#ffcf3d"/><path d="M42 70V82M50 68V84M58 70V82" stroke="#100e15" stroke-width="3.500"/><path d="M46 12H54L52 46H48Z" fill="#a3172a"/>',
  assassin: '<path d="M10 100Q14 70 50 68T90 100Z" fill="#30323c"/><path d="M20 78Q16 12 50 10T80 78Q64 90 50 90T20 78Z" fill="#454955"/><path d="M32 70Q28 28 50 26T68 70Q60 80 50 80T32 70Z" fill="#17181e"/><path d="M35 48Q50 42 65 48V58Q50 54 35 58Z" fill="#e8c2a0"/><path d="M40 51h6M54 51h6" stroke="#17181e" stroke-width="4" stroke-linecap="round"/><path d="M33 58Q50 52 67 58Q66 78 50 80T33 58Z" fill="#8d1b30"/><g transform="rotate(32 76 78)"><path d="M72 42 76 32 80 42V74H72Z" fill="#e6ebf1"/><path d="M76 32 80 42V74H76Z" fill="#aab5c2"/><path d="M64 74H88V79H64Z" fill="#d6a93a"/><path d="M73 79H79V95H73Z" fill="#6b4330"/></g>',
  oberon: '<path d="M16 100Q20 76 50 74T84 100Z" fill="#274a36"/><path d="M34 52 10 36Q14 58 34 64ZM66 52 90 36Q86 58 66 64Z" fill="#8fae7c"/><path d="M32 42Q32 24 50 24T68 42V58Q64 78 50 80T32 58Z" fill="#a9c795"/><path d="M38 52 47 55 39 58ZM62 52 53 55 61 58Z" fill="#fff2a0" stroke="#1f3324" stroke-width="2.500" stroke-linejoin="round"/><path d="M42 68Q50 72 59 65" stroke="#1f3324" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M36 26Q24 18 26 4M30 14 20 10M64 26Q76 18 74 4M70 14 80 10" stroke="#8a6238" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M28 34Q36 18 50 26Q64 18 72 34Q60 30 50 34Q40 30 28 34Z" fill="#d88a2a"/>',
};
const roleSVG = id => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${ROLES.find(r => r.id === id).bad ? '#e7a4a6' : '#9bd5e2'}"/>${ROLE_ART[id]}</svg>`;
function rolePic(id) { const im = Custom['role:' + id]; return `<span class="pic">${im ? `<img alt="" src="${im.src}">` : roleSVG(id)}</span>`; }
