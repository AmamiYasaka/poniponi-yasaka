/* 雪・光の粒・ハートの演出。発光は最初に一度だけ描いて使い回します。
   何も描いていないキャンバスは画面から外し、メモリと合成の負荷をなくします。 */
window.FX = (() => {
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  const air = document.getElementById('air').getContext('2d');   // 立ち絵の後ろ
  const top = document.getElementById('fx').getContext('2d');    // 最前面
  let Q = 0;
  function quality() {
    const { res, ambient: n } = QUALITY.now;
    if (Q !== res) { Q = res; for (const g of [air, top]) { g.canvas.width = 1920 * Q; g.canvas.height = 1080 * Q; g.setTransform(Q, 0, 0, Q, 0, 0); } }
    if (n !== density) { density = n; const m = mode; mode = ''; ambient(m); }
  }
  let density = 1;
  const shown = new Map([[air, false], [top, false]]);
  for (const g of [air, top]) g.canvas.style.display = 'none';
  function begin(g, use) {
    if (use || shown.get(g)) g.clearRect(0, 0, 1920, 1080);
    if (use !== shown.get(g)) { shown.set(g, use); g.canvas.style.display = use ? '' : 'none'; }
  }
  const HEART = new Path2D('M0 38C-9 28-42 10-42-15-42-40-12-43 0-21 12-43 42-40 42-15 42 10 9 28 0 38Z');

  function sprite(size, draw) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'), paint = () => { g.setTransform(1, 0, 0, 1, size / 2, size / 2); draw(g, size); };
    c.addEventListener('contextrestored', paint);   // 端末が描画データを破棄した場合に描き直す
    paint(); return c;
  }
  function heartSprite(glow, fillA, fillB, line = '#fff', blur = 26, zoom = 1) {
    return sprite(200 * zoom, g => {
      g.scale(zoom, zoom); blur *= zoom;
      g.lineJoin = 'round';
      g.shadowColor = glow; g.shadowBlur = blur;
      const f = g.createLinearGradient(0, -40, 0, 40); f.addColorStop(0, fillA); f.addColorStop(1, fillB);
      g.fillStyle = f; g.fill(HEART);
      g.strokeStyle = glow; g.lineWidth = 9; g.stroke(HEART); g.stroke(HEART);
      g.shadowBlur = 5 * zoom; g.strokeStyle = line; g.lineWidth = 3.4; g.stroke(HEART);
      g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.75)';
      g.beginPath(); g.ellipse(-22, -21, 9, 5.5, -0.7, 0, TAU); g.fill();
    });
  }
  const starSprite = color => sprite(80, g => {
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 38); r.addColorStop(0, color); r.addColorStop(1, color + '00');
    g.globalAlpha = .55; g.fillStyle = r; g.fillRect(-40, -40, 80, 80); g.globalAlpha = 1;
    g.fillStyle = '#fff'; g.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? 4.2 : 36; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    g.fill();
  });
  const dot = (core, edge) => sprite(64, g => {
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 31); r.addColorStop(0, core); r.addColorStop(.35, edge); r.addColorStop(1, edge.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = r; g.fillRect(-32, -32, 64, 64);
  });
  const SP = {
    pink: heartSprite('#ff4fb0', 'rgba(255,190,228,.85)', 'rgba(255,70,160,.55)'),
    cyan: heartSprite('#35d3ff', 'rgba(205,247,255,.85)', 'rgba(70,190,255,.5)'),
    neonPink: heartSprite('#ff3fae', 'rgba(255,90,180,.10)', 'rgba(255,90,180,.22)', '#fff0fa', 34),
    neonCyan: heartSprite('#2fd0ff', 'rgba(80,210,255,.10)', 'rgba(80,210,255,.22)', '#f0fdff', 34),
    bigPink: heartSprite('#ff3fae', 'rgba(255,90,180,.04)', 'rgba(255,90,180,.16)', '#fff0fa', 30, 4),
    bigCyan: heartSprite('#2fd0ff', 'rgba(80,210,255,.04)', 'rgba(80,210,255,.16)', '#f0fdff', 30, 4),
    soft: heartSprite('#ff9ccc', 'rgba(255,225,240,.9)', 'rgba(255,160,205,.75)', '#fff', 16),
    sad: heartSprite('#5f7196', 'rgba(170,185,212,.85)', 'rgba(88,104,142,.8)', '#cfd8ea', 10),
    gold: starSprite('#ffe28a'), ice: starSprite('#9ceaff'), rose: starSprite('#ff9fd6'),
    snow: dot('rgba(255,255,255,1)', 'rgba(255,255,255,.75)'),
    warm: dot('rgba(255,250,225,1)', 'rgba(255,220,150,.5)'), pinkDot: dot('rgba(255,245,252,1)', 'rgba(255,170,215,.5)')
  };

  /* ---------- 常時の空気感 ---------- */
  let mode = 'none', back = [], front = [];
  const flake = (far) => ({ s: SP.snow, x: rnd(0, 1920), y: rnd(-1080, 1080), r: far ? rnd(5, 12) : rnd(11, 24), vy: far ? rnd(26, 52) : rnd(55, 95), sw: rnd(10, 34), ph: rnd(0, TAU), w: rnd(.3, .9), a: far ? rnd(.45, .9) : rnd(.35, .7) });
  const mote = s => ({ s, x: rnd(0, 1920), y: rnd(0, 1080), r: rnd(6, 16), vy: rnd(-16, -6), sw: rnd(8, 26), ph: rnd(0, TAU), w: rnd(.4, 1.1), a: rnd(.25, .6), tw: 1 });
  const make = (n, f) => Array.from({ length: Math.ceil(n * density) }, f);
  function ambient(m) {
    if (m === mode) return; mode = m; back = []; front = []; festive(0);
    if (m === 'title') { back = [...make(90, () => flake(true)), ...make(16, () => mote(pick([SP.warm, SP.pinkDot])))]; front = [...make(14, () => flake(false)), ...make(9, () => ({ ...mote(pick([SP.gold, SP.rose])), r: rnd(14, 30), a: rnd(.4, .8) }))]; }
    else if (m === 'snow') back = make(60, () => flake(true));
    else if (m === 'dust') back = make(20, () => mote(SP.warm));
    else if (m === 'love') { back = []; front = [...make(20, () => ({ ...mote(pick([SP.soft, SP.pink])), r: rnd(26, 74), vy: rnd(-62, -28), a: rnd(.35, .75), tw: 0 })), ...make(22, () => ({ ...mote(pick([SP.gold, SP.rose])), r: rnd(12, 34) }))]; }
    else if (m === 'calm') front = make(16, () => ({ ...mote(SP.ice), r: rnd(10, 24) }));
    wake();
  }
  /* タイトルコール中だけ粒子を足して明るくする（b=0〜1）。0に戻ると足した分を手放す */
  let extra = null, glow = 0;
  function festive(b) {
    glow = mode === 'title' ? b : 0;
    if (!glow) { extra = null; return; }
    const n = QUALITY.touch ? .32 : .45;
    extra ??= { back: make(106 * n, () => flake(true)), front: [...make(14 * n, () => flake(false)), ...make(9 * n, () => ({ ...mote(pick([SP.gold, SP.rose, SP.ice])), r: rnd(16, 34), a: rnd(.6, .9), w: rnd(1.2, 2.2) }))] };
  }
  function drawAir(g, list, t, dt, k = 1) {
    for (const p of list) {
      p.y += p.vy * dt;
      if (p.y > 1120) { p.y = -40; p.x = rnd(0, 1920); } else if (p.y < -90) { p.y = 1150; p.x = rnd(0, 1920); }
      g.globalAlpha = Math.min(1, k * (p.tw ? p.a * (.55 + .45 * Math.sin(t * p.w * 2 + p.ph)) : p.a));
      g.drawImage(p.s, p.x + Math.sin(t * p.w + p.ph) * p.sw - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
  }

  /* ---------- 一時的な粒子 ---------- */
  const parts = [], pool = [];
  const BASE = { vx: 0, vy: 0, g: 0, drag: 0, rot: 0, vr: 0, sway: 0, a: 1, grow: .16, delay: 0, back: false, shrink: 0, expand: 0, twinkle: 0 };
  const add = p => { const o = Object.assign(pool.pop() || {}, BASE, p); o.t = -o.delay; o.ph = rnd(0, TAU); parts.push(o); };
  function sweep() {
    let n = 0;
    for (const p of parts) { if (p.t < p.life) parts[n++] = p; else pool.push(p); }
    parts.length = n;
  }
  function drawParts(dt) {
    for (const p of parts) {
      const g = p.back ? air : top;
      p.t += dt; if (p.t < 0) continue;
      const k = p.t / p.life, d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vy = p.vy * d + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const inn = Math.min(1, k / p.grow), pop = inn < 1 ? 1.18 * Math.sin(inn * Math.PI / 2) : 1 + .18 * Math.max(0, 1 - (k - p.grow) * 8);
      const s = p.size * pop * (p.shrink ? 1 - k * p.shrink : 1) * (p.expand ? 1 + k * p.expand : 1);
      const tw = p.twinkle ? .55 + .45 * Math.sin(p.t * 14 + p.ph) : 1;
      g.globalAlpha = Math.max(0, p.a * tw * (k > .6 ? (1 - k) / .4 : 1));
      g.setTransform(Q, 0, 0, Q, (p.x + Math.sin(p.t * 2.2 + p.ph) * p.sway) * Q, p.y * Q); g.rotate(p.rot);
      g.drawImage(p.s, -s / 2, -s / 2, s, s);
    }
    for (const g of [air, top]) { g.setTransform(Q, 0, 0, Q, 0, 0); g.globalAlpha = 1; }
  }

  function frame(dt, t) {
    sweep();
    let b = back.length > 0, f = front.length > 0;
    for (const p of parts) if (p.back) b = true; else f = true;
    begin(air, b); begin(top, f);
    if (!b && !f) return false;                     // 描くものがなければループから外れる
    const lit = 1 + .4 * glow;
    if (back.length) { drawAir(air, back, t, dt, lit); if (extra) drawAir(air, extra.back, t, dt, lit * glow); air.globalAlpha = 1; }
    if (front.length) { drawAir(top, front, t, dt, lit); if (extra) drawAir(top, extra.front, t, dt, lit * glow); top.globalAlpha = 1; }
    if (parts.length) drawParts(dt);
  }
  const wake = () => LOOP.add('fx', frame);

  /* 演出用の画像。スマホでは画面に合った大きさの素材を使う */
  const DIR = 'assets/effects/', ART = { rays: QUALITY.touch ? 'rays_1024' : 'rays_2048', flash: 'flash', frame: 'neon_frame', glowUp: 'glow_up', glowDown: 'glow_down', vPerfect: 'verdict_perfect', vUp: 'verdict_up', vDown: 'verdict_down' };
  const files = Object.values(ART).map(n => `${DIR}${n}.webp`);
  const mount = () => { for (const k in ART) ASSETS.fill(document.getElementById(k), `${DIR}${ART[k]}.webp`); };
  /* 選択肢を出している間に展開を済ませ、選んだ瞬間に処理が集中しないようにする */
  const prepare = () => { for (const k in ART) document.getElementById(k).decode?.().catch(() => {}); };
  /* 初回だけ描画が引っかからないよう、読み込み中に粒子の素材を一度描いておく */
  function warm() { for (const g of [air, top]) { g.globalAlpha = .004; for (const k in SP) g.drawImage(SP[k], 0, 0, 300, 300); g.globalAlpha = 1; } }

  /* ---------- 好感度演出 ---------- */
  const burst = document.getElementById('burst');
  function flash(cls, ms) { burst.className = ''; void burst.offsetWidth; burst.className = cls; clearTimeout(flash.t); flash.t = setTimeout(() => { burst.className = ''; }, ms); }
  const side = () => Math.random() < .5 ? rnd(60, 620) : rnd(1300, 1860);

  function perfect() {
    flash('perfect', 2600);
    // 中央から広がる大きなネオンハート
    [[SP.bigPink, 900, 0, 1.5], [SP.bigCyan, 720, .16, 1.9], [SP.bigPink, 560, .34, 2.3]].forEach(([s, size, delay, expand]) =>
      add({ s, back: true, x: 960, y: 430, size, delay, expand, life: 1.25, a: .85, grow: .12 }));
    // 大小のハートがふわふわ昇る
    for (let i = 0; i < 46; i++) add({ s: pick([SP.pink, SP.cyan, SP.neonPink, SP.neonCyan, SP.pink]), x: side(), y: rnd(620, 1150), size: i % 4 ? rnd(60, 130) : rnd(170, 290), vy: rnd(-330, -170), drag: .12, sway: rnd(14, 44), rot: rnd(-.35, .35), vr: rnd(-.3, .3), delay: rnd(0, .9), life: rnd(2.2, 3.4), a: .95 });
    // 弾ける光
    for (let i = 0; i < 70; i++) { const a = rnd(0, TAU), v = rnd(320, 1050); add({ s: pick([SP.gold, SP.ice, SP.rose]), x: 960, y: 430, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8, drag: 1.5, g: 60, size: rnd(22, 72), vr: rnd(-2, 2), life: rnd(1.1, 2.3), twinkle: 1, delay: rnd(0, .18) }); }
    for (let i = 0; i < 34; i++) add({ s: pick([SP.gold, SP.rose, SP.ice]), x: rnd(40, 1880), y: rnd(60, 900), vy: rnd(-50, -10), size: rnd(26, 84), life: rnd(.7, 1.5), delay: rnd(.3, 1.8), twinkle: 1 });
    wake();
  }
  function up() {
    flash('up', 1200);
    for (let i = 0; i < 9; i++) add({ s: SP.soft, x: i % 2 ? rnd(1270, 1520) : rnd(400, 650), y: rnd(480, 740), size: rnd(52, 104), vy: rnd(-150, -80), sway: rnd(8, 22), rot: rnd(-.25, .25), delay: rnd(0, .45), life: rnd(1.4, 2), a: .92 });
    for (let i = 0; i < 8; i++) add({ s: SP.rose, x: rnd(420, 1500), y: rnd(300, 720), size: rnd(18, 40), life: rnd(.7, 1.2), delay: rnd(0, .6), twinkle: 1 });
    wake();
  }
  function down() {
    flash('down', 1300);
    for (let i = 0; i < 7; i++) add({ s: SP.sad, x: i % 2 ? rnd(1280, 1540) : rnd(380, 640), y: rnd(230, 430), size: rnd(58, 112), vy: rnd(10, 50), g: rnd(170, 280), sway: 6, rot: rnd(-.3, .3), vr: rnd(-.9, .9), shrink: .65, delay: rnd(0, .35), life: rnd(1.2, 1.7), a: .9 });
    wake();
  }
  function clear() { pool.push(...parts); parts.length = 0; clearTimeout(flash.t); burst.className = ''; }
  quality();

  return { files, mount, prepare, quality, warm, ambient, festive, get air() { return { base: back.length + front.length, extra: extra ? extra.back.length + extra.front.length : 0 }; }, perfect, up, down, clear, get count() { return parts.length; }, get mode() { return mode; } };
})();
