/* 画面表示。進行ロジックは持たず、game.js から呼ばれます。 */
window.UI = (() => {
  const C = window.CONFIG;
  const $ = id => document.getElementById(id);
  const show = (id, on = true) => { $(id).hidden = !on; if (on) stir(); };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- 画面サイズ：1920×1080 を保ったまま拡大縮小 ---------- */
  const root = document.documentElement;
  root.classList.toggle('touch', QUALITY.touch);
  root.classList.toggle('no-full', !document.fullscreenEnabled);
  document.querySelector('#rotate button').addEventListener('click', () => document.getElementById('rotate').classList.add('skip'));
  function fit() {
    const k = Math.min(innerWidth / 1920, innerHeight / 1080), x = (innerWidth - 1920 * k) / 2, y = (innerHeight - 1080 * k) / 2, s = $('stage').style;
    if (QUALITY.layoutZoom) { s.zoom = k; s.left = x / k + 'px'; s.top = y / k + 'px'; if (QUALITY.safari) warp(k); }
    else s.transform = `translate(${x}px,${y}px) scale(${k})`;
  }
  /* Safari ではエンディング文字の歪み（SVGフィルター）に縮小率が反映されないため、同じ見え方になるよう合わせる */
  function warp(k) {
    document.querySelectorAll('#horror > *, #uneasy > *').forEach(e => {
      const a = e.hasAttribute('baseFrequency') ? 'baseFrequency' : e.hasAttribute('scale') ? 'scale' : null; if (!a) return;
      e._base ??= e.getAttribute(a);
      e.setAttribute(a, e._base.trim().split(/\s+/).map(v => +(a === 'scale' ? v * k : v / k).toFixed(4)).join(' '));
    });
  }
  addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 300)); fit();

  /* ---------- SVGの飾り枠 ---------- */
  const notch = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 0 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 0 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 0 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 0 ${x + r} ${y}Z`;
  const svg = (w, h, body, pad = 24) => `<svg class="art" style="left:${-pad}px;top:${-pad}px;width:${w + pad * 2}px;height:${h + pad * 2}px" viewBox="${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}" aria-hidden="true">${body}</svg>`;
  const use = (id, x, y, s, extra = '') => `<use href="#${id}" x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" ${extra}/>`;

  function windowArt(w, h, fill) {
    const curl = (sx, sy, x, y) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})"><use href="#curl" width="150" height="90"/></g>`;
    return svg(w, h, `
      <path d="${notch(-7, -7, w + 14, h + 14, 40)}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3"/>
      <path d="${notch(0, 0, w, h, 36)}" fill="url(#${fill})"/>
      <g transform="translate(40 ${h - 22})"><rect width="${w - 80}" height="20" fill="url(#lace)" opacity=".8"/></g>
      <path d="M44 8H${w - 44}Q${w - 60} 62 ${w * .55} 54T44 78Z" fill="url(#gGloss)" opacity="${fill === 'gNight' ? .12 : .6}"/>
      <path d="${notch(0, 0, w, h, 36)}" fill="none" stroke="#5aa9d6" stroke-width="9"/>
      <path d="${notch(0, 0, w, h, 36)}" fill="none" stroke="url(#gRim)" stroke-width="6"/>
      <path d="${notch(13, 13, w - 26, h - 26, 32)}" fill="none" stroke="#ff9fcd" stroke-width="2" stroke-dasharray="2 9" stroke-linecap="round"/>
      ${curl(1, 1, 14, 14)}${curl(-1, 1, w - 14, 14)}${curl(1, -1, 14, h - 14)}${curl(-1, -1, w - 14, h - 14)}
      ${use('gem', 2, 2, 50)}${use('gemBlue', w - 2, 2, 50)}${use('gemBlue', 2, h - 2, 50)}${use('gem', w - 2, h - 2, 50)}
      ${use('gemBlue', w / 2 - 44, h, 28)}${use('gem', w / 2, h, 46)}${use('gemBlue', w / 2 + 44, h, 28)}`, 40);
  }
  /* 宝石風ボタン */
  function jewel(w, h, fill, gem = 'gem') {
    const r = h / 2, pill = (o) => `M${r} ${o}H${w - r}Q${w - r * .55} ${o} ${w - o - 2} ${r}Q${w - r * .55} ${h - o} ${w - r} ${h - o}H${r}Q${r * .55} ${h - o} ${o + 2} ${r}Q${r * .55} ${o} ${r} ${o}Z`;
    return svg(w, h, `
      <path d="${pill(-5)}" fill="#fff" opacity=".55"/>
      <path class="face" d="${pill(0)}" fill="url(#${fill})" stroke="#fff" stroke-width="4"/>
      <path d="${pill(7)}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>
      <path d="M${r} 8H${w - r}Q${w - r * .7} 10 ${w - r * .55} ${h * .44}H${r * .55}Q${r * .7} 10 ${r} 8Z" fill="url(#gGloss)" opacity=".62"/>
      ${use(gem, 4, r, h * .56)}${use(gem, w - 4, r, h * .56)}`);
  }
  function button(label, w, h, fill, fn, { gem, cls = '', sound = 'decide' } = {}) {
    const b = el('button', 'jewel ' + cls, jewel(w, h, fill, gem) + `<span>${esc(label)}</span>`);
    b.type = 'button'; b.style.cssText = `width:${w}px;height:${h}px`;
    b.addEventListener('pointerenter', () => Sound.se('cursor'));
    b.addEventListener('click', e => { e.stopPropagation(); b.blur(); if (sound) Sound.se(sound); fn(e); });
    return b;
  }

  /* ---------- 待機中の動き（呼吸・浮遊・波・送りマーク）を1つの処理にまとめる ---------- */
  const bezier = (x1, y1, x2, y2) => x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let lo = 0, hi = 1, s = x; const f = (a, b, v) => 3 * a * v * (1 - v) ** 2 + 3 * b * v * v * (1 - v) + v ** 3;
    for (let i = 0; i < 16; i++) { if (f(x1, x2, s) < x) lo = s; else hi = s; s = (lo + hi) / 2; }
    return f(y1, y2, s);
  };
  const soft = bezier(.42, 0, .58, 1), spring = bezier(.3, 1.3, .5, 1);
  const swing = (t, period) => { const p = (t / period % 1) * 2; return soft(p < 1 ? p : 2 - p); };   // 0→1→0
  const start = { santa: 0, mark: 0, breath: 0 };
  const put = (e, v) => { if (e._t !== v) { e._t = v; e.style.transform = v; } };
  function idle(dt, t) {
    const calm = !QUALITY.now.idle; let busy = false;
    if (!$('title').hidden) {
      if (!start.santa) start.santa = t + 1.1;
      if (!calm) { busy = true; put($('santaFloat'), `translateY(${(-9 * swing(Math.max(0, t - start.santa), 6)).toFixed(2)}px)`); }
      $('logoAura').style.opacity = calm ? .5 : (.25 + .45 * swing(t - start.santa + 1.1, 3.6)).toFixed(3);
    } else start.santa = 0;
    if ($('chara').classList.contains('visible') && $('still').hidden && !calm) { busy = true; put($('breath'), `scaleY(${(1 + .0045 * swing(t, 5.2)).toFixed(5)})`); }
    if (!$('window').hidden && $('nextMark').classList.contains('on')) {
      busy = true; if (!start.mark) start.mark = t; const v = swing(t - start.mark, 1);
      put($('nextMark'), `translateY(${(-9 * v).toFixed(2)}px) scale(${(1 + .06 * v).toFixed(4)})`);
    } else start.mark = 0;
    if (gauge && !$('hud').hidden && !$('lovePlate').hidden) { busy = true; drawGauge(dt); }
    return busy;                                      // 動くものがなければ止まる
  }
  const stir = () => { if (!LOOP.has('idle')) LOOP.add('idle', idle); };
  const mark = on => { $('nextMark').classList.toggle('on', on); if (on) stir(); };

  /* ---------- 好感度ゲージの水面 ---------- */
  const HEART = new Path2D('M0 38C-9 28-42 10-42-15-42-40-12-43 0-21 12-43 42-40 42-15 42 10 9 28 0 38Z');
  const WAVE = new Path2D('M-90 0Q-78-6-66 0T-42 0-18 0 6 0 30 0 54 0 78 0 102 0V110H-90Z');
  let gauge = null, pink = null, level = { from: 0, to: 0, t: 1 }, flow = 0;
  function initGauge() {
    const r = QUALITY.touch ? 1.25 : 2, c = $('loveWave'); c.width = 172 * r; c.height = 152 * r;
    gauge = c.getContext('2d'); gauge._r = r;
    pink = gauge.createLinearGradient(0, -3, 0, 110);
    [[0, '#ffd3e8'], [.48, '#ff86bd'], [.52, '#f8609f'], [1, '#ff9fcb']].forEach(([o, k]) => pink.addColorStop(o, k));
  }
  function drawGauge(dt) {
    const g = gauge, r = g._r, s = r * 1.52;
    level.t = Math.min(1, level.t + dt / .9); flow = (flow + dt / 2.6 * 48) % 48;
    const v = level.from + (level.to - level.from) * spring(level.t);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height);
    g.save(); g.setTransform(s, 0, 0, s, 86 * r, 76 * r); g.clip(HEART);
    g.translate(-flow, v); g.fillStyle = pink; g.fill(WAVE); g.restore();
  }

  /* ---------- 背景。表示中と次の場面の分だけを展開しておく ---------- */
  let bgKey = null, base = null, tone = '', bgShown = null, bgTimer = 0, bgNo = 0;
  const actual = k => C.toned[tone]?.[k] || k;
  function build() {
    $('windowArt').innerHTML = windowArt(1640, 236, 'gGlass') + windowArt(1640, 236, 'gNight');
    $('placePlate').innerHTML = `<svg class="art" viewBox="0 0 470 112" style="width:470px;height:112px"><path d="M6 10H410Q440 14 462 54 440 94 410 98H6Q26 54 6 10Z" fill="url(#gGlass)" stroke="#5aa9d6" stroke-width="7"/><path d="M6 10H410Q440 14 462 54 440 94 410 98H6Q26 54 6 10Z" fill="none" stroke="url(#gRim)" stroke-width="4"/><path d="M26 20H404Q424 24 436 48H30Z" fill="url(#gGloss)" opacity=".7"/>${use('gem', 452, 54, 46)}</svg><b id="clock"></b><span id="placeName"></span><i id="sceneNo"></i>`;
    $('lovePlate').innerHTML = `<div class="gauge"><svg class="base" viewBox="-70 -64 140 128"><g transform="scale(1.28)"><use href="#heart" fill="#fff" opacity=".92" stroke="#fff" stroke-width="13"/><use href="#heart" fill="#e4eefb" stroke="#ff8fc6" stroke-width="7"/></g></svg><canvas id="loveWave"></canvas><svg viewBox="-70 -64 140 128"><g transform="scale(1.28)"><use href="#heart" fill="none" stroke="#fff" stroke-width="2.5"/><ellipse cx="-20" cy="-20" rx="11" ry="6.5" fill="#fff" opacity=".9" transform="rotate(-38 -20 -20)"/></g></svg></div><span id="loveText"></span>`;
    initGauge();
    // 終わった演出は画面から外し、描画領域を残さない
    $('banner').addEventListener('animationend', e => { if (e.target === $('banner')) { $('banner').className = ''; $('banner').replaceChildren(); } });
    $('verdict').addEventListener('animationend', () => { $('verdict').className = ''; });
    // ツール
    [['LOG', 'log'], ['HIDE', 'hide'], ['FULL', 'full'], ['OPTION', 'option'], ['TITLE', 'title']].forEach(([t, act]) => {
      const b = el('button', 'tool', `<span>${t}</span>`); b.type = 'button'; b.dataset.act = act;
      b.addEventListener('pointerenter', () => Sound.se('cursor'));
      b.addEventListener('click', e => { e.stopPropagation(); b.blur(); window.GAME.tool(act); });
      $('tools').append(b);
    });
  }
  /* 圧縮データをまとめて読み込む。展開するのはタイトルの分だけ */
  const tonedFace = (t, n) => t ? C.faces[n].src.replace('.webp', `_${t}.webp`) : C.faces[n].src;
  async function preload() {
    const list = [C.logo, C.santa, ...Object.values(C.backgrounds), ...C.faces.map(f => f.src), C.still, C.ink, C.cutImg, C.titleCall.glow, ...FX.files];
    const failed = await ASSETS.fetchAll([...new Set(list)], v => { const p = Math.round(v * 100) + '%'; $('loading').querySelector('.bar i').style.width = p; $('loading').querySelector('.state').textContent = 'Now Loading… ' + p; });
    if (failed.length) return failed;
    FX.mount(); await Promise.all([titleArt(true), background('title', 0)]);
    return failed;
  }
  /* 夜・暗がりの立ち絵は、遊び始めてから裏で読み込む */
  const preloadRest = () => ASSETS.fetchAll(['night', 'dark'].flatMap(t => C.faces.map((f, n) => tonedFace(t, n))));
  async function titleArt(on) {
    const list = [['santaImg', C.santa], ['logoImg', C.logo], ['logoGlow', C.logo]];
    if (on) await Promise.all(list.map(([i, s]) => ASSETS.fill($(i), s))); else list.forEach(([i]) => ASSETS.empty($(i)));
  }
  /* next に次の場所を渡すと、切り替えが終わってから先に展開しておく */
  function background(key, ms = 900, next = null) { base = bgKey = key; return swap(actual(key), ms, next && actual(next)); }
  async function swap(key, ms, ahead) {
    const no = ++bgNo, src = C.backgrounds[key], prevSrc = bgShown;
    const settle = () => {
      for (const k in C.backgrounds) { const s = C.backgrounds[k]; if (s !== bgShown && k !== ahead) ASSETS.release(s); }
      if (ahead) ASSETS.image(C.backgrounds[ahead]);
    };
    const el = await ASSETS.image(src);
    if (no !== bgNo) return;                          // 待っている間に次の切り替えが始まった
    if (src === prevSrc) return settle();
    clearTimeout(bgTimer);
    const prev = [...$('bg').children].find(e => e.dataset.src === prevSrc);
    bgShown = src;
    if (prev) { prev.style.transitionDuration = '0ms'; prev.className = 'under'; }
    $('bg').append(el); el.style.transitionDuration = '0ms'; el.className = 'over'; void el.offsetWidth;
    el.style.transitionDuration = ms + 'ms'; el.classList.add('on');
    if (!ms) { el.className = 'under'; settle(); } else bgTimer = setTimeout(() => { el.className = 'under'; settle(); }, ms + 60);
  }

  /* ---------- 立ち絵。その場面で使う表情だけを展開しておく ---------- */
  let faces = [], faceNo = 0, castTone = null, castNo = 0;
  async function cast(t, list) {
    const no = ++castNo, want = [...new Set([0, ...list])];
    if (t === castTone && want.every(n => faces[n])) return;
    const got = []; await Promise.all(want.map(async n => { got[n] = await ASSETS.image(tonedFace(t, n)); }));
    if (no !== castNo) return;
    const old = faces.filter(Boolean); faces = got; castTone = t; if (!faces[faceNo]) faceNo = 0;
    faces.forEach((i, n) => { const f = C.faces[n]; i.style.transform = `translate(${f.dx * .9}px,${f.dy * .9}px)`; i.className = n === faceNo ? 'on' : ''; });
    $('breath').replaceChildren(...faces.filter(Boolean));
    old.forEach(i => { if (!faces.includes(i)) ASSETS.release(i.dataset.src); });
  }
  function uncast() { castNo++; faces.filter(Boolean).forEach(i => ASSETS.release(i.dataset.src)); faces = []; castTone = null; faceNo = 0; }
  function face(n) {
    if (!faces[n] || n === faceNo) return;
    faces.forEach((f, i) => { f.className = i === faceNo ? 'on prev' : i === n ? 'on' : ''; });
    const old = faces[faceNo], now = faces[n]; faceNo = n;
    // 新しい表情が出きってから古い表情を消す（描画が遅れても透けない）
    const drop = () => { now.removeEventListener('transitionend', drop); if (old !== faces[faceNo]) old.className = ''; };
    now.addEventListener('transitionend', drop); clearTimeout(face.t); face.t = setTimeout(drop, 900);
  }
  function chara(visible, ms = 600) { const c = $('chara'); c.style.transitionDuration = `${ms}ms,450ms`; c.classList.toggle('visible', visible); if (visible) stir(); }
  const aside = on => $('chara').classList.toggle('aside', on);
  /* 部屋の明るさ。ms を渡すと、いまの背景をその場で明るい絵／暗い絵へ切り替える */
  function room({ night = false, dark = false } = {}, ms = null) {
    $('stage').classList.toggle('is-night', night); $('stage').classList.toggle('is-dark', dark);
    tone = night ? 'night' : dark ? 'dark' : '';
    return ms === null || !base ? Promise.resolve() : swap(actual(base), ms);
  }

  /* ---------- HUD ---------- */
  function hud({ time, place, scene = '', love = null, special = false }) {
    const fresh = $('hud').hidden || $('lovePlate').hidden;
    show('hud'); $('clock').textContent = time; $('placeName').textContent = place; $('sceneNo').textContent = scene;
    show('lovePlate', love !== null || special);
    $('lovePlate').classList.toggle('special', special);
    $('loveText').textContent = special ? 'SPECIAL' : '好感度';
    setLove(special ? 100 : love ?? 0, fresh);
  }
  function setLove(v, jump = false) {
    const to = 38 - 78 * v / 100; if (to === level.to && !jump) return;
    level = { from: jump ? to : level.from + (level.to - level.from) * spring(level.t), to, t: jump ? 1 : 0 }; stir();
  }
  function pulseLove(cls) { const p = $('lovePlate'); p.classList.remove('beatUp', 'beatBest', 'beatDown'); void p.offsetWidth; p.classList.add(cls); }
  function banner(no, place, time) {
    const b = $('banner'); b.className = '';
    b.innerHTML = `<svg class="art" viewBox="0 0 1920 190" style="width:1920px;height:190px"><path d="M0 26H1920V164H0Z" fill="url(#gGlass)"/><path d="M0 26H1920M0 164H1920" stroke="url(#gRim)" stroke-width="6"/><g transform="translate(0 167)"><rect width="1920" height="19" fill="url(#lace)"/></g>${use('gem', 560, 95, 62)}${use('gemBlue', 1360, 95, 62)}</svg><i>${no}</i><b>${esc(place)}</b><span>${time}</span>`;
    void b.offsetWidth; b.className = 'go';
  }
  function verdict(kind) { const v = $('verdict'); v.className = ''; void v.offsetWidth; v.className = 'go ' + kind; }

  /* ---------- 会話ウィンドウ ---------- */
  let typing = null, speed = 6;
  function name(who) {
    const n = $('namePlate'); if (n.dataset.who === who) return; n.dataset.who = who;
    const w = 360, mine = who === C.player, unknown = who === '？？？';
    n.innerHTML = jewel(w, 66, mine || unknown ? 'gBlue' : 'gPink', mine || unknown ? 'gemBlue' : 'gem') + `<span>${esc(who)}</span>`;
    n.className = mine || unknown ? 'blue' : '';
  }
  /* 文字送り。残りの文字も透明で配置し、途中で改行位置が動かないようにする */
  function type(text, done) {
    stopType();
    const t = $('text'), a = el('span'), b = el('span', 'ghost'); t.replaceChildren(a, b);
    // 端末のフォントによって行数が増えても枠に収める
    b.textContent = text; t.style.fontSize = '';
    for (let f = parseFloat(getComputedStyle(t).fontSize); t.scrollHeight > t.clientHeight && f > 26;) t.style.fontSize = --f + 'px';
    b.textContent = '';
    const chars = [...text], started = performance.now(), ms = speed >= 10 ? 0 : 74 - speed * 7;
    mark(false);
    const finish = () => { stopType(); a.textContent = text; b.textContent = ''; mark(true); done(); };
    typing = { finish, id: 0 };
    if (!ms) return finish();
    b.textContent = text;
    let at = 0;
    typing.id = setInterval(() => {
      const n = Math.floor((performance.now() - started) / ms);
      if (n >= chars.length) finish(); else if (n !== at) { at = n; a.textContent = chars.slice(0, n).join(''); b.textContent = chars.slice(n).join(''); }
    }, Math.max(16, ms / 2));
  }
  function stopType() { if (typing) clearInterval(typing.id); typing = null; }
  const finishType = () => { if (typing) { typing.finish(); return true; } return false; };
  const dialog = on => { show('window', on); show('tools', on); if (!on) { $('text').textContent = ''; mark(false); } };

  /* ---------- 選択肢 ---------- */
  let cursor = -1;
  function choices(list, single, pick) {
    const box = $('choices'); box.replaceChildren(); cursor = -1; box.className = single ? 'single' : '';
    list.forEach((text, i) => {
      const w = single ? 760 : 900, h = 98, b = el('button', 'choice', `${svg(w, h, `<path d="${notch(-6, -6, w + 12, h + 12, 26)}" fill="#fff" opacity=".5"/><path class="face" d="${notch(0, 0, w, h, 24)}" fill="url(#gChoice)" stroke="#5aa9d6" stroke-width="6"/><path d="${notch(0, 0, w, h, 24)}" fill="none" stroke="url(#gRim)" stroke-width="4"/><path d="M28 7H${w - 28}L${w - 34} 42H34Z" fill="url(#gGloss)" opacity=".8"/><path d="${notch(10, 10, w - 20, h - 20, 20)}" fill="none" stroke="#ffa9d2" stroke-width="1.6"/>${use('gem', w, h / 2, 40)}${single ? use('gem', 0, h / 2, 40) : ''}`)}${single ? '' : `<em><svg viewBox="-50 -50 100 100"><use href="#gemBlue" x="-50" y="-50" width="100" height="100" class="off"/><use href="#gem" x="-50" y="-50" width="100" height="100" class="act"/></svg><b>${i + 1}</b></em>`}<span>${esc(text)}</span>`);
      b.type = 'button'; b.tabIndex = -1; b.style.cssText = `width:${w}px;height:${h}px;animation-delay:${i * 70}ms`;
      b.addEventListener('pointerenter', () => { if (cursor !== i) { select(i); } });
      b.addEventListener('click', e => { e.stopPropagation(); pick(i); });
      box.append(b);
      const s = b.lastElementChild, room = w - (single ? 90 : 160);
      b._fit = () => { if (s.scrollWidth > room) s.style.fontSize = Math.floor(33 * room / s.scrollWidth) + 'px'; };
    });
    show('choices'); [...box.children].forEach(b => b._fit());
  }
  function select(i) { const bs = [...$('choices').children]; cursor = (i + bs.length) % bs.length; bs.forEach((b, n) => b.classList.toggle('sel', n === cursor)); Sound.se('cursor'); }
  function decide(i, then) { [...$('choices').children].forEach((b, n) => b.classList.add(n === i ? 'chosen' : 'lost')); }
  const hideChoices = () => { show('choices', false); $('choices').replaceChildren(); cursor = -1; };

  /* ---------- モーダル ---------- */
  let onClose = null;
  function modal(title, body, w = 1000, close) {
    const m = $('modal'); m.replaceChildren(); onClose = close || null;
    const p = el('div', 'panel'); p.style.width = w + 'px';
    p.append(el('h2', '', `<svg viewBox="-50 -50 100 100"><use href="#gem" x="-50" y="-50" width="100" height="100"/></svg><span>${esc(title)}</span><svg viewBox="-50 -50 100 100"><use href="#gemBlue" x="-50" y="-50" width="100" height="100"/></svg>`), body);
    m.append(p); show('modal');
    const h = p.offsetHeight; p.insertAdjacentHTML('afterbegin', windowArt(w, h, 'gGlass'));
    p.addEventListener('click', e => e.stopPropagation());
  }
  function closeModal() { if ($('modal').hidden) return false; show('modal', false); $('modal').replaceChildren(); const f = onClose; onClose = null; f && f(); return true; }
  const row = (...bs) => { const r = el('div', 'row'); r.append(...bs); return r; };
  function ask(text, yes) {
    const b = el('div', '', `<p class="ask">${esc(text)}</p>`);
    b.append(row(button('はい', 280, 82, 'gPink', () => { closeModal(); yes(); }), button('いいえ', 280, 82, 'gBlue', closeModal, { gem: 'gemBlue' })));
    modal('確認', b, 900);
  }
  function backlog(list) {
    const b = el('div'), s = el('div', 'log');
    s.innerHTML = list.map(l => l.choice ? `<div class="picked"><span>▶ ${esc(l.text)}</span></div>` : `<div class="${l.name === C.heroine ? 'her' : ''}"><b>${esc(l.name)}</b><span>${esc(l.text)}</span></div>`).join('') || '<p class="ask">まだ会話がありません。</p>';
    b.append(s, row(button('とじる', 280, 82, 'gBlue', closeModal, { gem: 'gemBlue' })));
    modal('バックログ', b, 1400); s.scrollTop = s.scrollHeight;
  }
  function options(set, change) {
    const b = el('div', 'opts');
    const slider = (label, key, min, max, fmt) => {
      const r = el('label', '', `<span>${label}</span><input type="range" min="${min}" max="${max}" value="${set[key]}" data-key="${key}"><output>${fmt(set[key])}</output>`), i = r.children[1];
      const paint = () => i.style.setProperty('--p', (i.value - min) / (max - min) * 100 + '%'); paint();
      i.addEventListener('input', () => { r.lastElementChild.textContent = fmt(+i.value); paint(); change(key, +i.value); });
      if (key === 'se') i.addEventListener('change', () => Sound.se('decide'));
      return r;
    };
    const toggle = (label, on, fn) => { const r = el('div', 'tog', `<span>${label}</span>`), k = button(on() ? 'ON' : 'OFF', 200, 66, on() ? 'gPink' : 'gBlue', async () => { await fn(); setTimeout(() => { k.lastElementChild.textContent = on() ? 'ON' : 'OFF'; k.querySelector('.face').setAttribute('fill', `url(#${on() ? 'gPink' : 'gBlue'})`); }, 120); }); r.append(k); return r; };
    const quality = () => {
      const r = el('div', 'qual', '<b>描画品質</b>'), bs = [['auto', '自動'], ['high', '高品質'], ['save', '省電力']].map(([v, t]) => button(t, 186, 60, set.quality === v ? 'gPink' : 'gBlue', () => { change('quality', v); bs.forEach((x, i) => x.querySelector('.face').setAttribute('fill', `url(#${['auto', 'high', 'save'][i] === v ? 'gPink' : 'gBlue'})`)); }));
      r.append(...bs); return r;
    };
    b.append(slider('BGM音量', 'bgm', 0, 100, v => v), slider('SE音量', 'se', 0, 100, v => v),
      slider('テキスト表示速度', 'textSpeed', 1, 10, v => v === 10 ? '一括' : v), quality(),
      row(toggle('ミュート', () => set.mute, () => change('mute', !set.mute)), ...(document.fullscreenEnabled ? [toggle('全画面表示', () => !!document.fullscreenElement, () => fullscreen())] : [])),
      row(button('とじる', 280, 82, 'gBlue', closeModal, { gem: 'gemBlue' })));
    modal('オプション', b, 1120);
  }
  function gallery(unlocked, rec, saved) {
    const b = el('div', 'gal');
    const c = el('button', 'cell ' + (unlocked ? '' : 'locked'), unlocked ? `<img src="${ASSETS.url(C.still)}" alt=""><span>01 / ${C.stillName}</span>` : `<i><svg viewBox="-50 -50 100 100"><use href="#gemBlue" x="-50" y="-50" width="100" height="100"/></svg><b>？？？</b></i><span>01 / ？？？　TRUE ENDで解放</span>`);
    c.type = 'button';
    c.addEventListener('click', e => { e.stopPropagation(); c.blur(); if (!unlocked) return Sound.se('cursor'); Sound.se('still'); const v = el('div', 'viewer', `<img src="${ASSETS.url(C.still)}" alt="">`); v.addEventListener('click', ev => { ev.stopPropagation(); v.remove(); }); $('modal').append(v); });
    const kinds = RECORD.kinds, got = kinds.filter(k => rec.ends[k].count).length, line = (t, v, u) => `<p><span>${t}</span><b>${v}<small>${u}</small></b></p>`;
    const r = el('div', 'records', '<h3>攻略実績</h3>' + line('累計プレイ回数', rec.plays, '回') + line('累計エンディング到達回数', rec.clears, '回') + line('エンディング回収', got, `/ ${kinds.length}`)
      + line('過去最高好感度', rec.clears ? rec.bestLove : '−', '') + line('過去最高PERFECT数', rec.clears ? rec.bestPerfect : '−', rec.clears ? '/ 12' : '')
      + `<table>${kinds.map(k => { const e = rec.ends[k]; return `<tr class="${k}${e.count ? '' : ' none'}"><th>${k} END</th>${e.count ? `<td>${e.count}回</td><td>初回 ${e.first}周目</td>` : '<td colspan="2">未到達</td>'}</tr>`; }).join('')}</table>`
      + (saved ? '' : '<em>この環境では記録が保存されません</em>'));
    b.append(c, r, row(button('とじる', 280, 82, 'gBlue', closeModal, { gem: 'gemBlue' })));
    modal('CGギャラリー', b, 1620);
  }
  function notice(text) {
    const b = el('div', '', `<p class="ask">${esc(text).replace(/\n/g, '<br>')}</p>`);
    b.append(row(button('OK', 280, 82, 'gPink', closeModal))); modal('お知らせ', b, 1160);
  }
  function fullscreen() { if (!document.fullscreenEnabled) return Promise.resolve(); return (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); }

  /* ---------- スチル・エンディング ---------- */
  async function still(on, { badge = false, dim = false } = {}) {
    if (on) await ASSETS.fill($('stillImg'), C.still); else ASSETS.empty($('stillImg'));
    show('still', on); show('unlockBadge', on && badge); $('still').classList.toggle('dim', dim); $('window').classList.toggle('night', on);
  }
  async function ending(kind, d, res, back) {
    const e = $('end'); e.className = ''; e.dataset.kind = kind;
    $('endLabel').textContent = d.label; $('endTitle').textContent = d.title; $('endText').textContent = d.text;
    const cell = (name, v, u, cls = '') => `<div class="${cls}"><dt>${name}</dt><dd>${v}<small>${u}</small></dd></div>`, lap = n => n ? [n, '周目'] : ['−', ''];
    $('endRecord').innerHTML = cell('最終好感度', res.love, '') + cell('PERFECT', res.perfect, '/ 12') + cell('今回のプレイ', ...lap(res.run), 'now') + cell(`初回${kind} END到達`, ...lap(res.first));
    show('inkBox', kind !== 'TRUE');
    if (kind !== 'TRUE') await ASSETS.fill($('inkImg'), C.ink);
    $('endMenu').replaceChildren(button('タイトルへ', 360, 86, kind === 'TRUE' ? 'gPink' : 'gBlue', back, { gem: kind === 'TRUE' ? 'gem' : 'gemBlue' }));
    e.style.setProperty('--ink', (C.inkMs[kind] || 0) + 'ms');
    show('end');
  }
  const endGo = cls => $('end').classList.add(cls);
  /* 白地＋黒インクのカット。1つの部品を使い回し、終わったら画面から外して画像も手放す */
  const cut = {
    ready: () => Promise.all([ASSETS.fill($('cutImg'), C.cutImg), ASSETS.fill($('inkImg'), C.ink)]),
    white(kind, ms) { const c = $('cut'); c.dataset.kind = kind; c.className = ''; show('cut'); c.style.transitionDuration = ms + 'ms'; void c.offsetWidth; c.className = 'on'; },
    ink() { $('cut').classList.add('ink'); },
    fade(ms) { const c = $('cut'); c.style.transitionDuration = ms + 'ms'; c.classList.remove('on'); },
    clear() { $('cut').className = ''; show('cut', false); ASSETS.empty($('cutImg')); }
  };
  const curtain = (on, ms = 600) => { $('curtain').style.transitionDuration = ms + 'ms'; $('curtain').classList.toggle('on', on); };

  /* すべてを初期状態へ */
  function reset() {
    stopType(); hideChoices(); closeModal(); dialog(false); still(false); room(); chara(false, 0); aside(false); face(0);
    ASSETS.empty($('inkImg')); cut.clear(); titleArt(false);
    ['hud', 'end', 'title'].forEach(i => show(i, false));
    $('banner').className = ''; $('verdict').className = ''; $('banner').innerHTML = '';
    $('stage').classList.remove('ui-hidden');
  }

  return {
    $, show, el, button, build, preload, preloadRest, titleArt, cast, uncast, mark, background, face,
    quality() { put($('breath'), 'none'); put($('santaFloat'), 'none'); stir(); }, chara, aside, room, hud, setLove, pulseLove, banner, verdict, name, type, finishType, dialog,
    choices, select, decide, hideChoices, notice, modal, closeModal, ask, backlog, options, gallery, fullscreen, still, ending, endGo, cut, curtain, reset, row,
    setSpeed(v) { speed = v; }, get cursor() { return cursor; }, get modalOpen() { return !$('modal').hidden; }, get faceNo() { return faceNo; }, get bgKey() { return bgKey; }
  };
})();
