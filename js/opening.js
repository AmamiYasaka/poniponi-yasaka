/* タイトルコール：声に合わせて、ロゴの発光・雪・光の帯をまとめて動かします。
   動くのは再生中だけで、既存の描画ループ（LOOP）に一時的に加わり、終わると外れて素材も手放します。
   時間と音量は data/config.js の titleCall で調整できます。 */
window.OPENING = (() => {
  const C = window.CONFIG.titleCall, $ = id => document.getElementById(id);
  const LEAD = .25, GLOW_OUT = .9, SNOW_OUT = 1.6;      // 声の前の間、終わってからロゴと雪が戻るまでの秒数
  const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  let on = false, t = 0, heard = 0, ducked = false, swept = false, g = null;

  const prepare = () => ASSETS.fill($('logoCall'), C.glow);

  function play() {
    if (on) return;
    on = true; t = -LEAD; heard = 0; swept = false;
    ducked = Sound.voice(C.src, C.gain, LEAD);
    if (ducked) Sound.duck(C.duck, LEAD * 1000);        // 声が鳴るときだけBGMを下げる
    $('logoCall').style.opacity = 0; $('logoCall').style.display = 'block';
    LOOP.add('call', frame);
  }
  function frame(dt) {
    if (!on) return false;
    t += dt;
    const a = Sound.voiceTime();                    // 音の進みに合わせる。無音のときは経過時間だけで進む
    if (a !== null && a !== heard) { heard = a; if (Math.abs(a - t) > .06) t = a; }
    const end = t - C.length;
    $('logoCall').style.opacity = (end < 0 ? .42 * ease(t / .55) + .58 * ease((t - .5) / (C.length - .6)) : 1 - ease(end / GLOW_OUT)).toFixed(3);
    FX.festive(end < 0 ? ease(t / .8) : 1 - ease(end / SNOW_OUT));
    sweep((t - C.sweepAt) / C.sweepTime);
    if (end >= 0 && ducked) { ducked = false; Sound.duck(1, 1300); }
    if (end >= SNOW_OUT) { finish(); return false; }
  }
  /* ロゴの形の中だけを、左から右へ1回だけ光が走る */
  function sweep(k) {
    if (k < 0 || swept) return;
    const c = $('logoSheen'), W = 1010, H = 568;
    if (k >= 1) { swept = true; drop(); return; }
    if (!g) { c.width = W; c.height = H; c.style.display = 'block'; g = c.getContext('2d'); }
    const x = -330 + (W + 560) * (k * .7 + ease(k) * .3);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    g.setTransform(1, 0, -.42, 1, x + H * .42, 0);
    const b = g.createLinearGradient(-120, 0, 120, 0);
    [[0, '#ffffff00'], [.3, '#ffe3f366'], [.5, '#fffffff5'], [.7, '#ffe3f366'], [1, '#ffffff00']].forEach(([o, v]) => b.addColorStop(o, v));
    g.fillStyle = b; g.fillRect(-120, 0, 240, H); g.fillStyle = '#ffffff80'; g.fillRect(-168, 0, 16, H);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage($('logoImg'), 0, 0, W, H);
  }
  function drop() { const c = $('logoSheen'); g = null; c.style.display = 'none'; c.width = c.height = 0; }
  function finish() {
    on = false; drop(); FX.festive(0);
    $('logoCall').style.display = 'none'; ASSETS.empty($('logoCall'));
  }
  /* 途中で別の画面へ移るとき */
  function stop() {
    if (!on) { ASSETS.empty($('logoCall')); return; }
    Sound.stopVoice(); if (ducked) { ducked = false; Sound.duck(1, 500); } finish();
  }
  return { prepare, play, stop, get on() { return on; }, get time() { return t; } };
})();
