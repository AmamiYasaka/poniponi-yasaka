/* 画面表示。進行ロジックは持たず、game.js から呼ばれます。 */
window.UI = (() => {
  const C = window.CONFIG;
  const $ = id => document.getElementById(id);
  const show = (id, on = true) => { $(id).hidden = !on; };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- 画面サイズ：1920×1080 を保ったまま拡大縮小 ---------- */
  const root = document.documentElement;
  root.classList.toggle('touch', matchMedia('(pointer: coarse)').matches);
  root.classList.toggle('no-full', !document.fullscreenEnabled);
  document.querySelector('#rotate button').addEventListener('click', () => document.getElementById('rotate').classList.add('skip'));
  function fit() {
    const k = Math.min(innerWidth / 1920, innerHeight / 1080);
    $('stage').style.transform = `translate(${(innerWidth - 1920 * k) / 2}px,${(innerHeight - 1080 * k) / 2}px) scale(${k})`;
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

  /* ---------- 背景・立ち絵（すべて常駐させ、切り替え時のちらつきを防ぐ） ---------- */
  const bgs = {}, faces = [];
  let bgKey = null, faceNo = 0, bgTimer = 0;
  function build() {
    for (const k in C.backgrounds) { const i = new Image(); i.src = C.backgrounds[k]; i.alt = ''; $('bg').append(i); bgs[k] = i; }
    C.faces.forEach((f, n) => { const i = new Image(); i.src = f.src; i.alt = ''; i.style.transform = `translate(${f.dx * .9}px,${f.dy * .9}px)`; $('breath').append(i); faces[n] = i; });
    faces[0].classList.add('on');
    $('stillImg').src = C.still; $('inkImg').src = C.ink;
    $('windowArt').innerHTML = windowArt(1640, 236, 'gGlass') + windowArt(1640, 236, 'gNight');
    $('placePlate').innerHTML = `<svg class="art" viewBox="0 0 470 112" style="width:470px;height:112px"><path d="M6 10H410Q440 14 462 54 440 94 410 98H6Q26 54 6 10Z" fill="url(#gGlass)" stroke="#5aa9d6" stroke-width="7"/><path d="M6 10H410Q440 14 462 54 440 94 410 98H6Q26 54 6 10Z" fill="none" stroke="url(#gRim)" stroke-width="4"/><path d="M26 20H404Q424 24 436 48H30Z" fill="url(#gGloss)" opacity=".7"/>${use('gem', 452, 54, 46)}</svg><b id="clock"></b><span id="placeName"></span><i id="sceneNo"></i>`;
    $('lovePlate').innerHTML = `<svg viewBox="-70 -64 140 128"><defs><clipPath id="loveClip"><use href="#heart"/></clipPath></defs><g transform="scale(1.28)"><use href="#heart" fill="#fff" opacity=".92" stroke="#fff" stroke-width="13"/><use href="#heart" fill="#e4eefb" stroke="#ff8fc6" stroke-width="7"/><g clip-path="url(#loveClip)"><g id="loveLevel"><path id="loveWave" d="M-90 0Q-78-6-66 0T-42 0-18 0 6 0 30 0 54 0 78 0 102 0V110H-90Z" fill="url(#gPink)"/></g></g><use href="#heart" fill="none" stroke="#fff" stroke-width="2.5"/><ellipse cx="-20" cy="-20" rx="11" ry="6.5" fill="#fff" opacity=".9" transform="rotate(-38 -20 -20)"/></g></svg><span id="loveText"></span>`;
    // ツール
    [['LOG', 'log'], ['HIDE', 'hide'], ['FULL', 'full'], ['OPTION', 'option'], ['TITLE', 'title']].forEach(([t, act]) => {
      const b = el('button', 'tool', `<span>${t}</span>`); b.type = 'button'; b.dataset.act = act;
      b.addEventListener('pointerenter', () => Sound.se('cursor'));
      b.addEventListener('click', e => { e.stopPropagation(); b.blur(); window.GAME.tool(act); });
      $('tools').append(b);
    });
  }
  /* 通信が途切れたときは2回まで読み直す */
  async function decode(i, left = 2) {
    try { await i.decode(); } catch (e) {
      if (!left) throw e;
      await new Promise(r => setTimeout(r, 800)); const s = i.getAttribute('src'); i.removeAttribute('src'); i.src = s;
      return decode(i, left - 1);
    }
  }
  function preload() {
    const list = [...document.images];
    let n = 0; const failed = [];
    return Promise.all(list.map(i => decode(i).catch(() => failed.push(i.getAttribute('src'))).then(() => { n++; const p = Math.round(n / list.length * 100) + '%'; $('loading').querySelector('.bar i').style.width = p; $('loading').querySelector('.state').textContent = 'Now Loading… ' + p; }))).then(() => failed);
  }
  function background(key, ms = 900) {
    if (key === bgKey) return;
    const next = bgs[key], prev = bgs[bgKey]; bgKey = key;
    clearTimeout(bgTimer);
    for (const k in bgs) if (bgs[k] !== next && bgs[k] !== prev) bgs[k].className = '';
    if (prev) { prev.style.transitionDuration = '0ms'; prev.className = 'under'; }
    next.style.transitionDuration = '0ms'; next.className = 'over'; void next.offsetWidth;
    next.style.transitionDuration = ms + 'ms'; next.classList.add('on');
    bgTimer = setTimeout(() => { if (prev) prev.className = ''; next.className = 'over on'; }, ms + 60);
  }
  function face(n) {
    if (!faces[n] || n === faceNo) return;
    faces.forEach((f, i) => { f.className = i === faceNo ? 'on prev' : i === n ? 'on' : ''; });
    const old = faces[faceNo], now = faces[n]; faceNo = n;
    // 新しい表情が出きってから古い表情を消す（描画が遅れても透けない）
    const drop = () => { now.removeEventListener('transitionend', drop); if (old !== faces[faceNo]) old.className = ''; };
    now.addEventListener('transitionend', drop); clearTimeout(face.t); face.t = setTimeout(drop, 900);
  }
  function chara(visible, ms = 600) { const c = $('chara'); c.style.transitionDuration = `${ms}ms,450ms`; c.classList.toggle('visible', visible); }
  const aside = on => $('chara').classList.toggle('aside', on);
  function room({ night = false, dark = false } = {}) { $('stage').classList.toggle('is-night', night); $('stage').classList.toggle('is-dark', dark); }

  /* ---------- HUD ---------- */
  function hud({ time, place, scene = '', love = null, special = false }) {
    show('hud'); $('clock').textContent = time; $('placeName').textContent = place; $('sceneNo').textContent = scene;
    show('lovePlate', love !== null || special);
    $('lovePlate').classList.toggle('special', special);
    $('loveText').textContent = special ? 'SPECIAL' : '好感度';
    setLove(special ? 100 : love ?? 0);
  }
  function setLove(v) { $('loveLevel').style.transform = `translateY(${38 - 78 * v / 100}px)`; }
  function pulseLove(cls) { const p = $('lovePlate'); p.classList.remove('beatUp', 'beatBest', 'beatDown'); void p.offsetWidth; p.classList.add(cls); }
  function banner(no, place, time) {
    const b = $('banner'); b.className = '';
    b.innerHTML = `<svg class="art" viewBox="0 0 1920 190" style="width:1920px;height:190px"><path d="M0 26H1920V164H0Z" fill="url(#gGlass)"/><path d="M0 26H1920M0 164H1920" stroke="url(#gRim)" stroke-width="6"/><g transform="translate(0 167)"><rect width="1920" height="19" fill="url(#lace)"/></g>${use('gem', 560, 95, 62)}${use('gemBlue', 1360, 95, 62)}</svg><i>${no}</i><b>${esc(place)}</b><span>${time}</span>`;
    void b.offsetWidth; b.className = 'go';
  }
  const VERDICT = { perfect: 'PERFECT!!', up: 'LOVE UP', down: 'LOVE DOWN' };
  function verdict(kind) {
    const v = $('verdict'); v.className = '';
    v.innerHTML = `<svg viewBox="0 0 1100 220"><text class="o" x="550" y="150">${VERDICT[kind]}</text><text class="w" x="550" y="150">${VERDICT[kind]}</text><text class="i" x="550" y="150">${VERDICT[kind]}</text></svg>`;
    void v.offsetWidth; v.className = 'go ' + kind;
  }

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
    $('nextMark').classList.remove('on');
    const finish = () => { stopType(); a.textContent = text; b.textContent = ''; $('nextMark').classList.add('on'); done(); };
    typing = { finish, id: 0 };
    if (!ms) return finish();
    b.textContent = text;
    typing.id = setInterval(() => {
      const n = Math.floor((performance.now() - started) / ms);
      if (n >= chars.length) finish(); else { a.textContent = chars.slice(0, n).join(''); b.textContent = chars.slice(n).join(''); }
    }, 16);
  }
  function stopType() { if (typing) clearInterval(typing.id); typing = null; }
  const finishType = () => { if (typing) { typing.finish(); return true; } return false; };
  const dialog = on => { show('window', on); show('tools', on); if (!on) { $('text').textContent = ''; $('nextMark').classList.remove('on'); } };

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
    b.append(slider('BGM音量', 'bgm', 0, 100, v => v), slider('SE音量', 'se', 0, 100, v => v),
      slider('テキスト表示速度', 'textSpeed', 1, 10, v => v === 10 ? '一括' : v),
      row(toggle('ミュート', () => set.mute, () => change('mute', !set.mute)), ...(document.fullscreenEnabled ? [toggle('全画面表示', () => !!document.fullscreenElement, () => fullscreen())] : [])),
      row(button('とじる', 280, 82, 'gBlue', closeModal, { gem: 'gemBlue' })));
    modal('オプション', b, 1120);
  }
  function gallery(unlocked) {
    const b = el('div', 'gal');
    const c = el('button', 'cell ' + (unlocked ? '' : 'locked'), unlocked ? `<img src="${C.still}" alt=""><span>01 / ${C.stillName}</span>` : `<i><svg viewBox="-50 -50 100 100"><use href="#gemBlue" x="-50" y="-50" width="100" height="100"/></svg><b>？？？</b></i><span>01 / ？？？　TRUE ENDで解放</span>`);
    c.type = 'button';
    c.addEventListener('click', e => { e.stopPropagation(); c.blur(); if (!unlocked) return Sound.se('cursor'); Sound.se('still'); const v = el('div', 'viewer', `<img src="${C.still}" alt="">`); v.addEventListener('click', ev => { ev.stopPropagation(); v.remove(); }); $('modal').append(v); });
    b.append(c, row(button('とじる', 280, 82, 'gBlue', closeModal, { gem: 'gemBlue' })));
    modal('CGギャラリー', b, 1160);
  }
  function fullscreen() { if (!document.fullscreenEnabled) return Promise.resolve(); return (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); }

  /* ---------- スチル・エンディング ---------- */
  function still(on, { badge = false, dim = false } = {}) { show('still', on); show('unlockBadge', on && badge); $('still').classList.toggle('dim', dim); $('window').classList.toggle('night', on); }
  function ending(kind, d, back) {
    const e = $('end'); e.className = ''; e.dataset.kind = kind;
    $('endLabel').textContent = d.label; $('endTitle').textContent = d.title; $('endText').textContent = d.text;
    show('inkBox', kind !== 'TRUE');
    $('endMenu').replaceChildren(button('タイトルへ', 360, 86, kind === 'TRUE' ? 'gPink' : 'gBlue', back, { gem: kind === 'TRUE' ? 'gem' : 'gemBlue' }));
    e.style.setProperty('--ink', (C.inkMs[kind] || 0) + 'ms');
    show('end');
  }
  const endGo = cls => $('end').classList.add(cls);
  const curtain = (on, ms = 600) => { $('curtain').style.transitionDuration = ms + 'ms'; $('curtain').classList.toggle('on', on); };

  /* すべてを初期状態へ */
  function reset() {
    stopType(); hideChoices(); closeModal(); dialog(false); still(false); room(); chara(false, 0); aside(false); face(0);
    ['hud', 'end', 'title'].forEach(i => show(i, false));
    $('banner').className = ''; $('verdict').className = ''; $('verdict').innerHTML = ''; $('banner').innerHTML = '';
    $('stage').classList.remove('ui-hidden');
  }

  return {
    $, show, el, button, build, preload, background, face, chara, aside, room, hud, setLove, pulseLove, banner, verdict, name, type, finishType, dialog,
    choices, select, decide, hideChoices, modal, closeModal, ask, backlog, options, gallery, fullscreen, still, ending, endGo, curtain, reset, row,
    setSpeed(v) { speed = v; }, get cursor() { return cursor; }, get modalOpen() { return !$('modal').hidden; }, get faceNo() { return faceNo; }, get bgKey() { return bgKey; }
  };
})();
