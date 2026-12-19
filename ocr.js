/* 截图识别：在用户自己的浏览器里用 tesseract.js 读游戏截图，图片不会上传。
   认得出的界面：
   - 声骸 → 属性详情（生命、攻击、暴击……各类伤害加成，可分两张截）
   - 声骸页（左侧属性 + 合鸣效果，读套装）
   - 武器页（武器名 + 谐振阶数）
   按文字找项目，不靠固定坐标，所以截图大小、裁剪方式都可以不同。 */
(function () {
  const LIB = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  /* 组件、识别核心和语言数据全部从 jsdelivr 下载：默认的语言数据站（tessdata.projectnaptha.com）在一些网络和内嵌页面里打不开 */
  const OPT = { workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js', corePath: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1' };
  const lang = l => ({ ...OPT, langPath: `https://cdn.jsdelivr.net/npm/@tesseract.js-data/${l}/4.0.0_best_int` });
  const slow = (p, s, msg) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(msg)), s * 1000))]);
  const LABELS = ['生命', '攻击', '防御', '暴击', '暴击伤害', '共鸣效率', '共鸣技能伤害加成', '普攻伤害加成', '重击伤害加成', '共鸣解放伤害加成',
    '物理伤害加成', '冷凝伤害加成', '热熔伤害加成', '导电伤害加成', '气动伤害加成', '衍射伤害加成', '湮灭伤害加成', '治疗效果加成'];
  const COMMON = /伤害|加成/g;
  let zh = null, num = null, loading = null;

  const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('识别组件下载失败，请检查网络后重试')); document.head.appendChild(s); });
  async function init(onp) {
    if (zh && num) return;
    if (!loading) loading = (async () => {
      if (!window.Tesseract) await loadScript(LIB);
      onp?.('下载中文识别数据（第一次约 2～3 MB）…');
      zh = await slow(Tesseract.createWorker('chi_sim', 1, lang('chi_sim')), 90, '中文识别数据下载超时，请检查网络后重试');
      await zh.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '0' });
      onp?.('下载数字识别数据…');
      num = await slow(Tesseract.createWorker('eng', 1, lang('eng')), 60, '数字识别数据下载超时，请检查网络后重试');
      await num.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: '0123456789.%' });
    })().catch(e => { loading = null; throw e; });
    await loading;
  }

  /* 宽度缩放到 1600～2400 之间，取 RGB 最大值再二值化：白字、紫字、金字都能留下，背景变白 */
  function prep(img) {
    const k = img.width > 2400 ? 2000 / img.width : img.width < 1600 ? 1600 / img.width : 1, W = Math.round(img.width * k), H = Math.round(img.height * k), c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H), p = d.data;
    for (let i = 0; i < p.length; i += 4) { const v = Math.max(p[i], p[i + 1], p[i + 2]) > 120 ? 0 : 255; p[i] = p[i + 1] = p[i + 2] = v; }
    x.putImageData(d, 0, 0);
    /* 四周补 30 像素白边：截图最上面被切掉一半的那行也能认 */
    const o = document.createElement('canvas'); o.width = W + 60; o.height = H + 60; const y = o.getContext('2d'); y.fillStyle = '#fff'; y.fillRect(0, 0, o.width, o.height); y.drawImage(c, 30, 30); return o;
  }
  const fileImg = f => new Promise((ok, no) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { ok(im); setTimeout(() => URL.revokeObjectURL(u), 1000); }; im.onerror = () => no(new Error(f.name + ' 不是图片')); im.src = u; });

  const cjk = t => t.replace(/[^\u4e00-\u9fff]/g, '');
  function lcs(a, b) { const d = Array(b.length + 1).fill(0); for (const ca of a) { let prev = 0; for (let j = 0; j < b.length; j++) { const t = d[j + 1]; d[j + 1] = ca === b[j] ? prev + 1 : Math.max(d[j + 1], d[j]); prev = t; } } return d[b.length]; }
  /* 每一行和每个项目名的相似度：先比“冷凝、共鸣技能”这种区别字，再比整体；数字带不带 % 也要对得上 */
  const FLAT = ['生命', '攻击', '防御'];
  function score(t, l) {
    const c = cjk(t); if (!c) return 0;
    const core = l.replace(COMMON, ''); let sc = (core ? lcs(c, core) / core.length : 0) * 2 + lcs(c, l) / l.length;
    const pct = /\d\s*[.%]|%/.test(t); sc += FLAT.includes(l) ? (pct ? -2 : 1) : (pct ? 1 : -2);
    return sc;
  }
  /* 游戏里项目的顺序是固定的：按顺序对齐，认错、漏认的行也能放回原位 */
  function align(rows, ORD) {
    const n = rows.length, m = ORD.length, dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0)), bk = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
    for (let i = 1; i <= n; i++) for (let j = 0; j <= m; j++) {
      let best = dp[i - 1][j], b = 0;
      if (j > 0 && dp[i][j - 1] > best) { best = dp[i][j - 1]; b = 1; }
      if (j > 0) { const s = score(rows[i - 1].l.text, ORD[j - 1]); if (s >= 1.5 && dp[i - 1][j - 1] + s > best) { best = dp[i - 1][j - 1] + s; b = 2; } }
      dp[i][j] = best; bk[i][j] = b;
    }
    for (let i = n, j = m; i > 0;) { const b = bk[i][j]; if (b === 2) { rows[i - 1].lab = ORD[j - 1]; i--; j--; } else if (b === 0) i--; else j--; }
  }
  const near = (a, b) => { if (!a || !b) return 0; let s = 0; for (const ch of a) if (b.includes(ch)) s++; return s / Math.max(a.length, b.length); };

  /* 数字只取项目名后面紧跟的那一串：不把左边的图标、右边的声骸等级（+25）一起框进去 */
  const HAN = /[\u4e00-\u9fff]/;
  function numWords(line, lab) {
    const W = line.words || []; let last = -1;
    W.forEach((w, i) => { const c = cjk(w.text); if (c && lcs(c, lab) > 0) last = i; });
    if (last < 0) W.forEach((w, i) => { if (HAN.test(w.text) && !W.slice(0, i).some(x => /\d/.test(x.text))) last = i; });
    const out = [];
    for (const w of W.slice(last + 1)) {
      if (!out.length) { if (HAN.test(w.text) && !/\d/.test(w.text)) continue; if (/\d/.test(w.text)) out.push(w); continue; }
      if (HAN.test(w.text)) break;
      const h = w.bbox.y1 - w.bbox.y0; if (w.bbox.x0 - out[out.length - 1].bbox.x1 < Math.max(12, h * .6) && /[\d.%]/.test(w.text)) out.push(w); else break;
    }
    return out.length ? out : W.filter(w => /\d/.test(w.text));
  }
  /* 合理范围：超出范围的读数（多读了图标或角标）不要 */
  const RANGE = { 生命: [100, 60000], 攻击: [10, 3000], 防御: [10, 3000], 暴击: [0, 100], 暴击伤害: [0, 400], 共鸣效率: [0, 300], 治疗效果加成: [0, 100] };
  /* 三种读法：紧贴数字的框、项目名右边整段、中文识别里的数字；两种读法一致就用它，否则依次取第一个合理的 */
  async function readNum(canvas, line, lab) {
    const ws = numWords(line, lab); if (!ws.length) return null;
    const y0 = Math.max(0, line.bbox.y0 - 10), y1 = Math.min(canvas.height, line.bbox.y1 + 10), W = line.words || [];
    const rd = async (a, b) => { a = Math.max(0, Math.round(a)); b = Math.min(canvas.width, Math.round(b)); if (b - a < 8) return ''; return (await num.recognize(canvas, { rectangle: { left: a, top: y0, width: b - a, height: y1 - y0 } })).data.text.trim(); };
    const labEnd = Math.max(line.bbox.x0, ...W.filter(w => HAN.test(w.text) && !/\d/.test(w.text) && w.bbox.x1 <= ws[0].bbox.x0).map(w => w.bbox.x1));
    const pct = !FLAT.includes(lab), [lo, hi] = RANGE[lab] || [0, 200], ok = v => v !== null && Number.isFinite(v) && v >= lo && v <= hi;
    const vals = [await rd(Math.min(...ws.map(w => w.bbox.x0)) - 12, Math.max(...ws.map(w => w.bbox.x1)) + 20), await rd(labEnd + 4, line.bbox.x1 + 20), ws.map(w => w.text).join('')].map(t => parse(t, pct)).filter(ok);
    for (let i = 0; i < vals.length; i++) for (let j = i + 1; j < vals.length; j++) if (vals[i] === vals[j]) return vals[i];
    return vals.length ? vals[0] : null;
  }
  /* 项目名认不出的行：夹在两个认出的行中间、或紧挨着认出的行，就按固定顺序补上（数字带不带 % 要对得上） */
  function fillPos(rows, ORD) {
    const idx = rows.map(r => r.lab ? ORD.indexOf(r.lab) : null), used = new Set(rows.map(r => r.lab).filter(Boolean));
    rows.forEach((r, i) => { if (r.lab) return;
      let a = null, b = null; for (let k = i - 1; k >= 0; k--) if (idx[k] !== null) { a = idx[k]; break; } for (let k = i + 1; k < rows.length; k++) if (idx[k] !== null) { b = idx[k]; break; }
      let c = null; if (b !== null && rows[i + 1]?.lab && (a === null || a === b - 2) && b > 0) c = b - 1; else if (a !== null && rows[i - 1]?.lab && (b === null || b === a + 2) && a + 1 < ORD.length) c = a + 1;
      if (c === null || used.has(ORD[c])) return; const pct = /\d\s*[.%]|%/.test(r.l.text); if (pct === !FLAT.includes(ORD[c])) { r.lab = ORD[c]; used.add(ORD[c]); idx[i] = c; } });
  }
  function parse(s, pct) {
    if (!s) return null; s = s.replace(/\s/g, '');
    if (pct) { const m = s.match(/(\d{1,3})\.(\d)/); if (m) return +(m[1] + '.' + m[2]); const n = s.match(/\d+/); if (!n) return null; const v = n[0]; return v.length >= 2 ? +(v.slice(0, -1) + '.' + v.slice(-1)) : +v; }
    const ms = s.match(/\d+/g); if (!ms) return null; return +ms.sort((a, b) => b.length - a.length)[0];
  }

  /* opt: { el: 角色属性, sets: [套装名], weapons: [同类武器名] } */
  async function read(files, opt = {}, onp) {
    await init(onp);
    const out = { stats: {}, set: null, weapon: null, rank: null, pages: [], warn: [], log: [] };
    let n = 0;
    for (const f of files) {
      n++; onp?.(`识别第 ${n}/${files.length} 张…`);
      const c = prep(await fileImg(f)), r = await zh.recognize(c), lines = r.data.lines || [], all = cjk(r.data.text);
      const page = /阶/.test(all) && /Lv|培养|替换/.test(r.data.text) && !/伤害加成/.test(all) ? 'weapon' : /合鸣|声骸技能|声骸推荐/.test(all) || /COST|osST/i.test(r.data.text) ? 'echo' : 'stats';
      out.pages.push(page); const lg = { page, rows: [] }; out.log.push(lg);
      if (page === 'weapon') {
        const rk = r.data.text.match(/([1-5])\s*阶/); if (rk) out.rank = +rk[1];
        const cand = lines.slice(0, 8).map(l => l.text), lv = lines.find(l => /Lv/.test(l.text));
        if (lv) { const hh = lv.bbox.y1 - lv.bbox.y0, top = Math.max(0, Math.round(lv.bbox.y0 - hh * 2.6)), z = await zh.recognize(c, { rectangle: { left: 0, top, width: Math.round(c.width * .45), height: Math.max(10, lv.bbox.y0 - 2 - top) } }); cand.push(z.data.text); }
        let bw = null, bs = 0; for (const t0 of cand) { const t = cjk(t0); for (const w of opt.weapons || []) { const s = near(w, t) + (t.includes(w) ? 1 : 0); if (s > bs) { bs = s; bw = w; } } }
        if (bw && bs >= .5) out.weapon = bw; else out.warn.push('没认出武器名'); lg.rows = cand.map(t => ({ t: t.trim().slice(0, 60), lab: null })).filter(r => r.t); if (bw && bs >= .5) lg.rows.push({ t: '→ ' + bw + (out.rank ? ' ' + out.rank + '阶' : ''), lab: null });
        continue;
      }
      if (page === 'echo') {
        for (const l of lines) { const t = cjk(l.text), m = l.text.match(/[(（]\s*(\d)\s*\//); if (!m) continue; const k = +m[1]; let bset = null, bs = 0;
          for (const s of opt.sets || []) { const v = near(s, t); if (v > bs) { bs = v; bset = s; } }
          if (bset && bs >= .5 && (!out.setN || k > out.setN)) { out.set = bset; out.setN = k; } }
      }
      /* 属性行：一行里有项目名和数字。项目名认不出的行按游戏里的固定顺序补 */
      const rows = lines.filter(l => /\d/.test(l.text)).map(l => ({ l, lab: null }));
      const ORD = page === 'stats' ? LABELS : ['生命', '攻击', '防御', '共鸣效率', '暴击', '暴击伤害']; align(rows, ORD); fillPos(rows, ORD);
      for (const { l, lab } of rows) {
        const lr = { t: l.text.trim().slice(0, 60), lab }; lg.rows.push(lr);
        if (!lab || out.stats[lab] !== undefined && page === 'echo') continue;
        const v = await readNum(c, l, lab); lr.v = v; if (v !== null) out.stats[lab] = v;
      }
    }
    const S = out.stats, el = opt.el;
    out.tot = { hpv: S['生命'], atkv: S['攻击'], defv: S['防御'], heal: S['治疗效果加成'], cr: S['暴击'], cd: S['暴击伤害'], er: S['共鸣效率'], el: el ? S[el + '伤害加成'] : undefined,
      skill: S['共鸣技能伤害加成'], basic: S['普攻伤害加成'], heavy: S['重击伤害加成'], lib: S['共鸣解放伤害加成'] };
    out.miss = Object.entries(out.tot).filter(([, v]) => v === undefined).map(([k]) => k);
    return out;
  }
  window.WWOCR = { read, init };
})();
