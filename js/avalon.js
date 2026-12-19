{ // ---------- 阿瓦隆旁白助手 ----------
  const EVIL = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
  const cfg = store.get('avalon', { roles: ['merlin', 'percival', 'morgana', 'assassin'], n: 7, sec: 5, lance: 'know' }), has = id => cfg.roles.includes(id);
  if (![3, 5, 7].includes(cfg.sec)) cfg.sec = 5; // 以前存過的 10 秒改回預設

  // ----- 旁白人聲 -----
  // m2 是內建人聲；其他人聲的檔案是 js/voice-代號.js
  const VOICES = [['m2', '男聲（慢）'], ['m1', '男聲（快）'], ['f1', '女聲']], vmsg = $('#av-vmsg'); let demo = 0;
  if (!VOICES.some(v => v[0] === cfg.voice)) cfg.voice = 'm2';
  const line = k => Sound.voice(Sound.buf[cfg.voice + ':' + k] ? cfg.voice + ':' + k : k);
  async function ready() { // 下載選到的人聲；失敗就先用內建人聲
    if (cfg.voice === 'm2') { vmsg.textContent = ''; return true; }
    const id = cfg.voice, slow = setTimeout(() => vmsg.textContent = '人聲下載中…', 300);
    try { await Sound.loadPack(id); if (cfg.voice === id) vmsg.textContent = ''; return true; }
    catch { if (cfg.voice === id) vmsg.textContent = '這個人聲下載失敗，會先用「男聲（慢）」。請檢查網路後再選一次。'; return false; }
    finally { clearTimeout(slow); }
  }
  async function pickVoice(v) { // 選了就試聽一句
    cfg.voice = v; paint(); const me = ++demo; Sound.stop();
    if (await ready() && me === demo && current === 'avalon' && run.hidden && seat.hidden) { Sound.stop(); line('mopen'); }
  }

  // ----- 設定畫面 -----
  const grid = $('#role-grid');
  function roles() { grid.innerHTML = ROLES.map(r => `<button class="role${r.bad ? ' bad' : ''}" data-id="${r.id}" aria-label="${r.name}${r.side ? `（${r.side}）` : ''}">${r.name}<small>${r.side ? `(${r.side})` : ''}</small>${rolePic(r.id)}</button>`).join(''); paint(); }
  function paint() {
    $$('.role', grid).forEach(b => b.setAttribute('aria-pressed', has(b.dataset.id)));
    const e = EVIL[cfg.n], g = cfg.n - e, pb = ROLES.filter(r => r.bad && has(r.id)).length, pg = ROLES.filter(r => !r.bad && has(r.id)).length, w = [];
    $('#av-sum').innerHTML = `<b>好人 ${g}</b>　<b>壞人 ${e}</b>`;
    if (pb > e) w.push(`${cfg.n} 人局只有 ${e} 個壞人，目前選了 ${pb} 個壞人角色。`); if (pg > g) w.push(`${cfg.n} 人局只有 ${g} 個好人，目前選了 ${pg} 個好人角色。`);
    if (!has('merlin')) w.push('沒有選梅林，旁白會略過梅林與派西維爾的階段。'); else if (has('morgana') && !has('percival')) w.push('魔甘娜要搭配派西維爾才有作用。');
    $('#av-warn').textContent = w.join(''); $('#av-lance').hidden = !(has('lancelot-good') && has('lancelot-evil')); store.set('avalon', cfg);
  }
  grid.onclick = e => { const b = e.target.closest('.role'); if (!b) return; const id = b.dataset.id; cfg.roles = has(id) ? cfg.roles.filter(r => r !== id) : [...cfg.roles, id]; Sound.tick(); paint(); };

  // ----- 旁白腳本：依選到的角色組出正確順序 -----
  // 每步：[語音代號, 字幕, 畫面角色, 唸完後倒數?, 停頓秒數]
  function script() {
    const s = [], both = has('lancelot-good') && has('lancelot-evil'), thumb = both && cfg.lance === 'thumb', ob = has('oberon'), bad = ROLES.filter(r => r.bad && has(r.id)).map(r => r.id);
    s.push(['start', '請所有人閉上眼睛，單手握拳放在桌上。', [], 0, 1.5]);
    s.push(['e' + +ob + +thumb, (thumb ? '壞的蘭斯洛特請閉上眼睛，並豎起大拇指。' : '') + (ob ? `除了奧伯倫以外，${thumb ? '其他' : '所有'}壞人` : `${thumb ? '其他' : '所有'}壞人`) + '請睜開眼睛，確認彼此的同伴。', bad.filter(b => b !== 'oberon'), 1]);
    s.push([thumb ? 'ecloseL' : 'eclose', '壞人請閉上眼睛。' + (thumb ? '蘭斯洛特請收回大拇指。' : ''), [], 0, 1.5]);
    if (both && !thumb) { s.push(['lopen', '兩位蘭斯洛特請睜開眼睛，確認彼此的身分。', ['lancelot-good', 'lancelot-evil'], 1]); s.push(['lclose', '蘭斯洛特請閉上眼睛。', [], 0, 1.5]); }
    if (has('merlin')) {
      const m = has('mordred');
      s.push(['mthumb' + +m, (m ? '除了墨德雷德以外，' : '') + '所有壞人請豎起大拇指。', bad.filter(b => b !== 'mordred'), 0, 1.5]);
      s.push(['mopen', '梅林請睜開眼睛，看清楚誰是壞人。', ['merlin'], 1]); s.push(['mclose', '梅林請閉上眼睛。', [], 0, 1]); s.push(['mfist', '壞人請收回大拇指，恢復握拳。', [], 0, 1.5]);
      if (has('percival')) {
        const g = +has('morgana');
        s.push(['pthumb' + g, (g ? '梅林和魔甘娜' : '梅林') + '請豎起大拇指。', g ? ['merlin', 'morgana'] : ['merlin'], 0, 1.5]);
        s.push(['popen' + g, g ? '派西維爾請睜開眼睛。這兩位，一位是梅林，另一位是魔甘娜。' : '派西維爾請睜開眼睛，確認誰是梅林。', ['percival'], 1]);
        s.push(['pclose', '派西維爾請閉上眼睛。', [], 0, 1]); s.push(['pfist' + g, (g ? '梅林和魔甘娜' : '梅林') + '請收回大拇指，恢復握拳。', [], 0, 1.5]);
      }
    }
    s.push(['end', '請所有人睜開眼睛。', [], 0, 1.2]); s.push(['seat', '接下來，抽選起始玩家。', [], 0, .5]);
    return s;
  }
  window.__avalonScript = script;

  const run = $('#av-run'), seat = $('#av-seat'), W = new SeatWheel($('#av-wheel')); let clock = null, skip = false;
  const speak = (k, text) => line(k) || text.length * .24; // 語音還沒載入時用字幕長度估時間
  async function start() {
    demo++; stop(); const me = clock = new Clock(); skip = false; run.hidden = false; seat.hidden = true; pause(false); Awake.on();
    const s = script(), num = $('#av-num'); window.__avLog = [];
    try {
      num.textContent = ''; $('#av-line').textContent = ''; $('#av-who').innerHTML = ''; if (cfg.voice !== 'm2') { $('#av-line').textContent = '準備旁白中…'; await Promise.race([ready(), me.wait(12)]); $('#av-line').textContent = ''; } await me.wait(.6);
      for (let i = 0; i < s.length; i++) {
        const [k, text, who, cd, gap] = s[i];
        $('#av-bar').style.setProperty('--p', (i + 1) / s.length * 100 + '%'); $('#av-line').innerHTML = `<span>${text.split(/(?<=[，。])/).map(t => `<i>${t}</i>`).join('')}</span>`; $('#av-who').innerHTML = who.map(rolePic).join(''); window.__avLog.push([me.now(), k]);
        await me.wait(speak(k, text) + .25);
        if (cd) { for (let c = cfg.sec; c > 0; c--) { num.textContent = c; window.__avLog.push([me.now(), c]); line('n' + c); await me.wait(1); } num.textContent = ''; }
        else await me.wait(gap);
      }
    } catch { if (!skip) return; }
    draw();
  }
  async function draw() {
    clock?.kill(); Sound.stop(); const me = clock = new Clock(); run.hidden = true; seat.hidden = false; W.angle = 0; W.set(cfg.n); const say = h => $('#av-say').innerHTML = h, redo = $('#av-redo'); redo.disabled = true;
    say('手機放桌子中間<small>方框依序對應每位玩家的座位</small>');
    try {
      await me.wait(1.6); W.el.insertAdjacentHTML('beforeend', '<div class="mid"></div>'); const mid = $('.mid', W.el);
      for (const c of [3, 2, 1]) { mid.textContent = c; line('n' + c); await me.wait(1); } mid.remove();
      const w = await W.spin(3, 5, me), cw = randInt(2) === 0; W.arrows(cw);
      say(`${w} 號座位先開始<small>依${cw ? '順' : '逆'}時鐘方向進行</small>`); await me.wait(.7); line(cw ? 'cw' : 'ccw');
    } catch { return; } redo.disabled = false;
  }
  function pause(p) { clock?.pause(p); Sound.pause(p); $('#av-pause').textContent = p ? '繼續' : '暫停'; }
  function stop() { clock?.kill(); Sound.stop(); Awake.off(); }
  const close = () => { demo++; stop(); run.hidden = seat.hidden = true; };
  $('#av-go').onclick = start; $('#av-quit').onclick = close; $('#av-home').onclick = close; $('#av-redo').onclick = draw;
  $('#av-pause').onclick = () => pause(!clock.paused);
  $('#av-skip').onclick = () => { skip = true; pause(false); clock.kill(); };
  Pages.avalon = {
    enter() {
      roles(); ROLES.forEach(r => loadCustom('role:' + r.id, `assets/avalon/${r.id}.png`, false, roles));
      segment($('#av-n'), [5, 6, 7, 8, 9, 10].map(v => [v, v]), cfg.n, v => { cfg.n = v; paint(); });
      segment($('#av-s'), [[3, '3 秒'], [5, '5 秒'], [7, '7 秒']], cfg.sec, v => { cfg.sec = v; paint(); });
      segment($('#av-v'), VOICES, cfg.voice, pickVoice); ready();
      segment($('#av-l'), [['know', '睜眼互相確認'], ['thumb', '壞的只豎拇指']], cfg.lance, v => { cfg.lance = v; paint(); });
    }, leave: close,
  };
}
