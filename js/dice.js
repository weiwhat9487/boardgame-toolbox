{ // ---------- 擲骰子（自製 3D，不需外部程式庫） ----------
  const V = { add: (a, b) => a.map((v, i) => v + b[i]), mul: (a, k) => a.map(v => v * k), dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => V.mul(a, 1 / Math.hypot(...a)) };
  // 矩陣以三列表示
  const mv = (m, v) => [V.dot(m[0], v), V.dot(m[1], v), V.dot(m[2], v)];
  const tr = m => [0, 1, 2].map(i => [m[0][i], m[1][i], m[2][i]]);
  const mm = (a, b) => { const t = tr(b); return a.map(r => t.map(c => V.dot(r, c))); };
  const rot = ([x, y, z], a) => { const c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]]; };

  function solid(pts, centers, per) { // 由面法向量找出各面頂點，並建立每面的座標系
    return centers.map(N => {
      N = V.norm(N); const v = [...pts].sort((a, b) => V.dot(b, N) - V.dot(a, N)).slice(0, per), C = V.mul(v.reduce(V.add), 1 / per);
      const ref = per === 4 ? V.add(v[0], V.mul([...v].sort((a, b) => Math.hypot(...V.add(a, V.mul(v[0], -1))) - Math.hypot(...V.add(b, V.mul(v[0], -1))))[1], 1)) : v[0];
      let U = V.add(ref, V.mul(N, -V.dot(ref, N))); U = V.norm(U); const R = V.cross(U, N);
      v.sort((a, b) => Math.atan2(V.dot(a, U), V.dot(a, R)) - Math.atan2(V.dot(b, U), V.dot(b, R)));
      return { v, C, N, U, R };
    });
  }
  const g = (1 + Math.sqrt(5)) / 2, ico = [], pm = [-1, 1];
  for (const a of pm) for (const b of pm) ico.push([0, a, b * g], [a, b * g, 0], [b * g, 0, a]);
  const tri = []; for (let i = 0; i < 12; i++) for (let j = 0; j < i; j++) for (let k = 0; k < j; k++) { const D = (a, b) => Math.abs(Math.hypot(...V.add(ico[a], V.mul(ico[b], -1))) - 2) < .01; if (D(i, j) && D(j, k) && D(i, k)) tri.push(V.mul(V.add(V.add(ico[i], ico[j]), ico[k]), 1 / 3)); }
  const unit = p => p.map(V.norm), cube = []; for (const a of pm) for (const b of pm) for (const c of pm) cube.push([a, b, c]);
  const SHAPES = { 6: { f: solid(unit(cube), [[0, 0, 1], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, -1, 0], [0, 0, -1]], 4), k: 1, txt: .5 }, 12: { f: solid(unit(tri), ico, 5), k: .98, txt: .44 }, 20: { f: solid(unit(ico), tri, 3), k: 1.04, txt: .3 } };
  const SKIN = { 6: ['#ffffff', '#1d1b2e'], 12: ['#f7c52f', '#1d1b2e'], 20: ['#3a56a8', '#ffffff'], custom: ['#9be0d0', '#1d1b2e'] };

  // ----- 設定 -----
  let n = store.get('dice.n', 2), kind = store.get('dice.kind', 6), faces = store.get('dice.faces', ['1', '2', '3', '4', '5', '6']), dice = [], rolling = false, settled = false, clock = null;
  const items = () => kind === 'custom' ? faces : Array.from({ length: kind }, (_, i) => String(i + 1));
  const shapeOf = m => SHAPES[m <= 6 ? 6 : m <= 12 ? 12 : 20];
  const cv = $('#dice-canvas'), out = $('#dice-result'); let x, W, H;

  const TILT = .42, T = [0, Math.sin(TILT), Math.cos(TILT)], F = [0, Math.cos(TILT), -Math.sin(TILT)], X = [1, 0, 0];
  const FRAMES = 300; // 5 秒 × 60 格
  function build() { // 先抽出點數，再倒推整段滾動，讓骰子自然停在該面
    const it = items(), S = shapeOf(it.length), r = Math.min(Math.sqrt(W * H / Math.max(n, 1.6)) * .33, Math.min(W, H) * .3, 74);
    dice = Array.from({ length: n }, (_, i) => {
      const labels = kind === 'custom' ? shuffle(S.f.map((_, q) => q % it.length)) : S.f.map((_, q) => q), val = randInt(it.length), opts = labels.flatMap((l, q) => l === val ? [q] : []), ti = opts[randInt(opts.length)], top = S.f[ti];
      const yaw = (Math.random() - .5) * .5, Y = rot(T, yaw), M = mm(tr([mv(Y, X), mv(Y, F), T]), [top.R, top.U, top.N]);
      const ang = -Math.PI / 2 + (Math.random() - .5) * 1.5, sp = Math.hypot(W, H) * (1.05 + Math.random() * .35);
      return { S, labels, it, val, ti, r, x: W * (i + 1) / (n + 1), y: H - r, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, M, path: [], hits: [] };
    });
    const R = r * 1.04;
    for (let f = 0; f <= FRAMES; f++) {
      const e = Math.max(0, 1 - f / FRAMES) ** 1.7, dt = 1 / 60;
      for (const d of dice) { d.px = d.x; d.py = d.y; d.x += d.vx * e * dt; d.y += d.vy * e * dt; }
      for (let k = 0; k < 8; k++) {
        for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) { const p = dice[a], q = dice[b], dx = q.x - p.x, dy = q.y - p.y, D = Math.hypot(dx, dy) || 1, ov = R * 2 - D; if (ov > 0) { const ux = dx / D, uy = dy / D; p.x -= ux * ov / 2; p.y -= uy * ov / 2; q.x += ux * ov / 2; q.y += uy * ov / 2; const v = (p.vx - q.vx) * ux + (p.vy - q.vy) * uy; if (v > 0) { p.vx -= v * ux; p.vy -= v * uy; q.vx += v * ux; q.vy += v * uy; p.hits.push([f, e]); } } }
        for (const d of dice) { if (d.x < R + 5) { d.x = R + 5; if (d.vx < 0) { d.vx *= -1; d.hits.push([f, e]); } } if (d.x > W - R - 5) { d.x = W - R - 5; if (d.vx > 0) { d.vx *= -1; d.hits.push([f, e]); } } if (d.y < R + 5) { d.y = R + 5; if (d.vy < 0) { d.vy *= -1; d.hits.push([f, e]); } } if (d.y > H - R - 5) { d.y = H - R - 5; if (d.vy > 0) { d.vy *= -1; d.hits.push([f, e]); } } }
      }
      for (const d of dice) d.path.push([d.x, d.y, d.x - d.px, d.y - d.py]);
    }
    for (const d of dice) { // 由最後一格往回轉
      d.rots = Array(FRAMES + 1); let M = d.M;
      for (let f = FRAMES; f >= 0; f--) { d.rots[f] = M; const [, , dx, dy] = d.path[f], s = Math.hypot(dx, dy); if (s > .01) { const v = V.add(V.mul(X, dx / s), V.mul(F, -dy / s)); M = mm(rot(V.cross(T, v), -s / d.r * .8), M); } }
    }
  }
  const wrap = (t, per) => { const a = []; for (let i = 0; i < t.length; i += per) a.push(t.slice(i, i + per)); return a; };
  function drawDie(d, f) {
    const M = d.rots[f], [px, py] = d.path[f], hop = Math.abs(Math.cos(f * .11)) * Math.max(0, 1 - f / 130) ** 1.3, s = d.r * d.S.k * (1 + hop * .28), cx = px, cy = py - hop * d.r * .7, [base, ink] = SKIN[kind];
    x.fillStyle = `rgba(0,0,0,${.34 - hop * .16})`; x.beginPath(); x.ellipse(px + 3 + hop * 8, py + d.r * .34 + hop * 10, d.r * .92, d.r * .78, 0, 0, 7); x.fill();
    const [br, bg, bb] = [1, 3, 5].map(i => parseInt(base.slice(i, i + 2), 16));
    d.S.f.forEach((q, i) => {
      const N = mv(M, q.N); if (N[2] <= .02) return;
      const hit = settled && i === d.ti && d.S !== SHAPES[6]; // 停下後標亮朝上的那一面
      const l = clamp(.5 + .5 * V.dot(N, [-.25, .5, .83]), 0, 1) ** 1.3, col = `rgb(${br * l | 0},${bg * l | 0},${(bb * l + 14 * (1 - l)) | 0})`;
      x.beginPath(); q.v.forEach((p, j) => { const v = mv(M, p); x[j ? 'lineTo' : 'moveTo'](cx + v[0] * s, cy - v[1] * s); }); x.closePath(); x.lineJoin = 'round';
      x.fillStyle = hit ? (kind === 12 ? '#fff' : '#ffd84f') : col; x.fill(); x.strokeStyle = `rgba(${br * .55 | 0},${bg * .55 | 0},${bb * .6 | 0},.85)`; x.lineWidth = Math.max(1.5, s * .035); x.stroke();
      if (N[2] < .12) return;
      const C = mv(M, q.C), R = mv(M, q.R), U = mv(M, q.U); x.save(); x.transform(R[0] * s, -R[1] * s, -U[0] * s, U[1] * s, cx + C[0] * s, cy - C[1] * s); // 面上座標：x 向右、y 向下
      const text = d.it[d.labels[i]]; x.fillStyle = hit ? '#1d1b2e' : ink;
      if (kind === 6) { // 傳統點數，1 和 4 為紅點
        const v = d.labels[i] + 1, o = .3, P = { 1: [[0, 0]], 2: [[-o, -o], [o, o]], 3: [[-o, -o], [0, 0], [o, o]], 4: [[-o, -o], [o, -o], [-o, o], [o, o]], 5: [[-o, -o], [o, -o], [0, 0], [-o, o], [o, o]], 6: [[-o, -o], [o, -o], [-o, 0], [o, 0], [-o, o], [o, o]] }[v];
        if (v === 1 || v === 4) x.fillStyle = '#d93f2c'; for (const [a, b] of P) { x.beginPath(); x.arc(a, b, v === 1 ? .17 : .105, 0, 7); x.fill(); }
      } else {
        const lim = d.S.txt * 2, wide = /[^\x00-\xff]/.test(text), lines = wrap(text, text.length <= 2 ? 2 : wide ? (text.length <= 4 ? 2 : 3) : 4), w = Math.max(...lines.map(l => [...l].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 1 : .6), 0)));
        const fs = Math.min(lim * .78, lim / w * 1.02, lim / lines.length * .9); x.scale(.01, .01); x.font = `700 ${fs * 100}px Huninn,"Noto Sans TC","Noto Sans CJK TC",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
        lines.forEach((l, j) => x.fillText(l, 0, (j - (lines.length - 1) / 2) * fs * 104 + fs * 4)); if (/^[69]$/.test(text)) x.fillRect(-fs * 25, fs * 48, fs * 50, fs * 8);
      }
      x.restore();
    });
  }
  function draw(f) { x.clearRect(0, 0, W, H); [...dice].sort((a, b) => a.path[f][1] - b.path[f][1]).forEach(d => drawDie(d, f)); }
  function rest() { if (rolling) return; [x, W, H] = fitCanvas(cv); if (!W || !H) return; settled = false; build(); draw(FRAMES); out.innerHTML = ''; }
  new ResizeObserver(() => { if (current === 'dice' && !rolling && !out.textContent) rest(); }).observe(cv);

  function lock(b) { rolling = b; $('#dice-go').disabled = b; $$('#page-dice .controls button').forEach(q => q.disabled = b); }
  $('#dice-go').onclick = () => {
    if (rolling) return; out.innerHTML = ''; settled = false; [x, W, H] = fitCanvas(cv); build(); lock(true); const me = clock = new Clock(), hits = dice.flatMap(d => d.hits).sort((a, b) => a[0] - b[0]); let h = 0;
    const step = () => {
      if (me.dead) return lock(false);
      const f = Math.min(FRAMES, Math.floor(me.now() * 60)); draw(f); let loud = 0; while (h < hits.length && hits[h][0] <= f) loud = Math.max(loud, hits[h++][1]); if (loud > .02) { Sound.noise(.05, .12 + loud * .5, 1400 + Math.random() * 900); }
      if (f < FRAMES) return requestAnimationFrame(step);
      settled = true; draw(FRAMES); lock(false); const res = dice.map(d => d.it[d.val]), num = res.every(v => /^-?\d+(\.\d+)?$/.test(v));
      out.innerHTML = (num && res.length > 1 ? `<div>總和 ${+res.reduce((a, b) => a + +b, 0).toFixed(2)}</div>` : '') + res.map(v => `<span>${esc(v)}</span>`).join(''); Sound.win();
    };
    step();
  };

  // ----- 自訂骰子編輯 -----
  function edit() {
    let a = [...faces];
    const f = openSheet(`<h3>自訂骰子</h3><div class="row-head"><span>幾面（2–20）</span><div class="stepper small"><button type="button" id="face-minus" aria-label="減少面數">−</button><output></output><button type="button" id="face-plus" aria-label="增加面數">+</button></div></div><div class="faces"></div><button class="go" style="flex:none">完成</button>`, () => { read(); faces = a.map((v, i) => v.trim() || String(i + 1)); store.set('dice.faces', faces); rest(); });
    const read = () => $$('.faces input', f).forEach((i, k) => a[k] = i.value);
    const show = () => { $('output', f).textContent = a.length + ' 面'; $('.faces', f).innerHTML = a.map((v, i) => `<label>${i + 1}<input id="face-${i}" maxlength="9" autocomplete="off" value="${esc(v)}"></label>`).join(''); $('#face-minus').disabled = a.length <= 2; $('#face-plus').disabled = a.length >= 20; };
    $('#face-minus').onclick = () => { read(); a.pop(); show(); }; $('#face-plus').onclick = () => { read(); a.push(String(a.length + 1)); show(); $('.faces', f).scrollTop = 1e5; }; show();
  }
  $('#dice-edit').onclick = edit;
  Pages.dice = {
    enter() {
      lock(false);
      segment($('#dice-n'), [1, 2, 3, 4, 5, 6].map(v => [v, v]), n, v => { n = v; store.set('dice.n', v); rest(); });
      segment($('#dice-f'), [[6, '6 面'], [12, '12 面'], [20, '20 面'], ['custom', '自訂']], kind, v => { kind = v; store.set('dice.kind', v); $('#dice-edit').hidden = v !== 'custom'; rest(); if (v === 'custom') edit(); });
      $('#dice-edit').hidden = kind !== 'custom'; rest();
    },
    leave() { clock?.kill(); },
  };
}
