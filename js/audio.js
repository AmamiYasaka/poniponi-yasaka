/* Web公開版の音響。iPhoneは <audio> の音量を変えられないため、音量はすべて Web Audio で制御します。
   BGMは3つの <audio> を使い回し、最初のタップでまとめて再生許可を得ます。 */
window.Sound = (() => {
  const C = window.CONFIG, LOOP_FADE = 1200;
  const vol = { bgm: 0.4, se: 0.55, mute: false };
  let ctx = null, current = null, wanted = null, ticker = null;
  const leaving = new Set(), log = [];
  const note = (type, key) => { log.push({ type, key, t: Date.now() }); if (log.length > 300) log.shift(); };

  /* ---------- 効果音データの先読み ---------- */
  const raw = {}, buffers = {}, live = {}, last = {};
  for (const src of new Set([...Object.values(C.se).map(s => s.src), C.titleCall.src])) {
    raw[src] = fetch(src).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).catch(() => null);
  }

  /* ---------- 再生許可（必ずタップ／キー操作の中で呼ぶ） ---------- */
  const slots = [];
  function unlock() {
    if (ctx) { wake(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;                                 // 音に対応しない環境でも、無音でゲームは進む
    ctx = new AC(); ctx.resume();
    for (let i = 0; i < 3; i++) {
      const el = new Audio(); el.preload = 'auto'; el.setAttribute('playsinline', '');
      const gain = ctx.createGain(); gain.gain.value = 0;
      ctx.createMediaElementSource(el).connect(gain).connect(ctx.destination);
      const s = { el, gain, busy: false }; slots.push(s);
      el.src = C.se.cursor.src;
      el.play()?.then(() => { if (!s.busy) el.pause(); }).catch(() => {});
    }
    for (const src in raw) raw[src].then(b => b && ctx.decodeAudioData(b, d => { buffers[src] = d; }, () => {}));
  }
  /* 着信やタブ切り替えで止まった音を戻す */
  function wake() {
    if (!ctx || document.hidden) return;
    if (ctx.state !== 'running') ctx.resume();
    if (current && current.slot.el.paused) start(current);
  }
  addEventListener('pointerdown', wake, true);
  addEventListener('touchend', wake, true);
  addEventListener('keydown', wake, true);
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) { slots.forEach(s => s.el.pause()); ctx.suspend(); } else wake();
  });

  /* ---------- BGM ---------- */
  function makeVoice(key) {
    let slot = slots.find(s => !s.busy);
    if (!slot) { const old = [...leaving][0]; slot = old.slot; release(old); }
    slot.busy = true; slot.gain.gain.value = 0; slot.el.src = C.bgm[key].src;
    return { key, slot, level: 0, from: 0, to: 0, t0: 0, ms: 1 };
  }
  function fadeVoice(v, to, ms) { v.from = v.level; v.to = to; v.t0 = performance.now(); v.ms = Math.max(1, ms); }
  const dip = { level: 1, from: 1, to: 1, t0: 0, ms: 1 };          // 声のあいだBGMを下げる割合
  const loud = v => vol.mute ? 0 : v.level * dip.level * C.bgm[v.key].gain * vol.bgm;
  const apply = v => { v.slot.gain.gain.value = loud(v); };
  const start = v => { v.slot.el.play()?.catch(() => { /* 次の操作で再開 */ }); };
  function release(v) { v.slot.el.pause(); v.slot.gain.gain.value = 0; v.slot.busy = false; leaving.delete(v); }
  function tick() {
    const now = performance.now();
    dip.level = dip.from + (dip.to - dip.from) * Math.min(1, (now - dip.t0) / dip.ms);
    for (const v of [current, ...leaving]) {
      if (!v) continue;
      const k = Math.min(1, (now - v.t0) / v.ms);
      v.level = v.from + (v.to - v.from) * k; apply(v);
      if (k >= 1 && v.to === 0 && leaving.has(v)) release(v);
    }
    if (current && (current.slot.el.ended || current.slot.el.currentTime >= C.bgm[current.key].loopAt)) {
      const old = current; leaving.add(old); fadeVoice(old, 0, LOOP_FADE);
      current = makeVoice(old.key); fadeVoice(current, 1, LOOP_FADE / 2); start(current); note('loop', old.key);
    }
    clearTimeout(ticker); ticker = null;
    if (!current && !leaving.size) return;
    // フェード中だけ細かく、鳴らしているだけの間はループ位置の確認のみ
    const fading = leaving.size || now - current.t0 < current.ms || now - dip.t0 < dip.ms;
    ticker = setTimeout(tick, fading ? 40 : 250);
  }
  const run = () => { clearTimeout(ticker); ticker = setTimeout(tick, 0); };

  function bgm(key, ms = 1600) {
    if (!ctx || (current && current.key === key)) return;
    stopBgm(ms);
    current = makeVoice(key); fadeVoice(current, 1, ms); start(current); run(); note('bgm', key);
  }
  function stopBgm(ms = 1000) {
    if (!current) return;
    leaving.add(current); fadeVoice(current, 0, ms); current = null; run(); note('bgm', null);
  }

  function duck(to, ms) { Object.assign(dip, { from: dip.level, to, t0: performance.now(), ms: Math.max(1, ms) }); run(); }

  /* ---------- 声（タイトルコール）。同時に鳴るのは1つだけ ---------- */
  let said = null;
  const voiceReady = src => !ctx || (ctx.state === 'running' && !!buffers[src]);
  const voiceGain = k => vol.mute ? 0 : Math.min(1, k * vol.se);
  function voice(src, gain, lead = 0) {
    stopVoice();
    if (!ctx || ctx.state !== 'running' || !buffers[src] || !voiceGain(gain)) return false;
    const n = ctx.createBufferSource(), g = ctx.createGain(), v = { n, g, gain, at: ctx.currentTime + lead };
    n.buffer = buffers[src]; g.gain.value = voiceGain(gain); n.connect(g).connect(ctx.destination); n.start(v.at);
    n.onended = () => { g.disconnect(); if (said === v) said = null; };
    said = v; note('voice', src); return true;
  }
  const voiceTime = () => said ? ctx.currentTime - said.at : null;
  function stopVoice() {
    if (!said) return; const { n, g } = said, t = ctx.currentTime; said = null;
    g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .2); try { n.stop(t + .22); } catch (e) { /* 終了済み */ }
  }

  /* ---------- 効果音 ---------- */
  function se(key, { gain = 1, rate = 1 } = {}) {
    const s = C.se[key], now = performance.now();
    if (!s || now - (last[key] ?? -1e9) < s.gap) return;
    last[key] = now; note('se', key);
    const buf = buffers[s.src];
    if (!ctx || !buf || vol.mute || !vol.se) return;
    const list = live[key] ??= [];
    if (list.length >= 3) { try { list.shift().stop(); } catch (e) { /* 終了済み */ } }
    const n = ctx.createBufferSource(), g = ctx.createGain();
    n.buffer = buf; n.playbackRate.value = rate; g.gain.value = Math.min(1, s.gain * gain * vol.se);
    n.connect(g).connect(ctx.destination); n.start(); list.push(n);
    n.onended = () => { const i = list.indexOf(n); if (i >= 0) list.splice(i, 1); };
  }
  function stopSe() { for (const k in live) { live[k].forEach(n => { try { n.stop(); } catch (e) { /* 終了済み */ } }); live[k] = []; } }

  /* 場面転換音（合成）。雑音の素材は最初の1回だけ作る */
  let noise = null;
  function whoosh() {
    note('se', 'scene');
    if (!ctx || vol.mute || !vol.se) return;
    const t = ctx.currentTime, out = ctx.createGain();
    out.gain.value = 0.5 * vol.se; out.connect(ctx.destination);
    if (!noise) { const len = Math.floor(ctx.sampleRate * 0.7); noise = ctx.createBuffer(1, len, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; }
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = noise; f.type = 'bandpass'; f.Q.value = 1.1;
    f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(3200, t + 0.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.22); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.68);
    n.connect(f).connect(g).connect(out); n.start(t);
    [1318.5, 1760, 2217.5].forEach((hz, i) => {
      const o = ctx.createOscillator(), a = ctx.createGain(), s = t + 0.16 + i * 0.09;
      o.frequency.value = hz; a.gain.setValueAtTime(0.0001, s);
      a.gain.exponentialRampToValueAtTime(0.09, s + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, s + 0.7);
      o.connect(a).connect(out); o.start(s); o.stop(s + 0.75);
    });
    setTimeout(() => out.disconnect(), 1600);
  }

  function setVolume(v) { Object.assign(vol, v); if (current) apply(current); leaving.forEach(apply); if (said) said.g.gain.value = voiceGain(said.gain); if (vol.mute) stopSe(); }

  return {
    unlock, bgm, stopBgm, duck, voice, voiceTime, voiceReady, stopVoice, se, stopSe, whoosh, setVolume, log,
    seek(t) { if (current) current.slot.el.currentTime = t; },
    get status() { return { key: current?.key ?? null, time: current?.slot.el.currentTime ?? 0, playing: !!current && !current.slot.el.paused, volume: current ? loud(current) : 0, leaving: leaving.size, ctx: ctx?.state, voice: !!said, duck: dip.level, se: Object.keys(buffers).length }; }
  };
})();
