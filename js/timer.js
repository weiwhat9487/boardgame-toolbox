{ // ---------- 倒數計時 ----------
  // 用實際時間計算，切到其他功能頁也會繼續倒數並語音提醒
  const cfg = store.get('timer', { m: 3, s: 0, a60: true, a30: true });
  const T = window.Timer = { state: 'idle', total: 0, left: 0, end: 0 }; // idle / run / pause / done
  const cv = $('#timer-canvas'), num = $('#timer-num'); let tickId = 0, raf = 0, prev = 0, alarm = 0;
  const setTotal = () => (cfg.m * 60 + cfg.s) * 1000;
  const fmt = ms => { const s = Math.ceil(ms / 1000 - .001); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };

  function paint() {
    const st = T.state, busy = st !== 'idle';
    $$('#timer-m button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === cfg.m));
    $$('#timer-s button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === cfg.s));
    $('#timer-set').hidden = busy; $('#timer-reset').hidden = !busy;
    for (const k of [60, 30]) { // 設定的時間比提醒點短時，該提醒用不到
      const b = $('#timer-a' + k), no = (busy ? T.total : setTotal()) <= k * 1000;
      b.setAttribute('aria-checked', cfg['a' + k] && !no); b.disabled = no;
    }
    $('#timer-go').textContent = { idle: '開始', run: '暫停', pause: '繼續', done: '再計時一次' }[st];
    $('#timer-go').disabled = !busy && !setTotal();
    show(); store.set('timer', cfg);
  }
  function show() {
    const left = T.state === 'idle' ? setTotal() : T.left; num.textContent = T.state === 'done' ? '時間到' : fmt(left);
    num.classList.toggle('late', T.state === 'run' && left <= 10000); $('#page-timer').classList.toggle('done', T.state === 'done');
    const box = $('.box[href="#timer"] b'); if (box) box.textContent = T.state === 'run' || T.state === 'pause' ? '倒數 ' + fmt(left) : T.state === 'done' ? '時間到' : '倒數計時';
  }

  function tick() {
    const left = Math.max(0, T.end - Date.now()), hit = ms => prev > ms && left <= ms;
    if (Sound.ctx?.state !== 'running' && !Sound.hold) Sound.ctx?.resume().catch(() => {});
    if (document.visibilityState === 'visible' && (!Awake.lock || Awake.lock.released)) Awake.on();
    for (const k of [60, 30]) if (cfg['a' + k] && hit(k * 1000) && left > k * 1000 - 3000) { Sound.tone(784, .16, { type: 'triangle', vol: .3 }); Sound.tone(1047, .3, { type: 'triangle', vol: .3, at: .16 }); later(() => Sound.voice('left' + k, 1.3), 450); navigator.vibrate?.(200); }
    for (let s = 5; s > 0; s--) if (hit(s * 1000)) Sound.tone(880, .09, { type: 'triangle', vol: .28 });
    T.left = prev = left;
    if (!left) finish(); else show();
  }
  const later = (f, ms) => { clearTimeout(alarm); alarm = setTimeout(f, ms); };
  function finish() {
    clearInterval(tickId); T.state = 'done'; T.left = 0; Awake.off(); paint();
    for (let i = 0; i < 3; i++) [988, 1319].forEach((f, j) => Sound.tone(f, .2, { type: 'triangle', vol: .35, at: i * .42 + j * .14 }));
    navigator.vibrate?.([300, 120, 300, 120, 500]); later(() => Sound.voice('timeup', 1.35), 1350);
  }
  function run(ms) { T.end = Date.now() + ms; prev = T.left = ms; T.state = 'run'; clearInterval(tickId); tickId = setInterval(tick, 100); Awake.on(); paint(); anim(); }
  function reset() { clearInterval(tickId); clearTimeout(alarm); T.state = 'idle'; Awake.off(); paint(); anim(); }

  $('#timer-go').onclick = () => {
    if (T.state === 'run') { tick(); if (T.state !== 'run') return; clearInterval(tickId); T.state = 'pause'; Awake.off(); paint(); }
    else if (T.state === 'pause') run(T.left);
    else { clearTimeout(alarm); if (T.state === 'idle') T.total = setTotal(); run(T.total); }
  };
  $('#timer-reset').onclick = () => { Sound.tick(); reset(); };
  $('#timer-m').onclick = e => { const b = e.target.closest('button'); if (!b) return; const v = +b.dataset.v; cfg.m = cfg.m === v ? 0 : v; Sound.tick(); paint(); }; // 再點一次取消分鐘，可只用秒數
  $('#timer-s').onclick = e => { const b = e.target.closest('button'); if (!b) return; cfg.s = +b.dataset.v; Sound.tick(); paint(); };
  for (const k of [60, 30]) $('#timer-a' + k).onclick = () => { cfg['a' + k] = !cfg['a' + k]; Sound.tick(); paint(); };
  $('#timer-m').innerHTML = Array.from({ length: 12 }, (_, i) => `<button type="button" data-v="${i + 1}">${i + 1}</button>`).join('');
  $('#timer-s').innerHTML = [0, 10, 20, 30, 40, 50].map(v => `<button type="button" data-v="${v}">${v}</button>`).join('');

  // ----- 沙漏 -----
  window.drawHourglass = (c, f, flow, time = 0) => { // 以中心為原點，約 150×210；f 為剩餘比例
    const O = '#1d1b2e', glass = new Path2D('M-54 -84C-54 -38 -9 -22 -9 0C-9 22 -54 38 -54 84L54 84C54 38 9 22 9 0C9 -22 54 -38 54 -84Z');
    c.lineJoin = c.lineCap = 'round'; c.fillStyle = '#ffffffd9'; c.fill(glass);
    c.save(); c.clip(glass); c.fillStyle = '#f7c52f';
    if (f > 0) { const y = -74 * f ** .62, d = flow ? 7 * Math.min(1, f * 5) : 0; c.beginPath(); c.moveTo(-60, y); c.quadraticCurveTo(0, y + d * 2, 60, y); c.lineTo(60, 0); c.lineTo(-60, 0); c.fill(); }
    const g = 1 - f; if (g > 0) { const h = 66 * g ** .8, m = Math.min(16, 40 * g); c.beginPath(); c.moveTo(-60, 86); c.lineTo(-60, 84 - h + m); c.quadraticCurveTo(-14, 84 - h, 0, 84 - h - 2); c.quadraticCurveTo(14, 84 - h, 60, 84 - h + m); c.lineTo(60, 86); c.fill(); }
    if (flow) { c.strokeStyle = '#f7c52f'; c.lineWidth = 4; c.setLineDash([9, 5]); c.lineDashOffset = -time * 90; c.beginPath(); c.moveTo(0, -4); c.lineTo(0, 82); c.stroke(); c.setLineDash([]); }
    c.restore(); c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.beginPath(); c.moveTo(-41, -70); c.quadraticCurveTo(-39, -52, -27, -38); c.stroke();
    c.strokeStyle = O; c.lineWidth = 6; c.stroke(glass); c.fillStyle = '#e8743b'; c.lineWidth = 5;
    for (const y of [-101, 83]) { c.beginPath(); c.roundRect(-70, y, 140, 18, 7); c.fill(); c.stroke(); }
  };
  function anim() {
    cancelAnimationFrame(raf); if (current !== 'timer' || !cv.clientHeight) return;
    const [c, w, h] = fitCanvas(cv), k = Math.min(h / 214, w / 160), step = t => {
      if (current !== 'timer') return; c.clearRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2); if (T.state === 'done' && !matchMedia('(prefers-reduced-motion:reduce)').matches) c.rotate(Math.sin(t / 60) * .04); c.scale(k, k);
      drawHourglass(c, T.state === 'idle' ? 1 : T.state === 'run' ? clamp((T.end - Date.now()) / T.total, 0, 1) : T.left / T.total, T.state === 'run', t / 1000); c.restore();
      if (T.state === 'run' || T.state === 'done') raf = requestAnimationFrame(step);
    }; step(0);
  }
  new ResizeObserver(anim).observe(cv);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && T.state === 'run') tick(); });
  Pages.timer = { enter() { paint(); anim(); }, leave() { cancelAnimationFrame(raf); if (T.state === 'done') reset(); } };
}
