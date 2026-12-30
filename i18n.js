/* 多语言：简体中文是原文；其他语言在页面上出现中文时替换成译文（含之后动态生成的内容）。
   语言：用户选过的 > 系统/浏览器首选语言（简→简体，台港澳→繁体，日、韩、英对应，其余一律英语） */
(function () {
  const LANGS = ['zh-Hans', 'zh-Hant', 'ja', 'en', 'ko'];
  const NATIVE = { 'zh-Hans': '简体中文', 'zh-Hant': '繁體中文', ja: '日本語', en: 'English', ko: '한국어' };
  const HTML_LANG = { 'zh-Hans': 'zh-CN', 'zh-Hant': 'zh-TW', ja: 'ja', en: 'en', ko: 'ko' };
  /* 网址里的 ?lang=ja 等优先（分享链接和搜索引擎用），其次是用户选过的 */
  const QL = (() => { try { const q = new URLSearchParams(location.search).get('lang'); return LANGS.find(l => l.toLowerCase() === String(q || '').toLowerCase()) || null; } catch (e) { return null; } })();
  function detect() {
    if (QL) return QL;
    try { const s = localStorage.getItem('wuwa-lang'); if (LANGS.includes(s)) return s; } catch (e) {}
    const x = String((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
    if (/^zh-(tw|hk|mo)|^zh-hant/.test(x)) return 'zh-Hant';
    if (x.startsWith('zh')) return 'zh-Hans';
    if (x.startsWith('ja')) return 'ja';
    if (x.startsWith('ko')) return 'ko';
    return 'en';
  }
  const LANG = window.LANG = detect();
  window.LANGS = LANGS; window.LANG_NATIVE = NATIVE;
  document.documentElement.lang = HTML_LANG[LANG];
  window.setLang = l => { try { localStorage.setItem('wuwa-lang', l); } catch (e) {}
    if (QL) { const u = new URL(location.href); u.searchParams.delete('lang'); location.href = u.toString(); } else location.reload(); };
  /* 各语言的网页标题和简介（搜索结果和分享卡片用） */
  const META = {
    'zh-Hans': ['鸣潮配队计算器 - 三人配队 DPS 模拟与矩阵配队', '鸣潮（Wuthering Waves）三人配队 DPS 计算器：自由换人、按链数和武器模拟循环伤害，提供主流配队推荐、我的阵容推荐和终焉矩阵配队规划。玩家自制的非官方工具。'],
    'zh-Hant': ['鳴潮配隊計算器 - 三人配隊 DPS 模擬與矩陣配隊', '鳴潮（Wuthering Waves）三人配隊 DPS 計算器：自由換人、按共鳴鏈和武器模擬循環傷害，提供主流配隊推薦、我的陣容推薦和終焉矩陣配隊規劃。玩家自製的非官方工具。'],
    ja: ['鳴潮 編成DPS計算機 - 3人編成のダメージシミュレーター', '鳴潮（Wuthering Waves）の3人編成DPS計算機。凸数や武器を反映したローテーションのダメージをシミュレートし、人気編成・手持ちキャラでのおすすめ編成・終焉マトリクスの編成プランを提案します。プレイヤー制作の非公式ツールです。'],
    en: ['Wuthering Waves Team DPS Calculator - 3-Character Team Simulator', 'Wuthering Waves team DPS calculator: swap characters freely, simulate rotation damage with your Sequences and weapons, and get popular team picks, recommendations from your own roster, and Endstate Matrix team plans. A fan-made, unofficial tool.'],
    ko: ['명조 파티 DPS 계산기 - 3인 파티 피해 시뮬레이터', '명조(Wuthering Waves) 3인 파티 DPS 계산기: 캐릭터를 자유롭게 바꾸고 돌파와 무기를 반영해 로테이션 피해를 시뮬레이션하며, 인기 파티·보유 캐릭터 추천 파티·종언 매트릭스 편성 계획을 제공합니다. 플레이어가 만든 비공식 도구입니다.'] };
  window.LANG_META = META;
  const setMeta = () => { const [t, d] = META[LANG]; document.title = t;
    for (const [sel, v] of [['meta[name="description"]', d], ['meta[property="og:title"]', t], ['meta[property="og:description"]', d], ['meta[name="twitter:title"]', t], ['meta[name="twitter:description"]', d]]) { const m = document.querySelector(sel); if (m) m.setAttribute('content', v); }
    if (LANG === 'ja') for (const sel of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) { const m = document.querySelector(sel); if (m) m.setAttribute('content', m.getAttribute('content').replace(/og\.png$/, 'og-ja.png')); }
    const og = document.querySelector('meta[property="og:locale"]'); if (og) og.setAttribute('content', { 'zh-Hans': 'zh_CN', 'zh-Hant': 'zh_TW', ja: 'ja_JP', en: 'en_US', ko: 'ko_KR' }[LANG]); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setMeta); else setMeta();
  if (LANG === 'zh-Hans') { window.tr = s => s; return; }
  /* 字典放在 lang/<语言>.js，解析页面时同步加载，首屏就是译文 */
  if (!window.I18N) document.write('<script src="lang/' + LANG + '.js?v=4.50"><\/script>');

  const CJK = /[\u3400-\u9fff]/;
  const WAN = { en: (_, n) => +(n * 10).toFixed(1) + 'K', ko: (_, n) => n + '만', 'zh-Hant': (_, n) => n + '萬' }[LANG];
  let D = null, N = null, A = null, nameRe = null, fullRe = null;
  const cache = new Map();
  function init() {
    if (D) return true; const P = window.I18N; if (!P) return false;
    D = P.s || {}; N = P.n || {}; A = P.a || {};
    /* 动作名和单字名称只在整句查不到时才拆出来，避免误伤普通词 */
    const all = Object.keys(N).concat(Object.keys(A)).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    fullRe = new RegExp((all.length ? all.join('|') + '|' : '') + '\\d[\\d,]*(?:\\.\\d+)?', 'g');
    const names = Object.keys(N).filter(k => k.length > 1) /* 单字名称（心、椿、角）只在整段就是它时替换 */.sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    nameRe = new RegExp((names.length ? names.join('|') + '|' : '') + '\\d[\\d,]*(?:\\.\\d+)?', 'g');
    return true;
  }
  /* 把数字和专有名词换成 {0} {1}…，查模板，再把它们填回去（专有名词用官方译名） */
  function tr(text) {
    if (text == null) return text; const s = String(text);
    if (!CJK.test(s) || !init()) return s;
    if (cache.has(s)) return cache.get(s);
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2];
    let out = D[core];
    if (out === undefined) {
      const vals = []; const key = core.replace(nameRe, v => { vals.push(v); return '{' + (vals.length - 1) + '}'; });
      const tpl = D[key];
      if (tpl !== undefined) out = tpl.replace(/\{(\d+)\}/g, (_, i) => { const v = vals[+i]; return v === undefined ? '' : N[v] !== undefined ? N[v] : v; });
      else if (N[core] !== undefined) out = N[core];
      else {
        /* 第二遍：把动作名、单字名称也换成占位符；“万”按语言改写 */
        const c2 = WAN ? core.replace(/(\d+(?:\.\d+)?)万/g, WAN) : core;
        const v2 = []; const k2 = c2.replace(fullRe, v => { v2.push(v); return '{' + (v2.length - 1) + '}'; });
        const t2 = D[k2], f = v => A[v] !== undefined ? A[v] : N[v] !== undefined ? N[v] : v;
        if (t2 !== undefined) out = t2.replace(/\{(\d+)\}/g, (_, i) => { const v = v2[+i]; return v === undefined ? '' : f(v); });
        else { const bare = !CJK.test(k2); out = c2.replace(fullRe, v => bare || v.length > 1 || A[v] !== undefined ? f(v) : v); if (CJK.test(out)) (window.__miss ||= new Set()).add(k2); }
      }
    }
    const r = m[1] + out + m[3]; if (cache.size > 20000) cache.clear(); cache.set(s, r); return r;
  }
  window.tr = tr;
  const ATTRS = ['title', 'aria-label', 'placeholder', 'alt', 'label'];
  const done = new WeakMap();
  function textNode(n) { if (done.get(n) === n.data) return; const p = n.parentNode; if (p && (p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE')) return; const v = tr(n.data); if (v !== n.data) n.data = v; done.set(n, n.data); }
  function attrs(el) { for (const a of ATTRS) { const v = el.getAttribute && el.getAttribute(a); if (v && CJK.test(v)) { const k = '__tr_' + a; if (el[k] === v) continue; const t = tr(v); el[k] = t; if (t !== v) el.setAttribute(a, t); } } }
  function walk(root) {
    if (root.nodeType === 3) return textNode(root);
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (root.closest && root.closest('[translate="no"]')) return; attrs(root); }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeType === 1 && n.getAttribute('translate') === 'no' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) textNode(n); else attrs(n); }
  }
  const mo = new MutationObserver(list => { for (const r of list) {
    if (r.type === 'childList') r.addedNodes.forEach(walk);
    else if (r.type === 'characterData') { if (!(r.target.parentElement && r.target.parentElement.closest('[translate="no"]'))) textNode(r.target); }
    else if (r.type === 'attributes') { if (!(r.target.closest && r.target.closest('[translate="no"]'))) attrs(r.target); } } });
  /* 从解析页面时就开始监听，新插入的内容在显示前就换成译文；解析完再整页过一遍 */
  mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  const full = () => walk(document.documentElement);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', full); else full();
  const oc = window.confirm.bind(window); window.confirm = msg => oc(tr(msg));
  const oa = window.alert.bind(window); window.alert = msg => oa(tr(msg));
})();
