// 座位轉盤：「座位抽選」和「阿瓦隆抽起始玩家」共用
class SeatWheel {
  constructor(el) { this.el = el; this.n = 4; this.angle = 0; this.busy = false; this.seats = []; new ResizeObserver(() => this.layout()).observe(el); }
  set(n) {
    this.n = n; this.el.innerHTML = '<div class="needle"><svg></svg></div>'; this.seats = [];
    for (let i = 0; i < n; i++) { const d = document.createElement('div'); d.className = 'seat'; d.textContent = i + 1; this.el.prepend(d); this.seats.push({ d }); }
    this.layout();
  }
  // 沿橢圓等距排列，並算出「不會互相重疊」的最大方框
  layout() {
    const W = this.el.clientWidth, H = this.el.clientHeight, n = this.n; if (!W || !H || !this.seats.length) return;
    const cap = Math.min(W, H) * .25; let s = cap, pts = [];
    for (let k = 0; k < 14; k++) {
      const a = W / 2 - s / 2 - 3, b = Math.min(H / 2 - s / 2 - 8, a * 1.55), M = 720, cum = [0], P = t => [a * Math.sin(t), -b * Math.cos(t)];
      for (let i = 1; i <= M; i++) { const p = P((i - 1) / M * Math.PI * 2), q = P(i / M * Math.PI * 2); cum.push(cum[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
      pts = []; for (let i = 0, j = 0; i < n; i++) { const L = cum[M] * i / n; while (cum[j + 1] < L) j++; pts.push(P(j / M * Math.PI * 2)); }
      let m = 1e9; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) m = Math.min(m, Math.max(Math.abs(pts[i][0] - pts[j][0]), Math.abs(pts[i][1] - pts[j][1])));
      const want = Math.min(cap, m * .88); if (Math.abs(want - s) < .5 && want <= m) break; s = (s + want) / 2;
    }
    let reach = 1e9;
    this.seats.forEach((o, i) => {
      const [x, y] = pts[i]; o.a = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360; o.half = Math.atan2(s * .3, Math.hypot(x, y)) * 180 / Math.PI;
      reach = Math.min(reach, Math.hypot(x, y) - s * .62);
      Object.assign(o.d.style, { left: W / 2 + x + 'px', top: H / 2 + y + 'px', width: s + 'px', height: s + 'px', fontSize: s * .5 + 'px', borderWidth: Math.max(2, s * .04) + 'px' });
    });
    this.reach = reach; const r = reach, svg = this.el.querySelector('.needle svg');
    svg.setAttribute('viewBox', '-50 -50 100 100'); svg.style.width = svg.style.height = r * 2 + 'px';
    svg.innerHTML = '<path d="M0 -49 14 -22H6.500V26Q0 32 -6.500 26V-22H-14Z" fill="#d93f2c" stroke="#1d1b2e" stroke-width="2.600" stroke-linejoin="round"/><circle r="11" fill="#fff" stroke="#1d1b2e" stroke-width="2.600"/><circle r="3.500" fill="#1d1b2e"/>';
    this.point();
  }
  point() { const n = this.el.querySelector('.needle'); if (n) n.style.transform = `rotate(${this.angle}deg)`; }
  clear() { this.seats.forEach(o => o.d.classList.remove('win', 'pass')); this.el.querySelector('.turn')?.remove(); }
  // 抽選：先用公平亂數決定結果，再讓指針由快到慢剛好停在那格
  spin(sec, turns, clock = new Clock()) {
    this.clear(); this.busy = true;
    const win = randInt(this.n), o = this.seats[win], from = this.angle % 360;
    const total = turns * 360 + ((o.a + (Math.random() * 2 - 1) * o.half * .7 - from) % 360 + 360) % 360, t0 = clock.now();
    return new Promise((ok, no) => {
      let last = -1;
      const f = () => {
        if (clock.dead) { this.busy = false; return no('cancel'); }
        const p = clamp((clock.now() - t0) / sec, 0, 1);
        this.angle = from + total * (1 - (1 - p) ** 3.2); this.point();
        const cur = ((this.angle % 360) + 360) % 360; let best = 0, bd = 1e9;
        this.seats.forEach((s, i) => { const d = Math.abs((s.a - cur + 540) % 360 - 180); if (d < bd) { bd = d; best = i; } });
        if (best !== last) { this.seats[last]?.d.classList.remove('pass'); this.seats[best].d.classList.add('pass'); last = best; Sound.tone(620, .03, { type: 'triangle', vol: .16 }); }
        if (p < 1) return requestAnimationFrame(f);
        this.seats[last].d.classList.remove('pass'); o.d.classList.add('win'); this.busy = false; Sound.win(); ok(win + 1);
      };
      requestAnimationFrame(f);
    });
  }
  // 順／逆時鐘方向箭頭
  arrows(cw) {
    const W = this.el.clientWidth, H = this.el.clientHeight, r = this.reach * .72, w = Math.max(9, r * .1), k = cw ? 1 : -1; let d = '', heads = '';
    for (const s of [0, 120, 240]) {
      const P = (a, R = r) => { const t = (s + a) * k * Math.PI / 180; return `${Math.sin(t) * R} ${-Math.cos(t) * R}`; };
      d += `M${P(12)}A${r} ${r} 0 0 ${cw ? 1 : 0} ${P(82)}`; heads += `M${P(80, r - w * 1.7)}L${P(80, r + w * 1.7)}L${P(80 + w * 2.6 / r * 57)}Z`;
    }
    this.el.insertAdjacentHTML('beforeend', `<svg class="turn" viewBox="${-W / 2} ${-H / 2} ${W} ${H}"><g><path d="${d}" fill="none" stroke="#1d1b2e" stroke-width="${w}" stroke-linecap="round"/><path d="${heads}" fill="#1d1b2e" stroke="#1d1b2e" stroke-width="3" stroke-linejoin="round"/><animateTransform attributeName="transform" type="rotate" from="0" to="${360 * k}" dur="9s" repeatCount="indefinite"/></g></svg>`);
  }
}

{ // ---------- 座位抽選頁 ----------
  const W = new SeatWheel($('#seat-wheel')); let clock = null;
  const say = t => $('#seat-say').textContent = t;
  const set = n => { n = clamp(n, 2, 20); store.set('seats', n); W.set(n); $('#seat-n').textContent = n; $('#seat-minus').disabled = n <= 2; $('#seat-plus').disabled = n >= 20; say(''); };
  const lock = b => { $('#seat-go').disabled = b; $('#seat-minus').disabled = b || W.n <= 2; $('#seat-plus').disabled = b || W.n >= 20; };
  $('#seat-minus').onclick = () => { Sound.tick(); set(W.n - 1); };
  $('#seat-plus').onclick = () => { Sound.tick(); set(W.n + 1); };
  $('#seat-go').onclick = async () => {
    if (W.busy) return; clock = new Clock(); lock(true); say('');
    try { say(`抽中 ${await W.spin(6, 9, clock)} 號座位`); } catch {} lock(false);
  };
  Pages.seats = { enter() { set(store.get('seats', 4)); lock(false); }, leave() { clock?.kill(); } };
}
