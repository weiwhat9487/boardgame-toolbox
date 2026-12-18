{ // ---------- 動物賽跑 ----------
  let racers = store.get('racers', []).filter(r => ANIMALS.some(a => a.id === r.id)), map = store.get('map', 'snow');
  const info = id => ANIMALS.find(a => a.id === id);
  const freeName = () => [...'ABCDEFGHIJ'].find(l => !racers.some(r => r.name === l)) || '?';
  const save = () => { store.set('racers', racers); store.set('map', map); };

  // ----- 選擇畫面 -----
  const grid = $('#animal-grid'), maps = $('#map-grid');
  grid.innerHTML = ANIMALS.map(a => `<button class="pick" data-id="${a.id}"><canvas></canvas>${a.name}<i></i></button>`).join('');
  maps.innerHTML = MAPS.map(m => `<button class="map" data-id="${m.id}"><canvas></canvas><span>${m.name}</span></button>`).join('');
  function paint() {
    $$('.pick', grid).forEach(b => { const r = racers.find(r => r.id === b.dataset.id); b.setAttribute('aria-pressed', !!r); $('i', b).textContent = r ? r.name : ''; });
    $$('.map', maps).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === map));
    $('#race-n').textContent = racers.length + ' 隻'; $('#race-minus').disabled = !racers.length; $('#race-plus').disabled = racers.length >= ANIMALS.length;
    $('#race-go').disabled = racers.length < 2; $('#race-go').textContent = racers.length < 2 ? '至少選 2 隻動物' : '開始'; save();
  }
  function draw() { $$('.pick', grid).forEach(b => portrait($('canvas', b), b.dataset.id)); $$('.map', maps).forEach(b => { const [x, w, h] = fitCanvas($('canvas', b)); const im = Custom['map:' + b.dataset.id]; if (im) { const k = Math.max(w / im.width, h / im.height); x.drawImage(im, (w - im.width * k) / 2, (h - im.height * k) * .7, im.width * k, im.height * k); } else drawScene(x, b.dataset.id, b.dataset.id === 'town' ? 60 : 40, w, h, 1); }); }
  function nameSheet(r, isNew) {
    const f = openSheet(`<canvas></canvas><h3>${info(r.id).name}的名字</h3><input id="animal-name" maxlength="8" autocomplete="off" aria-label="名字" value="${esc(r.name)}"><div class="pair"><button type="button" class="alt" id="animal-drop">${isNew ? '取消' : '不參賽'}</button><button class="go">確定</button></div>`,
      f => { r.name = $('input', f).value.trim() || r.name; paint(); });
    portrait($('canvas', f), r.id); const i = $('input', f); i.focus(); i.select();
    $('#animal-drop').onclick = () => { racers = racers.filter(q => q !== r); $('#sheet').hidden = true; paint(); };
  }
  grid.onclick = e => { const b = e.target.closest('.pick'); if (!b) return; Sound.tick(); let r = racers.find(r => r.id === b.dataset.id); const n = !r; if (n) racers.push(r = { id: b.dataset.id, name: freeName() }); paint(); nameSheet(r, n); };
  maps.onclick = e => { const b = e.target.closest('.map'); if (b) { map = b.dataset.id; Sound.tick(); paint(); } };
  $('#race-plus').onclick = () => { const a = ANIMALS.find(a => !racers.some(r => r.id === a.id)); if (a) racers.push({ id: a.id, name: freeName() }); Sound.tick(); paint(); };
  $('#race-minus').onclick = () => { racers.pop(); Sound.tick(); paint(); };

  // ----- 賽程：先算好每隻動物整場的位置曲線 -----
  const DT = 1 / 30, FIRST = 13, LAST = 15, LEN = 8.5; // LEN：賽道長度（幾個螢幕寬）
  function plan(n) {
    // 抵達時間：第 1 名剛好 13 秒，其餘在接下來 2 秒內
    const T = [FIRST]; if (n > 1) { const g = Array.from({ length: n - 1 }, () => .35 + Math.random()), sum = g.reduce((a, b) => a + b), end = n === 2 ? .3 + Math.random() * 1.2 : 1.3 + Math.random() * .6; let a = 0; g.forEach(v => { a += v; T.push(FIRST + a / sum * end); }); }
    const order = shuffle(T.map((_, i) => i)), finish = []; order.forEach((who, rank) => finish[who] = T[rank]);
    let best = null;
    for (let tries = 0; tries < 60; tries++) {
      const amp = .75 - tries * .008;
      const tabs = finish.map(Ti => {
        const K = Array.from({ length: 22 }, () => Math.exp((Math.random() * 2 - 1) * amp)), spd = t => { const q = t / .85, i = q | 0, u = q - i, s = u * u * (3 - 2 * u); return (K[i] * (1 - s) + K[i + 1] * s) * Math.min(1, .15 + t * 1.6); };
        const mid = 9, N1 = mid / DT, N2 = Math.round((Ti - mid) / DT), p9 = .64 + (Math.random() * 2 - 1) * .03, a = [0];
        let s1 = 0, s2 = 0; for (let i = 0; i < N1; i++) s1 += spd(i * DT); for (let i = 0; i < N2; i++) s2 += spd(mid + i * DT) ** .6;
        for (let i = 0; i < N1; i++) a.push(a[i] + spd(i * DT) / s1 * p9);
        for (let i = 0; i < N2; i++) a.push(a[N1 + i] + spd(mid + i * DT) ** .6 / s2 * (1 - p9));
        return a;
      });
      let spread = 0, swaps = 0, lead = -1;
      for (let i = 10; i < FIRST / DT; i += 3) { const v = tabs.map(a => a[i]), mx = Math.max(...v), l = v.indexOf(mx); if (i < 10.5 / DT) spread = Math.max(spread, mx - Math.min(...v)); if (l !== lead) { swaps++; lead = l; } }
      const score = -Math.max(0, spread * LEN - .66) * 12 + Math.min(swaps, 7); if (!best || score > best.score) best = { score, tabs, swaps };
      if (spread * LEN < .66 && swaps >= (n === 2 ? 3 : 5)) break;
    }
    return { finish, tabs: best.tabs, swaps: best.swaps };
  }
  const posAt = (r, t) => { // 0→1 為賽道；過終點後減速滑行
    if (t <= 0) return 0; const q = t * (r.tab.length - 1) / r.T, i = q | 0;
    if (t >= r.T) { const v = .075, d = t - r.T; return 1 + v * .34 * (1 - Math.exp(-d / .34)); }
    return r.tab[i] + (r.tab[i + 1] - r.tab[i]) * (q - i);
  };

  // ----- 賽跑畫面 -----
  const run = $('#race-run'), cv = $('#race-canvas'), count = $('#race-count'); let clock = null, raf = 0;
  async function start() {
    stop(); const me = clock = new Clock(); run.hidden = false; $('#race-result').hidden = true; $('#race-quit').hidden = false; Awake.on();
    const P = plan(racers.length), R = racers.map((r, i) => ({ ...r, T: P.finish[i], tab: P.tabs[i], ph: i * 1.3 }));
    [...R].sort((a, b) => a.T - b.T).forEach((r, i) => r.rank = i + 1);
    window.__race = { R, swaps: P.swaps };
    let x, W, H, go = null, prev = 0, ended = 0; const fit = () => { [x, W, H] = fitCanvas(cv); }; fit(); me.fit = fit; addEventListener('resize', fit);
    const n = R.length, safe = parseFloat(getComputedStyle($('#page-race')).paddingTop) || 0;
    const frame = () => {
      if (me.dead) return removeEventListener('resize', fit);
      const now = me.now(), t = go === null ? 0 : now - go, dt = now - prev; prev = now;
      const L = W * LEN, laneH = Math.min(112, H * .62 / n), top = H - laneH * n - 14, k = Math.min(1.05, laneH * 1.12 / 100) * (W < 360 ? .9 : 1);
      R.forEach(r => { r.x = posAt(r, t) * L; r.v = t > 0 ? (posAt(r, t + .03) * L - r.x) / .03 : 0; r.ph += dt * (3 + r.v / W * 17) * (r.v > 4 ? 1 : 0); });
      const lead = Math.max(...R.map(r => r.x)), cam = clamp(lead - W * .72, -W * .3, L - W * .58);
      drawScene(x, map, cam + 900, W, top, now);
      const [g1, g2] = TRACK[map];
      for (let i = 0; i < n; i++) { x.fillStyle = i & 1 ? g2 + 'aa' : g1; x.fillRect(0, top + i * laneH, W, laneH + 1); if (i & 1) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = g1; x.fillRect(0, top + i * laneH, W, laneH + 1); x.globalCompositeOperation = 'source-over'; } }
      x.fillStyle = g2; x.fillRect(0, H - 14, W, 14); x.fillStyle = '#ffffffb0';
      for (let i = 0; i <= n; i++) { const o = ((cam % 44) + 44) % 44; for (let q = -o; q < W; q += 44) x.fillRect(q, top + i * laneH - 1.5, 26, 3); }
      x.fillStyle = '#00000018'; for (let i = 0; i < n; i++) for (let j = Math.floor(cam / 90) - 1; j < (cam + W) / 90 + 1; j++) { x.beginPath(); x.ellipse(j * 90 + rnd(j, i) * 70 - cam, top + (i + .25 + rnd(j, i + 9) * .5) * laneH, 5, 2.2, 0, 0, 7); x.fill(); }
      // 起跑線、終點線
      x.fillStyle = '#fff'; x.fillRect(-cam + 4, top, 7, laneH * n);
      const fx = L - cam, sq = 9; if (fx < W + 60) { for (let a = 0; a < 3; a++) for (let b = 0; b * sq < laneH * n; b++) { x.fillStyle = (a + b) & 1 ? '#1d1b2e' : '#fff'; x.fillRect(fx + a * sq, top + b * sq, sq, Math.min(sq, laneH * n - b * sq)); }
        x.fillStyle = '#1d1b2e'; x.fillRect(fx + 10, top - 84, 6, 86); x.fillStyle = '#d93f2c'; x.fillRect(fx + 16, top - 84, 78, 34); x.fillStyle = '#fff'; x.font = '700 22px Huninn,"Noto Sans TC","Noto Sans CJK TC",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('終點', fx + 55, top - 66); }
      // 動物
      R.forEach((r, i) => {
        const X = r.x - cam - 50 * k, Y = top + (i + 1) * laneH - laneH * .1; if (X < -140 || X > W + 140) return;
        x.fillStyle = '#0000002e'; x.beginPath(); x.ellipse(X, Y, 44 * k, 6 * k, 0, 0, 7); x.fill();
        x.save(); x.translate(X, Y); x.scale(k, k); drawAnimal(x, r.id, go !== null && r.v > 4 ? r.ph : null); x.restore();
        const fs = clamp(laneH * .27, 13, 18); x.font = `700 ${fs}px Huninn,"Noto Sans TC","Noto Sans CJK TC",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
        const tw = x.measureText(r.name).width + 12, tx = Math.max(tw / 2 + 3, X - 34 * k - tw / 2); x.fillStyle = '#1d1b2ee0'; x.beginPath(); x.roundRect(tx - tw / 2, Y - fs * 1.05, tw, fs * 1.25, 6); x.fill(); x.fillStyle = '#fff'; x.fillText(r.name, tx, Y - fs * .4);
        if (t >= r.T) { const bs = clamp(laneH * .34, 16, 26), bx = Math.min(W - bs * 1.9, X + 66 * k + bs * 1.7), by = Y - laneH * .42; x.font = `700 ${bs}px Huninn,"Noto Sans TC","Noto Sans CJK TC",sans-serif`; x.fillStyle = r.rank === 1 ? '#f7c52f' : '#fff'; x.strokeStyle = '#1d1b2e'; x.lineWidth = 3; x.beginPath(); x.roundRect(bx - bs * 1.75, by - bs * .72, bs * 3.5, bs * 1.44, 8); x.fill(); x.stroke(); x.fillStyle = '#1d1b2e'; x.fillText(`第${r.rank}名`, bx, by + 1); if (!r.rang) { r.rang = 1; r.rank === 1 ? Sound.win() : Sound.tone(700, .12, { vol: .12 }); } }
      });
      drawWeather(x, map, W, H, cam, now);
      // 上方進度條：看得到落後的動物在哪裡
      const bx = 16, bw = W - 32 - 84, byy = safe + 34; x.fillStyle = '#1d1b2ecc'; x.beginPath(); x.roundRect(bx - 4, byy, bw + 8, 8, 4); x.fill(); x.fillStyle = '#fff'; x.fillRect(bx + bw - 3, byy - 5, 4, 18);
      [...R].sort((a, b) => a.x - b.x).forEach(r => { x.save(); x.translate(bx + clamp(r.x / L, 0, 1) * bw, byy + 4); x.scale(.27, .27); drawAnimal(x, r.id, null); x.restore(); });
      if (go !== null && t > Math.max(...R.map(r => r.T)) + 1.3 && !ended) { ended = 1; results(R); }
      raf = requestAnimationFrame(frame);
    };
    frame();
    const show = (t, w) => { count.className = w ? 'word' : ''; count.innerHTML = `<span>${t}</span>`; };
    try {
      await me.wait(.5); Sound.music.probe();
      show('Ready', 1); Sound.voice('ready'); await me.wait(1.2);
      for (const i of [3, 2, 1]) { show(i); Sound.voice('en' + i); Sound.tone(440, .12, { vol: .07 }); await me.wait(1); }
      show('GO!', 1); Sound.voice('go'); Sound.tone(880, .4, { vol: .07 }); go = me.now(); Sound.music.start();
      await me.wait(.9); count.innerHTML = '';
    } catch {}
  }
  function results(R) {
    Sound.music.stop(.35); $('#race-quit').hidden = true; const box = $('#race-result'), s = [...R].sort((a, b) => a.rank - b.rank);
    $('ol', box).innerHTML = s.map(r => `<li><b>第${r.rank}名</b><canvas></canvas><b>${esc(r.name)}</b><small>${info(r.id).name}</small></li>`).join(''); box.hidden = false;
    $$('canvas', box).forEach((c, i) => portrait(c, s[i].id));
  }
  function stop() { clock?.kill(); cancelAnimationFrame(raf); count.innerHTML = ''; Sound.music.stop(); Sound.stop(); Awake.off(); }
  const close = () => { stop(); run.hidden = true; };
  $('#race-go').onclick = start; $('#race-again').onclick = start; $('#race-back').onclick = close; $('#race-quit').onclick = close;
  Pages.race = { enter() { paint(); draw(); Sound.music.probe(); ANIMALS.forEach(a => loadCustom('animal:' + a.id, `assets/animals/${a.id}.png`, true, draw)); MAPS.forEach(m => loadCustom('map:' + m.id, `assets/maps/${m.id}.jpg`, false, draw)); }, leave: close };
  addEventListener('resize', () => { if (current === 'race' && run.hidden) draw(); });
}
