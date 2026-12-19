// 共用工具：亂數、頁面切換、計時器、聲音
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// 公平亂數（用瀏覽器的密碼學亂數，且排除餘數偏差）
function randInt(n) {
  const a = new Uint32Array(1), lim = Math.floor(2 ** 32 / n) * n;
  do crypto.getRandomValues(a); while (a[0] >= lim);
  return a[0] % n;
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = randInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 記住上次設定（只存在這支手機的瀏覽器）
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('bgt.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('bgt.' + k, JSON.stringify(v)); } catch {} },
};

// ---------- 頁面切換 ----------
const Pages = {}; // 各頁註冊 { enter(), leave() }
let current = null;
function route() {
  let id = location.hash.slice(1);
  if (!$('#page-' + id)) id = 'home';
  if (current && Pages[current]?.leave) Pages[current].leave();
  $$('.page').forEach(p => p.hidden = p.id !== 'page-' + id);
  $('#sheet').hidden = true;
  current = id;
  document.querySelector('meta[name=theme-color]').content = getComputedStyle($('#page-' + id)).backgroundColor;
  Pages[id]?.enter?.();
}

// 分段按鈕
function segment(el, opts, value, onPick) {
  el.innerHTML = opts.map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join('');
  const paint = v => $$('button', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(v)));
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const o = opts.find(o => String(o[0]) === b.dataset.v); paint(o[0]); Sound.tick(); onPick(o[0]); };
  paint(value);
}

// 彈出視窗
function openSheet(html, onSubmit) {
  const s = $('#sheet'), f = $('form', s);
  f.innerHTML = html; s.hidden = false;
  f.onsubmit = e => { e.preventDefault(); if (onSubmit(f) !== false) s.hidden = true; };
  s.onclick = e => { if (e.target === s) f.requestSubmit(); };
  return f;
}

// 讓畫布清晰符合螢幕
function fitCanvas(c, w = c.clientWidth, h = c.clientHeight) {
  const d = Math.min(devicePixelRatio || 1, 2.5);
  c.width = Math.round(w * d); c.height = Math.round(h * d);
  const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.imageSmoothingQuality = 'high';
  return [x, w, h, d];
}

// 讓螢幕在旁白、賽跑時不要睡著
const Awake = { lock: null, async on() { try { this.lock = await navigator.wakeLock.request('screen'); } catch {} }, off() { try { this.lock?.release(); } catch {} this.lock = null; } };

// ---------- 可暫停、可取消的計時器 ----------
class Clock {
  constructor() { this.t = 0; this.paused = false; this.dead = false; this.last = performance.now(); }
  now() { const n = performance.now(); if (!this.paused) this.t += n - this.last; this.last = n; return this.t / 1000; }
  pause(p) { this.now(); this.paused = p; }
  kill() { this.dead = true; }
  wait(sec) {
    const end = this.now() + sec;
    return new Promise((ok, no) => {
      const f = () => this.dead ? no('cancel') : this.now() >= end ? ok() : setTimeout(f, Math.min(40, Math.max(4, (end - this.t / 1000) * 1000)));
      f();
    });
  }
}

