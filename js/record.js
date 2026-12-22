/* 攻略実績の記録。ゲーム開始時とエンディング到達時だけ読み書きします（常時の処理はありません）。
   保存キーは今後の更新でも変えないこと。項目を増やすときは V を上げ、clean() で補ってください。 */
window.RECORD = (() => {
  const V = 1, KINDS = ['TRUE', 'GOOD', 'NORMAL', 'BAD'];
  /* 同じサイトに置いたテスト公開（…-test/）の記録が、公開版に混ざらないようにする */
  const suffix = /-test(\/|$)/.test(location.pathname) ? '_test' : '';
  const KEY = 'poniponi_records' + suffix;
  let memory = null, ok = true;

  const num = (v, max = 1e9) => Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0;
  /* 壊れた値や足りない項目を補う。知らない項目（新しい版のデータ）は残す */
  function clean(d) {
    const o = d && typeof d === 'object' && !Array.isArray(d) ? d : {}, ends = {};
    for (const k of KINDS) { const e = o.ends?.[k] || {}, n = num(e.count); ends[k] = { count: n, first: n ? num(e.first) : 0 }; }
    const sum = KINDS.reduce((a, k) => a + ends[k].count, 0), clears = Math.max(num(o.clears), sum);
    return { ...o, v: Math.max(V, num(o.v)), plays: Math.max(num(o.plays), clears, ...KINDS.map(k => ends[k].first)), clears, ends, bestLove: num(o.bestLove, 100), bestPerfect: num(o.bestPerfect, 12), lastEnd: num(o.lastEnd) };
  }
  function read() {
    if (!ok) return clean(memory);
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { ok = false; return clean(memory); }
    if (raw === null) return clean(memory);
    try { return clean(JSON.parse(raw)); }
    catch (e) { try { localStorage.setItem(KEY + '_broken', raw); } catch (x) { /* 控えを残せなくても続行 */ } return clean(memory); }
  }
  function write(d) {
    memory = d;
    try { localStorage.setItem(KEY, JSON.stringify(d)); ok = true; } catch (e) { ok = false; }
  }
  /* 保存できる環境かを起動時に一度だけ確かめる */
  try { const t = KEY + '_check'; localStorage.setItem(t, '1'); localStorage.removeItem(t); } catch (e) { ok = false; }

  return {
    suffix,
    get saved() { return ok; },
    /* 「はじめから」：その場で加算・保存し、このプレイの番号を返す */
    begin() { const d = read(); d.plays++; write(d); return d.plays; },
    /* エンディング到達：同じプレイでは一度しか記録しない */
    finish(run, kind, love, perfect) {
      const d = read();
      if (!run || !KINDS.includes(kind) || d.lastEnd === run) return d;
      const e = d.ends[kind];
      e.count++; if (!e.first) e.first = run;
      d.clears++; d.lastEnd = run; d.plays = Math.max(d.plays, run);
      d.bestLove = Math.max(d.bestLove, love); d.bestPerfect = Math.max(d.bestPerfect, perfect);
      write(d); return d;
    },
    view: read, kinds: KINDS
  };
})();
