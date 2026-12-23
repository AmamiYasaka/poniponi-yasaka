/* 進行と判定。判定は Ver.0.8 と同一（data/config.js の rules）。 */
window.GAME = (() => {
  const C = window.CONFIG, S = window.SCENARIO, R = C.rules, HER = C.heroine, ME = C.player;
  // 同じサイトに置いた既存版の保存データは読むだけにし、書き込みは専用のキーで行う
  const KEY_SET = 'poniponi_opt_settings_v1' + RECORD.suffix, KEY_CG = 'poniponi_opt_cg_v1' + RECORD.suffix, OLD_SET = 'poniponi_settings_v1', OLD_CG = 'poniponi_cg_v1';
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 保存できなくても続行 */ } };

  const settings = { ...C.defaults, ...load(KEY_SET, load(OLD_SET, {})) };
  let unlocked = load(KEY_CG, load(OLD_CG, false)) === true;
  const fresh = () => ({ scene: -1, love: R.startLove, fun: 0, last: -1, picks: [], ending: null, step: 0, jumped: false, run: 0, perfects: 0 });
  let st = fresh(), log = [], phase = 'loading';

  /* ---------- 判定 ---------- */
  function judge(s) {
    if (s.love >= R.trueLove && s.fun >= R.trueFun && s.last === R.trueLastChoice) return 'TRUE';
    return s.love >= R.goodLove ? 'GOOD' : s.love >= R.normalLove ? 'NORMAL' : 'BAD';
  }
  const isPerfect = (scene, j) => { const l = scene.choices.map(c => c.love); return l[j] > 0 && l[j] === Math.max(...l); };

  /* ---------- 中断できる待ち合わせ。タイトルへ戻ると古い処理は二度と再開しない ---------- */
  let epoch = 0;
  const guard = p => { const e = epoch; return new Promise(r => p.then(v => { if (e === epoch) r(v); })); };
  const wait = ms => guard(new Promise(r => setTimeout(r, ms)));

  let onAdvance = null, readyAt = 0, lastInput = 0;
  function say(who, text, { click = true, quiet = false } = {}) {
    UI.dialog(true); UI.name(who); if (!quiet) log.push({ name: who, text });
    phase = 'typing';
    return guard(new Promise(done => UI.type(text, () => {
      if (!click) { phase = 'busy'; return done(); }
      phase = 'wait'; readyAt = performance.now() + 200; onAdvance = done;
    })));
  }
  const click = () => guard(new Promise(done => { phase = 'wait'; readyAt = performance.now() + 200; UI.mark(true); onAdvance = done; }));
  function advance() {
    const now = performance.now();
    if (UI.$('stage').classList.contains('ui-hidden')) { hideUI(false); return; }
    if (now - lastInput < 120) return; lastInput = now;
    if (phase === 'typing') { UI.finishType(); readyAt = now + 380; return; }   // 全文表示の直後は少し待つ
    if (phase !== 'wait' || now < readyAt || !onAdvance) return;
    const f = onAdvance; onAdvance = null; phase = 'busy'; Sound.se('advance'); f();
  }

  let onPick = null, pickAt = 0;
  function choose(list, single = false) {
    phase = 'choice'; UI.mark(false); UI.aside(!single); FX.prepare();
    pickAt = performance.now() + 450;
    return guard(new Promise(done => { onPick = done; UI.choices(list, single, pick); })).then(async j => {
      log.push({ choice: true, text: list[j] });
      await wait(420); UI.hideChoices(); UI.aside(false); return j;
    });
  }
  function pick(j) {
    if (phase !== 'choice' || !onPick || performance.now() < pickAt || UI.modalOpen || j < 0 || j >= UI.$('choices').children.length) return;
    if (UI.$('stage').classList.contains('ui-hidden')) return hideUI(false);
    const f = onPick; onPick = null; phase = 'busy'; Sound.se('decide'); UI.decide(j); f(j);
  }

  async function fade(fn) {
    phase = 'busy'; UI.curtain(true, 600); await wait(640);
    await fn(); UI.curtain(false, 700); await wait(520);
  }

  /* ---------- 共通デート（全12シーン） ---------- */
  const ALL = C.faces.map((f, n) => n);
  async function playDate(from = 0) {
    await guard(UI.cast('', ALL));
    for (let i = from; i < S.scenes.length; i++) await playScene(i);
    st.ending = judge(st);
    await playRoute(st.ending);
  }
  async function playScene(i) {
    const s = S.scenes[i], p = C.places[s.place];
    st.scene = i; phase = 'busy';
    Sound.bgm(i + 1 >= C.nightFromScene ? 'night' : 'day', 2200);
    UI.dialog(false); Sound.whoosh();
    const ahead = S.scenes[i + 1];
    await guard(UI.background(p.bg, 900, ahead && C.places[ahead.place].bg));
    FX.ambient(p.air); UI.face(0); UI.chara(true, 700);
    UI.hud({ time: s.time, place: s.place, scene: `${i + 1} / ${S.scenes.length}`, love: st.love });
    UI.banner(`SCENE ${String(i + 1).padStart(2, '0')}`, s.place, s.time);
    dev(); await wait(1450);
    await say(ME, s.intro);
    await say(HER, s.line);
    const j = await choose(s.choices.map(c => c.text)), c = s.choices[j];
    st.love = Math.max(R.minLove, Math.min(R.maxLove, st.love + c.love));
    st.fun += c.fun; st.last = j; st.picks.push(j);
    UI.face(c.face); UI.setLove(st.love);
    const kind = isPerfect(s, j) ? 'perfect' : c.love > 0 ? 'up' : c.love < 0 ? 'down' : null;
    if (kind === 'perfect') st.perfects++;
    if (kind) react(kind);
    dev();
    await say(HER, c.reply);
  }
  function react(kind) {
    FX[kind](); UI.verdict(kind);
    UI.pulseLove({ perfect: 'beatBest', up: 'beatUp', down: 'beatDown' }[kind]);
    Sound.se({ perfect: 'perfect', up: 'loveUp', down: 'loveDown' }[kind]);
  }

  /* ---------- エンディング専用ルート ---------- */
  async function playRoute(kind) {
    st.ending = kind; const list = S.routes[kind], bright = kind === 'TRUE';
    for (let n = 0; n < list.length; n++) {
      const r = list[n], home = r.place === '自宅', arrive = !!r.reveal, prev = list[n - 1];
      st.step = n;
      const setup = async () => {
        const p = C.places[r.place], night = r.place === '駅前', dark = home && (arrive || kind === 'BAD'), tone = night ? 'night' : dark && kind === 'BAD' ? 'dark' : '';
        UI.dialog(false); UI.room({ night, dark });
        await guard(Promise.all([UI.background(p.bg, 0), UI.cast(tone, tone ? list.map(x => x.face) : ALL)]));
        FX.ambient(p.air);
        UI.face(bright ? 4 : 0); UI.chara(!arrive, 0);
        UI.hud({ time: r.time, place: r.place, special: bright });
      };
      dev();
      if (!prev || prev.place !== r.place || bright) {
        await fade(async () => {
          UI.dialog(false);
          if (bright) Sound.bgm('true', 2200);
          if (arrive) { Sound.stopBgm(700); await wait(600); await setup(); Sound.se('door'); await wait(1000); }
          else { await setup(); if (n === 0 || prev.place !== r.place) Sound.whoosh(); await wait(200); }
        });
      } else await setup();

      await say(ME, r.intro);
      if (arrive) await reveal(kind, r);
      for (let k = 0; k < r.lines.length; k++) { UI.face(k === 0 ? 0 : r.face); await say(HER, r.lines[k]); }
      await choose([r.choice], true);
      UI.face(r.face);
      if (bright) { FX.perfect(); UI.pulseLove('beatBest'); Sound.se('perfect'); }
      await say(HER, r.reply);
    }
    await finale(kind);
  }

  async function reveal(kind, r) {
    await choose([r.reveal], true);
    phase = 'busy';
    if (kind === 'BAD') {                       // 照明はつかない。声が先、姿はあとから
      UI.dialog(false); await wait(700);
      await say('？？？', r.whisper, { click: false });
      UI.mark(false);
      await wait(700); UI.face(r.face); UI.chara(true, 2800);
      await wait(2000); await click();
      return;
    }
    UI.dialog(false); Sound.se('lightSwitch'); await wait(90);
    UI.room({ dark: false }, 700); await wait(900);  // 部屋が明るくなってから姿を見せる
    UI.face(0); UI.chara(true, 900);
    if (kind === 'GOOD') Sound.bgm('day', 900);
    await wait(1000);
  }

  async function finale(kind) {
    const d = S.endings[kind], bright = kind === 'TRUE';
    let res = null;
    await fade(async () => {
      const rec = RECORD.finish(st.run, kind, st.love, st.perfects);   // 到達した時点で一度だけ記録する
      res = { love: st.love, perfect: st.perfects, run: st.run, first: rec.ends[kind].first };
      UI.dialog(false); UI.show('hud', false); UI.chara(false, 0); FX.clear(); FX.ambient('none');
      if (bright && !st.jumped && !unlocked) { unlocked = true; save(KEY_CG, true); }
      await guard(UI.still(true, { badge: bright, dim: kind === 'BAD' })); await wait(250); Sound.se('still');
    });
    await wait(1500);
    if (!bright) UI.cut.ready();                        // 会話のあいだに画像を用意しておく
    for (const c of d.captions) await say(HER, c);
    const land = async () => {
      UI.dialog(false); UI.still(false); UI.room(); phase = 'busy';
      await guard(UI.ending(kind, d, res, () => { if (phase === 'end') toTitle(true); }));
      FX.ambient(bright ? 'love' : kind === 'GOOD' ? 'calm' : 'none');
    };
    if (bright) await fade(async () => { await land(); await wait(150); });
    else await inkCut(kind, land);
    Sound.se(bright || kind === 'GOOD' ? 'endingBright' : 'endingDark');
    UI.endGo('text'); await wait(1700);
    UI.endGo('menu'); await wait(400); phase = 'end'; dev();
  }

  /* 白 → 黒インク → 溶けながら白い飛沫が広がり、エンディング画面に着地する */
  async function inkCut(kind, land) {
    const c = C.cut[kind], ink = { gain: c.se, rate: c.rate };
    phase = 'busy'; await guard(UI.cut.ready());
    if (c.dark) { UI.curtain(true, c.dark); await wait(c.dark + 380); }   // BADは暗転の静けさから急に切り込む
    UI.cut.white(kind, c.white); await wait(c.white + 20);
    UI.curtain(false, 0); await land(); await wait(c.hold);
    UI.cut.ink(); Sound.se('ink', ink); await wait(c.ink);
    UI.cut.fade(c.fade); UI.endGo('ink'); if (kind === 'BAD') Sound.se('ink');
    await wait(Math.max(c.fade, C.inkMs[kind]) + 80); UI.cut.clear(); await wait(60);
  }

  /* ---------- タイトル ---------- */
  function abort() { OPENING.stop(); epoch++; onAdvance = onPick = null; FX.clear(); Sound.stopSe(); st = fresh(); log = []; UI.reset(); }
  /* call：タイトルコールを流すか。最初に開いたときと、エンディングから戻ったときだけ流す */
  async function title(call = false) {
    abort(); phase = 'busy';
    await guard(Promise.all([UI.background('title', 0), UI.titleArt(true), call && OPENING.prepare()]));
    UI.uncast(); phase = 'title'; FX.ambient('title'); UI.show('title'); Sound.bgm('title', 1800);
    UI.curtain(false, 900); dev();
    if (!call) return;
    await wait(C.titleCall.delay);
    for (let i = 0; i < 15 && !Sound.voiceReady(C.titleCall.src); i++) await wait(200);   // 音の準備が遅れたときは少し待つ
    if (phase === 'title') OPENING.play();
  }
  async function toTitle(call = false) {
    epoch++; onAdvance = onPick = null; phase = 'busy'; Sound.stopBgm(700); UI.curtain(true, 600);
    await wait(680); title(call);
  }
  async function begin(fn) {
    if (phase !== 'title') return;
    phase = 'busy'; const run = RECORD.begin();       // 押した瞬間に加算・保存し、このプレイの番号を決める
    OPENING.stop();
    Sound.stopBgm(900); UI.curtain(true, 800); await wait(1000);
    abort(); st.run = run; phase = 'busy'; FX.ambient('none');
    await guard(Promise.all([UI.background('station', 0), UI.cast('', ALL)]));
    UI.curtain(false, 800); fn();
  }
  const start = () => begin(() => playDate(0));

  /* ---------- 操作 ---------- */
  function hideUI(on) { UI.$('stage').classList.toggle('ui-hidden', on); }
  const inPlay = () => !['title', 'loading', 'ready', 'end'].includes(phase);
  function setOption(k, v) {
    settings[k] = v; save(KEY_SET, settings); if (settings.quality !== QUALITY.mode || !LOOP.ready) { LOOP.ready = true; QUALITY.set(settings.quality); }
    Sound.setVolume({ bgm: settings.bgm / 100, se: settings.se / 100, mute: settings.mute }); UI.setSpeed(settings.textSpeed);
  }
  function tool(act) {
    if (UI.modalOpen) return;
    if (act !== 'hide') Sound.se('decide');
    if (act === 'log') UI.backlog(log);
    else if (act === 'hide') hideUI(!UI.$('stage').classList.contains('ui-hidden'));
    else if (act === 'full') UI.fullscreen();
    else if (act === 'option') UI.options(settings, setOption);
    else if (act === 'title') UI.ask('タイトルに戻りますか？', () => toTitle());
  }
  let menuAt = -1;
  function menuSelect(i) { const b = [...UI.$('menu').children]; menuAt = (i + b.length) % b.length; b.forEach((x, n) => x.classList.toggle('sel', n === menuAt)); Sound.se('cursor'); }

  addEventListener('keydown', e => {
    const k = e.key;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (k === 'Escape') { if (UI.$('modal').querySelector('.viewer')) UI.$('modal').querySelector('.viewer').remove(); else UI.closeModal(); return; }
    if (UI.modalOpen) return;
    if (k === 'Enter' || k === ' ' || k.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    if (k === 'f' || k === 'F') return UI.fullscreen();
    if (k === 'm' || k === 'M') return setOption('mute', !settings.mute);
    const ok = k === 'Enter' || k === ' ', dir = k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0;
    if (phase === 'title') { if (dir) menuSelect(menuAt < 0 ? (dir > 0 ? 0 : -1) : menuAt + dir); else if (ok && menuAt >= 0) UI.$('menu').children[menuAt].click(); return; }
    if (phase === 'end') { if (ok) UI.$('endMenu').firstChild.click(); return; }
    if (k === 'l' || k === 'L') return UI.$('tools').hidden ? undefined : tool('log');
    if (k === 'h' || k === 'H') return UI.$('window').hidden ? undefined : tool('hide');
    if (phase === 'choice') {
      if (/^[1-4]$/.test(k)) pick(+k - 1);
      else if (dir) UI.select(UI.cursor < 0 ? (dir > 0 ? 0 : -1) : UI.cursor + dir);
      else if (ok && UI.cursor >= 0) pick(UI.cursor);
    } else if (ok) advance();
  });
  UI.$('stage').addEventListener('click', () => { if (UI.modalOpen) return; if (phase === 'choice') { hideUI(false); return; } advance(); });
  UI.$('modal').addEventListener('click', e => { e.stopPropagation(); if (e.target.id === 'modal') UI.closeModal(); });
  addEventListener('contextmenu', e => { e.preventDefault(); if (matchMedia('(hover: none)').matches) return; if (!UI.$('window').hidden && !UI.modalOpen) tool('hide'); });
  addEventListener('wheel', e => { if (e.deltaY < 0 && !UI.modalOpen && !UI.$('tools').hidden) tool('log'); }, { passive: true });
  addEventListener('dragstart', e => e.preventDefault());
  addEventListener('beforeunload', e => { if (inPlay()) e.preventDefault(); });

  /* ---------- 起動 ---------- */
  const dev = () => window.DEV?.update();
  async function boot() {
    UI.build(); setOption('bgm', settings.bgm);
    [['はじめから', () => start(), 'start'], ['オプション', () => UI.options(settings, setOption), 'decide'], ['ギャラリー', () => UI.gallery(unlocked, RECORD.view(), RECORD.saved), 'decide']].forEach(([t, f, s]) =>
      UI.$('menu').append(UI.button(t, 470, 98, 'gPink', () => { if (phase === 'title' && !UI.modalOpen) f(); }, { sound: s })));
    if (location.protocol === 'file:') {   // ダブルクリックで直接開いた場合は、ブラウザの制限で素材と音を読み込めない
      UI.$('loading').querySelector('.bar').style.display = 'none';
      UI.$('loading').querySelector('.state').textContent = '1つ上のフォルダにある start.bat から起動してください'; return;
    }
    FX.warm();
    const failed = await UI.preload(); await new Promise(r => setTimeout(r, 450));
    if (failed.length) {
      console.error('読み込めない画像:', failed);
      UI.$('loading').querySelector('.state').textContent = '読み込みに失敗しました。タップで再読み込み';
      UI.$('loading').addEventListener('click', () => location.reload()); return;
    }
    // 音を鳴らす許可を得るため、最初の操作を待ってから始める
    phase = 'ready'; UI.$('loading').classList.add('ready');
    const go = e => {
      if (phase !== 'ready') return; e?.stopPropagation?.();
      Sound.unlock(); UI.curtain(true, 0); UI.show('loading', false); UI.$('loading').replaceChildren();
      title(true); Sound.se('decide'); UI.preloadRest();
      if (!RECORD.saved) UI.notice('この環境では攻略記録を保存できません。\nこのまま遊べますが、閉じると記録は消えます。\n（プライベートブラウズや、サイトデータの保存を\nオフにしている場合は、解除すると保存されます）');
    };
    UI.$('loading').addEventListener('click', go);
    addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(); });
  }
  boot();

  return {
    judge, isPerfect, tool, start, settings, setOption, title,
    jump(kind) { abort(); st.jumped = true; phase = 'busy'; UI.curtain(false, 0); Sound.bgm('night', 800); playRoute(kind); },
    jumpScene(i, love) { abort(); st.love = love ?? st.love; st.jumped = true; phase = 'busy'; UI.curtain(false, 0); playDate(i); },
    resetGallery() { unlocked = false; save(KEY_CG, false); },
    get state() { return { ...st, phase, unlocked }; }, get log() { return log; }
  };
})();
