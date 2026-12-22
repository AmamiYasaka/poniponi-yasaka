/* 最適化版の土台：描画品質・描画ループ・画像メモリの管理。 */

/* ---------- 描画品質 ----------
   auto：端末に合わせて描き方だけを変える（装飾の量は同じ）
   high：60fps・高解像度　save：常時の粒子を減らし、呼吸などの待機動作を止める */
window.QUALITY = (() => {
  const touch = matchMedia('(pointer: coarse)').matches;
  const safari = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|Android/.test(navigator.userAgent);
  const table = {
    auto: touch ? { fps: 30, res: .5, ambient: 1, idle: true } : { fps: 60, res: 1, ambient: 1, idle: true },
    high: touch ? { fps: 60, res: .75, ambient: 1, idle: true } : { fps: 60, res: 1, ambient: 1, idle: true },
    save: { fps: 20, res: .5, ambient: .5, idle: false }
  };
  let mode = 'auto';
  return {
    touch,
    /* Safari は transform で縮小しても元の1920×1080の大きさで描画領域を確保するため、レイアウト自体を縮小する */
    layoutZoom: touch || safari, safari,
    set(m) { mode = table[m] ? m : 'auto'; window.LOOP.fps = table[mode].fps; window.FX?.quality(); window.UI?.quality(); },
    get mode() { return mode; }, get now() { return table[mode]; }
  };
})();

/* ---------- 描画ループ ----------
   画面全体の動きを1本にまとめ、描くものがないとき・裏に回ったときは完全に止める。
   仕事(fn)は経過秒で動き、false を返すと外れる。 */
window.LOOP = (() => {
  const jobs = new Map();
  let raf = 0, timer = 0, last = 0, fps = 60, frames = 0;
  const ask = () => { timer = 0; if (!raf) raf = requestAnimationFrame(frame); };
  function next() {
    if (raf || timer || !jobs.size || document.hidden) return;
    if (fps > 30) ask(); else timer = setTimeout(ask, 1000 / fps - 14);   // 待ち時間は画面更新の要求自体を出さない
  }
  function frame(now) {
    raf = 0;
    if (now - last < 1000 / fps - 2.8) { ask(); return; }                 // 高リフレッシュレート端末でも上限を守る
    const dt = Math.min(.1, Math.max(0, now - last) / 1000); last = now; frames++;
    for (const [k, f] of jobs) if (f(dt, now / 1000) === false) jobs.delete(k);
    next();
  }
  function stop() { cancelAnimationFrame(raf); clearTimeout(timer); raf = timer = 0; }
  document.addEventListener('visibilitychange', () => { stop(); if (!document.hidden) { last = performance.now(); next(); } });
  return {
    add(k, f) { if (!jobs.size) last = performance.now(); jobs.set(k, f); next(); },
    has: k => jobs.has(k),
    set fps(v) { fps = v; stop(); next(); }, get fps() { return fps; },
    get running() { return !!(raf || timer); }, get jobs() { return [...jobs.keys()]; }, get frames() { return frames; }
  };
})();

/* ---------- 画像 ----------
   圧縮されたままのデータは最初に読み込み（途中で通信が切れても遊べる）、
   メモリを大きく使う「展開」は必要な場面の分だけ行って、使い終わったら手放す。 */
window.ASSETS = (() => {
  const blobs = {}, live = new Map(), sleep = ms => new Promise(r => setTimeout(r, ms));
  async function grab(src, left = 2) {
    if (blobs[src]) return;
    try { const r = await fetch(src); if (!r.ok) throw Error(r.status); blobs[src] = URL.createObjectURL(await r.blob()); }
    catch (e) { if (!left) throw e; await sleep(800); return grab(src, left - 1); }
  }
  async function fetchAll(list, progress) {
    let n = 0; const failed = [];
    await Promise.all(list.map(s => grab(s).catch(() => failed.push(s)).then(() => progress?.(++n / list.length))));
    return failed;
  }
  const url = src => blobs[src] || src;
  function image(src) {
    if (live.has(src)) return live.get(src).ready;
    const el = new Image(); el.alt = ''; el.dataset.src = src; el.src = url(src);
    const ready = (async () => { for (let i = 0; i < 3; i++) { try { await el.decode(); break; } catch (e) { if (!live.has(src)) break; await sleep(300); el.src = url(src); } } return el; })();
    live.set(src, { el, ready }); return ready;
  }
  function release(src) { const o = live.get(src); if (!o) return; live.delete(src); o.el.remove(); o.el.removeAttribute('src'); }
  /* 画面に置いてある <img> への読み込みと解放 */
  async function fill(el, src) { if (el.dataset.src !== src || !el.getAttribute('src')) { el.dataset.src = src; el.src = url(src); } await el.decode().catch(() => {}); }
  function empty(el) { el.removeAttribute('src'); delete el.dataset.src; }
  return { fetchAll, url, image, release, fill, empty, get live() { return [...live.keys()]; } };
})();