// ---------- 聲音 ----------
const Sound = {
  ctx: null, out: null, buf: {}, muted: store.get('mute', false), live: new Set(),
  // 手機規定：要在使用者點擊時才能啟動聲音
  unlock() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // iPhone 靜音鍵開著也能播
      this.ctx = new C(); this.out = this.ctx.createGain(); this.out.gain.value = this.muted ? 0 : 1; this.out.connect(this.ctx.destination);
      for (const [k, b] of Object.entries(window.VOICE_DATA || {})) {
        const bin = Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer;
        this.ctx.decodeAudioData(bin, d => this.buf[k] = d, () => {});
      }
    }
    if (this.ctx.state !== 'running' && !this.hold) this.ctx.resume().catch(() => {});
  },
  setMute(m) { this.muted = m; store.set('mute', m); if (this.out) this.out.gain.value = m ? 0 : 1; paintMute(); },
  pause(p) { this.hold = p; if (this.ctx) p ? this.ctx.suspend() : this.ctx.resume(); },
  // 額外人聲：選到時才下載，全部解碼完才算好
  packs: {},
  loadPack(id) {
    return this.packs[id] ??= (async () => {
      if (!window.VOICE_PACKS?.[id]) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = `js/voice-${id}.js`; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('voice')); }; document.head.append(s); });
      if (!this.ctx) { delete this.packs[id]; return; } // 還沒點過螢幕，先下載就好
      await Promise.all(Object.entries(window.VOICE_PACKS[id]).map(([k, b]) => new Promise((ok, no) => this.ctx.decodeAudioData(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer, d => { this.buf[id + ':' + k] = d; ok(); }, no))));
    })().catch(e => { delete this.packs[id]; throw e; });
  },
  // 播放內建語音，回傳長度（秒）
  voice(k, vol = 1.15) {
    const b = this.buf[k]; if (!b) return 0;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = b; g.gain.value = vol; s.connect(g).connect(this.out); s.start();
    this.live.add(s); s.onended = () => this.live.delete(s);
    return b.duration;
  },
  stop() { this.live.forEach(s => { try { s.stop(); } catch {} }); this.live.clear(); this.pause(false); },
  tone(f, dur = .12, { type = 'square', vol = .12, at = 0, to, dest } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(dest || this.out); o.start(t); o.stop(t + dur + .02);
  },
  noise(dur = .06, vol = .25, freq = 1800, at = 0, dest) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + at;
    if (!this.nb) { this.nb = c.createBuffer(1, c.sampleRate * .5, c.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.nb; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f).connect(g).connect(dest || this.out); s.start(t, Math.random() * .2); s.stop(t + dur);
  },
  tick() { this.tone(900, .035, { type: 'triangle', vol: .12 }); },
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i === 3 ? .5 : .14, { at: i * .1, vol: .13 })); },

  // 賽跑音樂：放了 assets/audio/race.mp3 就用你的，沒有就用內建的快節奏小曲
  music: {
    on: false, file: undefined,
    async probe() { if (!Sound.ctx || this.file !== undefined || location.protocol === 'file:') return; this.file = null; try { const r = await fetch('assets/audio/race.mp3'); if (r.ok && /audio|octet/.test(r.headers.get('content-type') || '')) this.file = await Sound.ctx.decodeAudioData(await r.arrayBuffer()); } catch {} },
    start() {
      const S = Sound, c = S.ctx; if (!c) return; this.stop();
      const g = this.g = c.createGain(); g.gain.value = .55; g.connect(S.out); this.on = true;
      if (this.file) { const s = c.createBufferSource(); s.buffer = this.file; s.loop = true; s.connect(g); s.start(); this.src = s; return; }
      const N = n => 440 * 2 ** ((n - 69) / 12), B = 60 / 168 / 2; // 168 BPM 八分音符
      const lead = [76,0,76,79,81,79,76,72, 74,0,74,77,79,77,74,71, 72,74,76,79,84,0,83,81, 79,81,79,77,76,74,71,74,
                    76,0,76,79,81,79,84,83, 81,0,81,84,86,84,81,77, 79,0,76,79,84,79,76,72, 74,76,77,79,83,79,86,0];
      const bass = [48,48,43,43, 45,45,40,40, 41,41,48,48, 43,43,43,47], chord = [[60,64,67],[59,62,67],[60,64,69],[59,62,67]];
      let i = 0, next = c.currentTime + .03;
      const sched = () => {
        if (!this.on) return;
        while (next < c.currentTime + .25) {
          const at = next - c.currentTime, k = i % 64, n = lead[k];
          if (n) S.tone(N(n), B * .9, { vol: .11, at, dest: g });
          if (k % 2 === 0) S.tone(N(bass[(k >> 2) % 16] - (k % 4 ? -12 : 0)), B * 1.5, { type: 'triangle', vol: .32, at, dest: g });
          else chord[(k >> 3) % 4].forEach(m => S.tone(N(m), B * .45, { vol: .03, at, dest: g }));
          if (k % 4 === 0) S.tone(150, .12, { type: 'sine', to: 45, vol: .5, at, dest: g });
          S.noise(k % 4 === 2 ? .11 : .03, k % 4 === 2 ? .4 : .13, k % 4 === 2 ? 1900 : 7000, at, g);
          next += B; i++;
        }
        this.id = setTimeout(sched, 80);
      };
      sched();
    },
    stop(fade = .05) { this.on = false; clearTimeout(this.id); const g = this.g, s = this.src; if (g) { g.gain.setTargetAtTime(0, Sound.ctx.currentTime, fade); setTimeout(() => { try { s?.stop(); } catch {} g.disconnect(); }, fade * 6000 + 100); } this.g = this.src = null; },
  },
};
function paintMute() {
  const on = !Sound.muted;
  $$('.mute').forEach(b => { b.setAttribute('aria-pressed', !on); b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h4l5 4v-13l-5 4z" fill="currentColor"/>${on ? '<path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>' : '<path d="m17 9.500 5 5m0-5-5 5"/>'}</svg>`; });
}
document.addEventListener('pointerdown', () => Sound.unlock(), true);
document.addEventListener('click', e => { Sound.unlock(); if (e.target.closest('.mute')) Sound.setMute(!Sound.muted); }, true);
paintMute();
