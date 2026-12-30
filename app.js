/* 页面逻辑：读配置 → Engine.run → 画结果 */
{
const $ = id => document.getElementById(id), KEY = 'wuwa-team-v2', OLD = 'wuwa-team-v1', clone = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const pct = (x, d = 1) => (x * 100).toFixed(d) + '%', int = x => Math.round(x).toLocaleString('en-US');
const TY = { basic: '普攻', heavy: '重击', skill: '共鸣技能', lib: '共鸣解放' };
/* ---- 声骸总加成：照着游戏里“声骸 → 属性总览”填总数（已含主词条和副词条） ---- */
const TOTK = ['hpv', 'atkv', 'defv', 'cr', 'cd', 'er', 'skill', 'basic', 'heavy', 'lib', 'el', 'heal'];
const totName = (k, el) => ({ hpv: '生命', atkv: '攻击', defv: '防御', heal: '治疗效果加成 %', cr: '暴击 %', cd: '暴击伤害 %', er: '共鸣效率 %', el: `${el}伤害加成 %`, skill: '共鸣技能伤害加成 %', basic: '普攻伤害加成 %', heavy: '重击伤害加成 %', lib: '共鸣解放伤害加成 %' })[k];
const cleanTot = t => Object.fromEntries(TOTK.map(k => [k, Number.isFinite(+t?.[k]) ? Math.min(99999, Math.max(0, +t[k])) : 0]));
function totFrom(id, g) { /* 按现在的主词条和副词条，换算成游戏“声骸 → 属性总览”的样子，作为初始值 */
  const M = MAIN, s = g.s || {}, four = g.lay === '44111', o = { cr: 0, cd: 0, atk: 0, hp: 0, er: 0, el: 0 }, c = CHARS[id], w = WEAPONS[g.weapon];
  for (const [p, x] of four ? [[M.c4[g.c4][1], 1], [M.c4[g.c4b || g.c4][1], 1], [M.c1[g.c1][1], 1.5]] : [[M.c4[g.c4][1], 1], [M.c3[g.c3a][1], 1], [M.c3[g.c3b][1], 1], [M.c1[g.c1][1], 1]]) for (const k in p) o[k === 'EL' ? 'el' : k] = (o[k === 'EL' ? 'el' : k] || 0) + p[k] * x * 100;
  const r = v => Math.round(v * 10) / 10, t = { basic: 0, heavy: 0, skill: 0, lib: 0 }; t[g.sty || 'skill'] = r(+s.ty || 0);
  return { hpv: Math.round(c.hp * (o.hp + (+s.hp || 0)) / 100 + (four ? 6840 : M.flat.hp)), atkv: Math.round((c.atk + w.atk) * (o.atk + (+s.atk || 0)) / 100 + (four ? 300 : M.flat.atk) + (+s.fatk || 0)), cr: r(o.cr + (+s.cr || 0)), cd: r(o.cd + (+s.cd || 0)), er: r(o.er + (+s.er || 0)), el: r(o.el), defv: Math.round(c.def * (o.def || 0) / 100), heal: r(o.heal || 0), ...t };
}
/* 还没填过的默认配装：内部按主词条和副词条存，这里换算成总加成显示 */
const totOf = (id, g) => g.smode === 'tot' ? cleanTot(g.tot) : totFrom(id, g);
/* 对这名角色有效的声骸词条：在他常用的队伍里各加一点、减一点，看他自己的伤害变多少；
   奶妈和纯辅助几乎不靠伤害，改看共鸣效率、治疗、治疗吃的那一项，以及默认配装的主词条 */
const effMemo = {};
function effOf(id) {
  if (effMemo[id]) return effMemo[id];
  const c0 = CHARS[id], l = typeof RECS !== 'undefined' && RECS.l || [], n = l.length ? RECS.k.indexOf(id) : -1, t0 = l.find(x => x[0] === n) || l.find(x => x.slice(0, 3).includes(n));
  const ids = t0 ? t0.slice(0, 3).map(k => RECS.k[k]) : [id, ...['mortefi', 'verina', 'sanhua'].filter(k => k !== id).slice(0, 2)], c = Engine.team(ids), i = ids.indexOf(id), G = c.gear[i], T = totFrom(id, G), w = WEAPONS[G.weapon];
  G.smode = 'tot'; const own = t => { G.tot = t; return Engine.run(c, { lite: 1 }).by[i]; }, d0 = own({ ...T }) || 1;
  const step = { hpv: c0.hp * .3, atkv: (c0.atk + w.atk) * .3, defv: c0.def * .3, cr: 10, cd: 20 }, v = {};
  for (const k of TOTK) { const q = step[k] || 20, up = own({ ...T, [k]: T[k] + q }) / d0 - 1, ds = k === 'cr' ? Math.min(30, T[k]) : q, dn = ds && T[k] >= ds ? 1 - own({ ...T, [k]: T[k] - ds }) / d0 : 0; /* 默认配装的暴击可能已经够了，要多减一些才看得出有没有用 */ v[k] = 100 * Math.max(up, dn); }
  const out = new Set(), base = ['atkv', 'hpv', 'defv'].reduce((a, k) => v[k] > v[a] ? k : a), g = c0.gear || {}, mains = [g.c4, g.c3a, g.c3b], top = Math.max(v.skill, v.basic, v.heavy, v.lib);
  if (SUPP.has(id)) { ['er', 'heal', base].forEach(k => out.add(k)); mains.forEach(k => ['cr', 'cd', 'el'].includes(k) && out.add(k)); }
  else { ['atkv', 'hpv', 'defv'].forEach(k => (k === base || v[k] >= 5) && out.add(k)); out.add('el'); ['cr', 'cd'].forEach(k => v[k] >= 1.5 && out.add(k)); if (v.er >= 2 || mains.includes('er')) out.add('er');
    ['skill', 'basic', 'heavy', 'lib'].forEach(k => (v[k] >= 2 && v[k] >= top * .45 || v[k] === top && top >= 1) && out.add(k)); }
  return effMemo[id] = out;
}
/* 声骸总加成里明显不可能的数（多半是漏了小数点），以及几乎全空的配装 */
const ODD = { cr: 100, cd: 200, er: 200, el: 140, skill: 100, basic: 100, heavy: 100, lib: 100, heal: 100, atkv: 4000, hpv: 60000, defv: 5000 };
const oddKeys = T => Object.keys(ODD).filter(k => T[k] > ODD[k]);
/* 不可能的数值（如暴伤 1298%）多半是漏了小数点：自动配队和“我的配装”计算时先按折回后的值算，玩家填的原始数据不改 */
const sane = T => { T = clone(T); oddKeys(T).forEach(k => { while (T[k] > ODD[k]) T[k] = Math.round(T[k]) / 10; }); return T; };
const oddNote = () => { const L = Object.keys(mineSet.c).filter(k => CHARS[k] && mineSet.e[k]?.smode === 'tot').map(k => { const T = cleanTot(mineSet.e[k].tot), o = oddKeys(T)[0]; return o ? [k, `<span>${totName(o, CHARS[k].el)}</span> <span>填了 ${T[o]}，可能漏了小数点，这里先按 ${sane(T)[o]} 算</span>`] : !T.cr && !T.cd && !T.atkv && !T.er ? [k, '<span>的声骸几乎没填，伤害会偏低</span>'] : null; }).filter(Boolean);
  return L.map(([k, t]) => `<p class="oddn">${face(k)}<b>${CHARS[k].name}</b> ${t}<button data-fix="${k}">去修改</button></p>`).join(''); };
const effNote = '<p class="hint efn"><i></i><span>标色的词条对这名角色有效</span></p>';
function totHTML(T, el, pre, idp, id) { const E = effOf(id); const O = oddKeys(T); return TOTK.map(k => `<label for="${idp}t${k}" class="${E.has(k) ? 'ef' : ''}${O.includes(k) ? ' odd' : ''}">${totName(k, el)}<input id="${idp}t${k}" data-tx="${pre}" data-tk="${k}" type="number" min="0" step="0.1" inputmode="decimal" value="${T[k]}"><small class="oddt">偏大，检查一下小数点</small></label>`).join(''); }
document.addEventListener('change', e => { const d = e.target.dataset; if (d?.tk) e.target.closest('label')?.classList.toggle('odd', +e.target.value > (ODD[d.tk] || Infinity)); }, true);
const SPOT = ['主力输出', '副C／辅助', '生存／辅助'], fit = [k => ROLES.main.includes(k), k => ROLES.sub.includes(k) || ROLES.heal.includes(k), k => ROLES.heal.includes(k)], ORDS = [[2, 1, 0], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [0, 1, 2]];
let cfg, sel = 0, gi = 0, base = null, undo = [], redo = [], R, book = {}, hold = {}, typed = {}, ei = 0, rv = null;
const EL = { 衍射: '#e9c64f', 冷凝: '#7cc9f2', 热熔: '#f47a56', 湮灭: '#cf6fae', 气动: '#5fd0a8', 导电: '#b08cf0' };

/* 0.5 及以前主力输出 在 3 号位，现在在 1 号位：旧配置整体倒过来，动作顺序不变 */
const flip = x => ({ ...x, v: 3, ord: [2, 1, 0], team: x.team.slice().reverse(), gear: [2, 1, 0].map(i => x.gear?.[i]), steps: Array.isArray(x.steps) ? x.steps.map(s => s && { ...s, s: 2 - s.s }) : x.steps });
/* 漂泊者的几种形态是同一个人，一队只能有一个 */
const who = id => CHARS[id].same || id;
/* 外来配置只收已知的键和数字 */
function check(x) {
  if (x && Array.isArray(x.team) && x.team.length === 3 && x.v !== 3) x = flip(x);
  if (!x || !Array.isArray(x.team) || x.team.length !== 3 || new Set(x.team).size !== 3 || x.team.some(i => !Object.hasOwn(CHARS, i)) || new Set(x.team.map(who)).size !== 3) return null;
  const out = Engine.team(x.team, ORDS.find(o => o.join() === String(x.ord)) || ORDS[0]), n = (v, d, lo, hi) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d, has = (o, k, d) => typeof k === 'string' && Object.hasOwn(o, k) ? k : d;
  out.gear.forEach((g, i) => { const y = x.gear?.[i] || {}, w = has(WEAPONS, y.weapon, g.weapon);
    if (WEAPONS[w].type === CHARS[x.team[i]].weapon) g.weapon = w;
    g.rank = Math.round(n(y.rank, 1, 1, 5)); g.seq = Math.round(n(y.seq, g.seq, 0, 6)); g.set = has(SETS, y.set, g.set); g.echo = has(ECHOES, y.echo, g.echo); g.sty = has(TY, y.sty, g.sty);
    const man = !('eauto' in y) && ['c4', 'c3a', 'c3b', 'c1'].some(k => y[k] && y[k] !== g[k]); g.lay = y.lay === '44111' ? '44111' : '43311'; g.c4b = has(MAIN.c4, y.c4b, g.c4); if (y.eauto === false || man) g.eauto = false; if (['43311', '44111'].includes(y.epin)) g.epin = y.epin;
    g.c4 = has(MAIN.c4, y.c4, g.c4); g.c3a = has(MAIN.c3, y.c3a, g.c3a); g.c3b = has(MAIN.c3, y.c3b, g.c3b); g.c1 = has(MAIN.c1, y.c1, g.c1);
    for (const k of ['cr', 'cd', 'atk', 'fatk', 'hp', 'er', 'ty']) g.s[k] = n(y.s?.[k], g.s[k] || 0, 0, 999);
    if (y.smode === 'tot') { g.smode = 'tot'; g.tot = cleanTot(y.tot); } });
  if (Array.isArray(x.steps)) out.steps = x.steps.slice(0, 120).filter(s => s && [0, 1, 2].includes(s.s) && Object.hasOwn(CHARS[x.team[s.s]].acts, s.a)).map(s => ({ s: s.s, a: s.a, t: n(s.t, 1, 0, 20) })); if (out.steps.some(s => s.a === 'wait')) out.steps = Engine.spread(out.steps); /* v4.33 起不留等待，旧存档的等待摊到各动作上 */
  out.enemy.lv = Math.round(n(x.enemy?.lv, 90, 1, 120)); for (const k in out.enemy.res) out.enemy.res[k] = n(x.enemy?.res?.[k], 10, -100, 100);
  out.inc = x.inc === 'full' ? 'full' : 'auto'; if (+x.minLen > 0) out.minLen = n(x.minLen, 0, 0, 120); return out;
}
/* 4.46 以前把“解形煞”错写成“截形煞”，读旧存档时改过来 */
const fixN = t => JSON.parse(t, (k, v) => v === '截形煞' ? '解形煞' : v);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ cfg, base, book, hold, typed })); } catch {} };
/* 只记住当前队伍里角色的改动：被换下的角色再上场时，声骸用玩家录入过的，链数和武器看“按我的阵容算”开没开 */
const prune = () => { for (const b of [book, hold]) for (const k in b) if (!cfg.team.includes(k)) delete b[k]; };
const snap = () => ({ cfg: clone(cfg), book: clone(book), hold: clone(hold), typed: clone(typed) });
function edit(fn, full) { planRuns = 0; undo.push(snap()); if (undo.length > 80) undo.shift(); redo = []; fn(); if (fx(5)) fxGlow(); /* 先换光晕颜色，再算伤害，换队时颜色立刻跟上 */ prune(); sel = Math.max(0, Math.min(sel, cfg.steps.length - 1)); full ? all() : calc(); }

const opts = (o, v, f = k => k) => Object.keys(o).map(k => `<option value="${k}"${k === v ? ' selected' : ''}>${f(k)}</option>`).join('');
/* 首位声骸按属性分组，40 多个声骸不好找 */
const echoGrp = () => { const E6 = ['衍射', '热熔', '冷凝', '气动', '导电', '湮灭'], K = Object.keys(ECHOES); return [...E6.map(el => [el, K.filter(k => ECHOES[k].el === el)]), ['其他', K.filter(k => !E6.includes(ECHOES[k].el))]].filter(g => g[1].length); };
const echoOpts = v => echoGrp().map(([n, l]) => `<optgroup label="${n}">${l.map(k => `<option value="${k}"${k === v ? ' selected' : ''}>${k}</option>`).join('')}</optgroup>`).join('');
/* ---- 立绘：用 data.js 的 ART，没有就画属性底图 ---- */
const mine = {}; let db = null;
const openDb = () => new Promise(ok => { try { const q = indexedDB.open('wuwa-art', 1); q.onupgradeneeded = () => q.result.createObjectStore('img'); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch { ok(null); } });
async function loadArt() { db = await openDb(); if (!db) return; const st = db.transaction('img').objectStore('img'), q = st.openCursor();
  q.onsuccess = () => { const c = q.result; if (c) { if (Object.hasOwn(CHARS, c.key) && c.value instanceof Blob) mine[c.key] = URL.createObjectURL(c.value); c.continue(); } else if (Object.keys(mine).length) pics(); }; }
async function shrink(file) { /* 裁掉透明边，缩到 1200 高 */
  const bmp = await createImageBitmap(file), k = Math.min(1, 160 / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = w; c.height = h; g.drawImage(bmp, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  if (x1 <= x0) throw 0; const sx = x0 / k, sy = y0 / k, sw = Math.min(bmp.width - sx, (x1 - x0) / k), sh = Math.min(bmp.height - sy, (y1 - y0) / k), z = Math.min(1, 1200 / sh);
  c.width = Math.round(sw * z); c.height = Math.round(sh * z); c.getContext('2d').drawImage(bmp, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(0), 'image/webp', .9)); }
async function setArt(id, file) { const b = await shrink(file); if (mine[id]) URL.revokeObjectURL(mine[id]); mine[id] = URL.createObjectURL(b); try { db?.transaction('img', 'readwrite').objectStore('img').put(b, id); } catch {} }
const src = id => ART[id] || ART[CHARS[id].name]; /* 只用网站内置的立绘（data.js 的 ART，按英文编号或中文名登记），访客不能导入或替换 */
const wide = matchMedia('(min-width:701px)'); /* 电脑端立绘区较矮：完整显示大字，波浪纹向两侧铺满 */
const drawn = id => { const c = CHARS[id], e = EL[c.el], W = false; let w = ''; for (let k = 0; k < 9; k++) { const y = 150 + k * 26, A = 10 + k * 3; w += `<path d="M${W ? -370 : -10} ${y}q45 ${-A} 90 0${'t90 0'.repeat(W ? 11 : 3)}" fill="none" stroke="${e}" stroke-width="${1 + k * .8}" opacity="${.85 - k * .07}"/>`; }
  return `<svg viewBox="${W ? '0 62 300 186' : '0 0 300 360'}" preserveAspectRatio="${W ? 'xMidYMid meet' : 'xMidYMid slice'}"${W ? ' style="overflow:visible"' : ''} aria-hidden="true"><circle cx="205" cy="105" r="74" fill="${e}" opacity=".55"/>${w}<text x="150" y="205" text-anchor="middle" font-size="150" font-weight="700" font-family="Songti SC,STSong,Noto Serif SC,SimSun,serif" fill="currentColor" translate="no">${ini(c)}</text></svg>`; };
wide.addEventListener?.('change', () => { if (R) { drawCards(); cardNums(); } });
const ini = c => (window.LANG && LANG !== 'zh-Hans') ? [...tr(c.name)][0] : (c.mark1 || c.name[0]);
const face = id => `<span class="av" style="--e:${EL[CHARS[id].el]}">${src(id) ? `<img src="${esc(src(id))}" alt="">` : `<b translate="no">${ini(CHARS[id])}</b>`}</span>`;
const role = id => [ROLES.main.includes(id) && '主力输出', ROLES.sub.includes(id) && '副C', MAIN_AT[id] !== undefined && `${MAIN_AT[id]} 链起主C`, ROLES.heal.includes(id) && '生存'].filter(Boolean).join('／') || '任意位置';

/* ---- 角色卡 ---- */
/* 页头光晕换成 1 号位的属性色：用脚本逐帧过渡（CSS 的自定义属性过渡在部分浏览器会延迟半秒才开始） */
const hexRGB = h => { const n = parseInt(h.replace('#', ''), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
let glowNow = null, glowRaf = 0;
const fxGlow = () => { const to = hexRGB(EL[CHARS[cfg.team[0]].el]), h = document.querySelector('header'), set = c => h.style.setProperty('--g1', `rgb(${c.map(Math.round).join(',')})`);
  cancelAnimationFrame(glowRaf); if (!glowNow || !fx(5)) { glowNow = to; set(to); return; }
  const from = glowNow.slice(), t0 = performance.now(), D = 380;
  const step = now => { const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3); glowNow = from.map((v, i) => v + (to[i] - v) * e); set(glowNow); if (k < 1) glowRaf = requestAnimationFrame(step); };
  glowRaf = requestAnimationFrame(step); };
/* ---- 动效：开场、数字滚动、换角色淡入、弹窗、光晕变色、悬停扫光、滚动渐显；系统开了“减少动态效果”时全部关闭 ---- */
const FX = { 1: '开场展开动画', 2: '数字滚动和占比条过渡', 3: '换角色时立绘淡入', 4: '弹窗动画', 5: '顶部光晕随 1 号位属性变色', 6: '立绘悬停扫光', 7: '往下滚动时区块渐显', 8: '按钮触感、数字微光、光晕流动' };
const fxOn = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1 }; /* 八项动效全部启用 */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, fx = n => !calm && !!fxOn[n];
const fxClass = () => { for (const n in FX) document.documentElement.classList.toggle('fx' + n, fx(n)); };
function tween(el, to, fmt = int) { /* 数字从旧值滚到新值 */
  if (!el) return; const from = el._v ?? to; el._v = to; cancelAnimationFrame(el._raf); if (introRun) return; /* 开场动画会滚到最新值 */
  if (!fx(2) || from === to || !document.documentElement.classList.contains('ready')) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), d = 520; (function step(t) { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) el._raf = requestAnimationFrame(step); })(t0);
}
let lastIds = [], introRun = false;
function drawCards() {
  $('cards').innerHTML = cfg.team.map((id, i) => { const c = CHARS[id];
    return `<article class="card c${i}" style="--e:${EL[c.el]}"><button class="art" data-pick="${i}" aria-label="更换 ${i + 1} 号位角色，当前是${c.name}"><b>${i + 1}<small>${SPOT[i]}</small></b>${src(id) ? `<img src="${esc(src(id))}" alt="${c.name}立绘">` : drawn(id)}</button>
    <div class="inf"><div class="nm"><h2>${c.name}</h2><button class="sq num" data-seq="${i}" id="sq${i}" aria-haspopup="dialog"></button></div><div class="tags"><span>${c.el}</span>${Engine.mode(cfg.team, i) ? `<span class="md">${Engine.mode(cfg.team, i)}</span>` : ''}<span>${c.weapon}</span><span>${role(id)}</span></div>
    <div class="dl"><div class="num cd" id="cd${i}" title="DPS 贡献"></div><span class="num" id="cs${i}"></span></div><div class="sh num"><i id="cb${i}"></i></div><div class="wp"><button class="wic" id="cwi${i}" data-wv="${i}" title="查看武器资料" aria-label="查看${c.name}的武器资料"></button><label for="cw${i}">武器<select id="cw${i}" data-w="${i}" title="按${c.name}的伤害从高到低排"></select></label><label for="cr${i}">阶数<select id="cr${i}" data-r="${i}">${[1, 2, 3, 4, 5].map(k => `<option value="${k}">${k} 阶</option>`).join('')}</select></label></div><div class="gr" id="cg${i}"></div>
    <div class="row"><button class="go" data-view="${i}">查看</button><button data-gear="${i}">配装</button></div></div></article>`; }).join('');
  cfg.team.forEach((id, i) => { if (fx(3) && lastIds.length && lastIds[i] !== id) $('cards').children[i]?.classList.add('swap'); }); lastIds = cfg.team.slice();
}
function pics() { drawCards(); cardNums(); drawRecs(); if ($('dlg').open) dlgDraw(); }
function cardNums() { const T = R.total || 1; cfg.team.forEach((id, i) => { const g = cfg.gear[i], sh = R.by[i] / T; tween($('cd' + i), R.len ? R.by[i] / R.len : 0); $('cs' + i).textContent = '占队伍 ' + pct(sh); $('cb' + i).style.setProperty('--w', pct(sh));
  $('sq' + i).textContent = g.seq + ' 链'; $('sq' + i).setAttribute('aria-label', `${CHARS[id].name}共鸣链，当前 ${g.seq} 链，点击更改`); $('cr' + i).value = g.rank; drawWs(i);
  $('cg' + i).innerHTML = `${setImg(g.set)}<span>${g.set}</span>${/^zh|^ja/.test(window.LANG || 'zh') ? '，' : ', '}${echoImg(g.echo)}<span>${g.echo}</span><br><span>暴击 ${pct(R.panel[i].cr, 0)}，暴伤 ${pct(R.panel[i].cd, 0)}</span>`; }); }

const reseq = i => { if (CHARS[cfg.team[i]].comboSeq) cfg.steps = Engine.team(cfg.team, cfg.ord, cfg.gear.map(g => g.seq)).steps; };
/* ---- 改了链数、武器或阶数：保留这名角色（不是主力输出时连主力输出一起保留），给其余位置找更匹配的队友 ---- */
let tuneT = 0;
function retune(i) {
  clearTimeout(tuneT); tuneT = setTimeout(async () => {
    const id = cfg.team[i], lead = cfg.team[0], snap = JSON.stringify([cfg.team, cfg.gear]), S = ROLES.sub, H = ROLES.heal, todo = [];
    /* 保留改了配置的这名角色和他的位置：他在 1 号位就只找他当主力输出的队伍；他是队友就连主力输出一起保留，只换另一个队友。
       不这样限制的话，改回 0 链时会被换进别人当主C的队伍，和上面“X 的配队推荐”对不上 */
    const ok = ids => new Set(ids.map(who)).size === 3 && (i === 0 ? ids[0] === id : ids[0] === lead && ids.includes(id));
    for (const m of ROLES.main) for (const x of S) for (const y of Y3(m)) { const ids = [m, x, y]; if (!ok(ids)) continue; todo.push([ids, ORDS[0]]); if (S.includes(y)) todo.push([ids, ORDS[1]]); }
    const cur = Engine.run(myCfg(cfg.team, cfg.ord, '', 1), { lite: 1 }).dps;
    $('note').textContent = `正在按${CHARS[id].name}的新配置找更匹配的队友…`;
    const l = await crunch(todo, null, (r, ids) => LEAD(ids, r.by), 'tune', (ids, ord) => myCfg(ids, ord, '', 1)); if (!l || JSON.stringify([cfg.team, cfg.gear]) !== snap) return;
    const list = uniq(l, x => x.ids.slice().sort().join()), top = list[0];
    if (!top || top.dps <= cur * 1.003) { $('note').textContent = `${CHARS[id].name}现在的队友已经是最匹配的。`; return; }
    const out = cfg.team.filter(k => !top.ids.includes(k)), inn = top.ids.filter(k => !cfg.team.includes(k));
    if (rv) rv.hold = 1; /* 推荐配队栏保持原样 */
    edit(() => { cfg = myCfg(top.ids, top.ord, '', 1); sel = best(); ei = gi = cfg.team.indexOf(id); }, 1);
    $('note').innerHTML = `${CHARS[id].name}换了配置，${out.length ? `已把${out.map(k => CHARS[k].name).join('、')}换成更匹配的${inn.map(k => CHARS[k].name).join('、')}` : '已调整站位'}，队伍 DPS ${int(cur)} → ${int(top.dps)}。<button id="unswap">换回去</button>`;
  }, 350);
}

/* ---- 武器下拉框：逐把换上模拟，按这名角色自己的伤害从高到低排 ---- */
const wsort = [null, null, null]; let wjob = 0;
/* 套装图标合在一张图 sets.webp 里：8 列 5 行，按下面的顺序排 */
const SETI = ["冥途夜行之灯", "凌冽决断之心", "凝夜白霜", "剪心辑梦之影", "听唤语义之愿", "命理崩毁之弦", "啸谷长风", "失序彼岸之梦", "奔狼燎原之焰", "幽夜隐匿之帷", "彻空冥雷", "心怀明日之誓", "息界同调之律", "愿戴荣光之旅", "斑驳粉饰之沫", "无惧浪涛之勇", "星构寻辉之环", "此间永驻之光", "沉日劫明", "流云逝尽之空", "流金溯真之式", "浮星祛暗", "清邪荡煞之心", "焚羽猎魔之影", "熔山裂谷", "碎梦亡鬼之魇", "羽落空尘之歌", "茜染怀想之花", "荣斗铸锋之冠", "血棘权欲之路", "衔梦照世之心", "轻云出月", "逆光跃彩之约", "镜影流电之瞬", "长路启航之星", "隐世回光", "雪落无声之愿", "高天共奏之曲"];
const setImg = (k, c = 'sim') => { const i = SETI.indexOf(k); return i < 0 ? '' : `<span class="${c} si" aria-hidden="true" style="background-position:${(i % 8) / 7 * 100}% ${Math.floor(i / 8) / 4 * 100}%"></span>`; };
/* 首位声骸图标：同样拼成一张图；还没有图的用属性色圆点加首字代替 */
const ECHI = ["沉舰圣女", "失航机鲨", "角", "梦魇·燎照之骑", "辉萤军势", "梦魇·飞廉之猩", "梦魇·云闪之鳞", "梦魇·朔雷之鳞", "罗蕾莱", "无冠者", "梦魇·无常凶鹭", "异构武装", "梦魇·哀声鸷", "荣光节使", "叹息古龙", "荣耀狮像", "共鸣回响·芙露德莉斯", "无常凶鹭", "梦魇·赫卡忒", "赫卡忒", "伪作的神王", "海之女", "共鸣回响·梦魇亚当·重锤", "天傀劫煞", "万囮牢·朽躯", "千傀重楼", "封庭械囿", "共鸣回响·天演溯心", "迷胧幻蛾", "共鸣回响·达妮娅", "格洛犸图", "海维夏", "解形煞", "双极·星升辉铳", "双极·渊陨重锋", "绝息魄", "炉芯机骸", "辛吉勒姆", "无铭探索者", "共鸣回响·鸣式·虚造神型", "蚀脊龙", "共鸣回响·芬莱克", "共鸣回响·鸣式·利维亚坦", "鸣钟之龟", "无归的谬误"];
const echoImg = (k, c = 'sim') => { const i = ECHI.indexOf(k); return i < 0 ? `<span class="${c} se0" aria-hidden="true" style="--c:${EL[ECHOES[k]?.el] || 'var(--soft)'}"></span>` : `<span class="${c} se" aria-hidden="true" style="background-position:${(i % 8) / 7 * 100}% ${Math.floor(i / 8) / 5 * 100}%"></span>`; };
/* 合鸣套装和首位声骸的下拉框：浏览器自带的下拉框放不了图，所以自己画一个；背后还是原来的 select，选中后照常触发 change */
const ssBox = (id, attr, label, sel, cur, img, items) => `<div class="lb"><span id="${id}-l">${label}</span><div class="ss"><select id="${id}" ${attr} hidden>${sel}</select><button type="button" class="ssb" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="${id}-l">${img(cur)}<span>${cur}</span></button><div class="ssl" role="listbox" aria-labelledby="${id}-l" hidden>${items}</div></div></div>`;
const ssOpt = (k, cur, img, sfx) => `<button type="button" role="option" tabindex="-1" data-ssv="${k}" aria-selected="${k === cur}">${img(k)}<span>${k}</span>${sfx ? `<small>${sfx}</small>` : ''}</button>`;
const setSfx = k => SETS[k].one ? '1 件＋4 件同属性' : SETS[k].pair ? '3 件＋2 件同属性' : '';
const setSel = (id, attr, cur) => ssBox(id, attr, '合鸣套装', opts(SETS, cur), cur, setImg, Object.keys(SETS).map(k => ssOpt(k, cur, setImg, setSfx(k))).join(''));
const echoSel = (id, attr, cur) => ssBox(id, attr, '首位声骸', echoOpts(cur), cur, echoImg, echoGrp().map(([n, l]) => `<div class="ssg" role="presentation">${n}</div>` + l.map(k => ssOpt(k, cur, echoImg)).join('')).join(''));
const LAYN = { 43311: '43311（4-3-3-1-1）', 44111: '44111（4-4-1-1-1）' };
const wsrc = w => WIMG.has(w) ? 'wpn/' + encodeURIComponent(w) + '.webp' : '', wimg = (w, c = 'wim') => wsrc(w) ? `<img class="${c}" src="${wsrc(w)}" alt="" loading="lazy">` : `<span class="${c} s${WEAPONS[w]?.star || 5}" aria-hidden="true">${esc(w[0])}</span>`;
const wlabel = (id, w) => `${w}${SIG[id] === w ? '（专武）' : WEAPONS[w].star ? `（${WEAPONS[w].star} 星）` : ''}`;
function drawWs(i) {
  const id = cfg.team[i], g = cfg.gear[i], q = wsort[i]?.id === id ? wsort[i].l : Object.keys(WEAPONS).filter(w => WEAPONS[w].type === CHARS[id].weapon).sort((p, r) => (SIG[id] === r) - (SIG[id] === p)).map(w => [w, 0]);
  const html = q.map(([w, v]) => `<option value="${w}"${w === g.weapon ? ' selected' : ''}>${wlabel(id, w)}${v ? ' ' + int(v) : ''}</option>`).join('');
  for (const el of [$('cw' + i), ei === i ? $(`g${i}-weapon`) : null]) if (el && document.activeElement !== el && el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; } else if (el) el.value = g.weapon;
  const ic = $('cwi' + i); if (ic && ic.dataset.w !== g.weapon) { ic.dataset.w = g.weapon; ic.innerHTML = wimg(g.weapon); }
}
function sortWs() { /* 停手 0.2 秒后在后台算，不挡操作 */
  const job = ++wjob, todo = cfg.team.flatMap((id, i) => Object.keys(WEAPONS).filter(w => WEAPONS[w].type === CHARS[id].weapon).map(w => [i, w])), out = [[], [], []], snap = clone(cfg); let n = 0;
  setTimeout(function step() { if (job !== wjob) return; const t0 = performance.now();
    while (n < todo.length && performance.now() - t0 < 12) { const [i, w] = todo[n++], c = { ...snap, gear: snap.gear.map((g, k) => k === i ? { ...g, weapon: w } : g) }, r = Engine.run(c, { lite: 1 }); out[i].push([w, r.len ? r.by[i] / r.len : 0]); }
    if (n < todo.length) return setTimeout(step); out.forEach((l, i) => { wsort[i] = { id: snap.team[i], l: l.sort((p, q) => q[1] - p[1]) }; drawWs(i); }); }, 200);
}

/* ---- 配装：记住每名角色改过的配装 ---- */
/* book：当前队伍里改过的配装；typed：在“角色配装”里填过的声骸，换队后也留着；
   hold：点“恢复默认配装”前的配装。恢复默认只是临时看看，刷新页面或换队后用回 hold */
const remember = (i, part) => { const id = cfg.team[i], g = cfg.gear[i]; book[id] = clone(g); delete book[id].syn; if (part === 'w' && hold[id]) Object.assign(hold[id], { weapon: g.weapon, rank: g.rank, seq: g.seq }); else delete hold[id]; };
const echoPart = g => { const e = { s: clone(g.s) }; [...MEK, 'eauto', 'epin'].forEach(k => { if (g[k] !== undefined) e[k] = g[k]; }); if (g.tot) e.tot = clone(g.tot); return e; };
const putEcho = (g, e) => { delete g.eauto; delete g.epin; Object.assign(g, clone(e), { s: { ...g.s, ...e.s } }); if (g.smode === 'tot') g.eauto = false; return g; };
const noteEcho = (i, num) => { const id = cfg.team[i]; if (num || typed[id] || !mineSet.e[id]) typed[id] = echoPart(cfg.gear[i]); };
const userEcho = id => { if (typed[id]) return typed[id]; const g = meGear(id); return g && echoPart(g); };
/* 玩家换队、点推荐时用的配装：先用这支队伍里改过的，再用玩家录入过的声骸；开着“按我的阵容算”时，链数和武器也按“我的阵容”。
   mode 是 3+1、6+1、高链推荐时，1 号位按那个链数和专武；stay 表示不离开当前队伍（临时恢复的默认配装继续有效） */
function myCfg(ids, ord, mode, stay) {
  const mine = (ownMode || mode === 'own') && ownAny(), now = stay ? id => cfg.team.indexOf(id) : () => -1, kept = id => { const b = stay && book[id] || (now(id) >= 0 && !hold[id] ? cfg.gear[now(id)] : null) || hold[id] || book[id]; return b && !(b.syn && mine) ? b : null; }, has = id => mine && mineSet.c[id] !== undefined;
  const c = Engine.team(ids, ord, ids.map(id => kept(id)?.seq ?? (has(id) ? mineSet.c[id] : undefined))), l = ids.filter(id => has(id) && Object.keys(mineSet.w).length), ws = ownWs(l);
  ids.forEach((id, i) => { const k = kept(id); if (k) { c.gear[i] = clone(k); delete c.gear[i].syn; return; }
    const g = c.gear[i], e = mine || !ownAny() ? userEcho(id) : null, w = ws[l.indexOf(id)]; if (has(id)) g.seq = mineSet.c[id]; if (w) { g.weapon = wBase(w); g.rank = wStar(w) === 3 ? 5 : wRank(w) ?? 1; } if (e) putEcho(g, e); });
  if (cfg) { c.enemy = clone(cfg.enemy); c.inc = cfg.inc; } return c;
}
/* 主流配队用的默认配装：全员 0 链、1 阶、默认声骸；3+1、6+1、高链推荐时 1 号位按那个链数和专武 */
const stdCfg = (ids, ord, mode) => { const n = mode === 'six' ? 6 : mode === 'three' ? 3 : mode === 'high' ? MAIN_AT[ids[0]] ?? 6 : 0, c = n ? makeSix(ids, ord, n) : Engine.team(ids, ord); if (cfg) { c.enemy = clone(cfg.enemy); c.inc = cfg.inc; } return c; };
/* 现在这名角色用的是默认配装、而玩家录入过自己的：按钮改成“用回我的配装” */
const ownGear = i => { const id = cfg.team[i]; if (book[id] || hold[id] || mineSet.c[id] === undefined && !userEcho(id)) return null; const g = myCfg(cfg.team, cfg.ord, 'own').gear[i], k = x => JSON.stringify([x.weapon, x.rank, x.seq, x.smode || '', x.smode === 'tot' ? cleanTot(x.tot) : x.s]); return k(g) !== k(cfg.gear[i]) ? g : null; };
/* 换队之后：临时恢复的默认配装作废，用回玩家自己的 */
const backOwn = () => cfg.team.forEach(id => { if (hold[id]) { book[id] = hold[id]; delete hold[id]; } });
const build = (ids, ord) => { const c = Engine.team(ids, ord, ids.map(id => book[id]?.seq)); ids.forEach((id, i) => { if (book[id]) c.gear[i] = clone(book[id]); }); if (cfg) { c.enemy = clone(cfg.enemy); c.inc = cfg.inc; } return c; };
function drawTeam() {
  $('etab').innerHTML = cfg.team.map((id, i) => `<button data-e="${i}" class="ebt${i === ei ? ' on' : ''}" aria-pressed="${i === ei}" style="--e:${EL[CHARS[id].el]}">${face(id)}<span>${CHARS[id].name}</span></button>`).join('') + '<button id="gdef">恢复默认配装</button>';
  const i = ei, id = cfg.team[i], c = CHARS[id], g = cfg.gear[i], L = (k, n, h) => `<label for="g${i}-${k}">${n}${h}</label>`;
  const S = (k, n, o, f) => L(k, n, `<select id="g${i}-${k}" data-i="${i}" data-k="${k}">${opts(o, String(g[k]), f)}</select>`);
  const ws = Object.fromEntries(Object.entries(WEAPONS).filter(([, w]) => w.type === c.weapon));
  $('team').innerHTML = `<div class="ch c${i}"><div class="wide"><h3>武器与共鸣链</h3><div class="g3">${S('weapon', '武器', ws)}${S('rank', '谐振阶数', { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, k => k + ' 阶')}${S('seq', '共鸣链', { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 }, k => k + ' 链')}</div></div>
    ${ocrUI('gm')}<div class="wide"><h3>声骸</h3><p class="hint" id="thint"></p><div class="g3">${S('lay', '声骸布局', LAYN, k => LAYN[k])}${setSel(`g${i}-set`, `data-i="${i}" data-k="set"`, g.set)}${echoSel(`g${i}-echo`, `data-i="${i}" data-k="echo"`, String(g.echo))}</div><div class="plans" id="plans" aria-live="polite"></div>${effNote}<div class="g3 tg">${totHTML(totOf(id, g), c.el, 'main', `g${i}-`, id)}</div></div>
    <div class="wide"><h3>角色面板</h3><div class="pan num" id="pan"></div></div></div>`;
  drawPlans(); syncTot(); if (gocr.oc?.miss && gocr.id === id) gocr.oc.miss.forEach(k => $(`g${i}-t${k}`)?.classList.add('ocrmiss'));
}
/* 默认配装跟着武器、布局变，表里的总加成同步刷新；玩家填过的不动 */
function syncTot() { const id = cfg.team[ei], g = cfg.gear[ei], h = $('thint'); if (!h) return;
  const hd = $('gdef'); if (hd) hd.textContent = hold[id] || ownGear(ei) ? '用回我的配装' : '恢复默认配装';
  h.textContent = hold[id] ? '临时用默认配装，刷新或换队后用回你录入的。' : g.smode === 'tot' ? '按你填的数计算，已包含主副词条，不含武器和套装效果。' : `现在是默认声骸。照着游戏里${CHARS[id].name}的“声骸 → 属性总览”改成你自己的，没有的项填 0。`;
  if (g.smode === 'tot') return; const T = totFrom(id, g); for (const k of TOTK) { const e = $(`g${ei}-t${k}`); if (e && document.activeElement !== e) e.value = T[k]; } const l = $(`g${ei}-lay`); if (l) l.value = g.lay || '43311'; }
const drawPan = () => { const p = R.panel[ei], c = CHARS[cfg.team[ei]], e = R.energy?.[ei], r = (n, v) => `<span>${n}<b>${v}</b></span>`; $('pan').innerHTML = r('攻击', int(p.atk)) + r('生命', int(p.hp)) + r('暴击', pct(p.cr)) + r('暴伤', pct(p.cd)) + r('共鸣效率', pct(p.er)) + r(c.el + '加成', pct((p.m['el:' + c.el] || 0) + (p.m.all || 0))) + (e ? `<span class="${e.r < .97 ? 'enlow' : ''}" title="按 WuwaLAB 的逐动作回能数据，算上场下分得的一半，每轮放一次大招要这么多共鸣效率">放大招需<b>${pct(e.need)}</b></span>` : ''); };

const SK = ['cr', 'cd', 'atk', 'fatk', 'hp', 'er', 'ty'];

/* ---- 声骸方案：每名角色比较 43311 和 44111，各取主词条最优的一套，按队伍 DPS 排。差距超过 10% 只显示高的那套 ---- */
let plans = [null, null, null], planKey = '', planJob = 0, planT = 0, planRuns = 0;
const gkey = () => JSON.stringify([cfg.team, cfg.ord, cfg.gear, cfg.steps, cfg.enemy, cfg.inc]);
const MAINK = ['lay', 'c4', 'c4b', 'c3a', 'c3b', 'c1'], strip = p => Object.fromEntries(MAINK.filter(k => p[k] !== undefined).map(k => [k, p[k]]));
const same = (g, p) => (g.lay || '43311') === p.lay && g.c4 === p.c4 && g.c1 === p.c1 && (p.lay === '44111' ? (g.c4b || g.c4) === p.c4b : g.c3a === p.c3a && g.c3b === p.c3b || g.c3a === p.c3b && g.c3b === p.c3a);
function schedPlans() { clearTimeout(planT); if (gkey() === planKey) return drawPlans(); planT = setTimeout(runPlans, 300); }
async function runPlans() {
  const job = ++planJob, key0 = gkey(), snap = clone(cfg), out = [null, null, null], idle = () => new Promise(ok => setTimeout(ok)); let t0 = performance.now();
  for (let i = 0; i < 3; i++) { if (snap.gear[i].smode === 'tot') continue; const { out: lays, ers } = Engine.layouts(snap.team[i]), best = {};
    for (const L in lays) for (const p of lays[L]) {
      if (performance.now() - t0 > 14) { await idle(); if (job !== planJob) return; t0 = performance.now(); }
      const c = { ...snap, gear: snap.gear.map((g, k) => k === i ? { ...g, ...p } : g) }, r = Engine.run(c, { lite: 1 });
      if (!r.warn.length && (!best[L] || r.dps > best[L].dps)) best[L] = { ...p, dps: r.dps, own: r.len ? r.by[i] / r.len : 0 }; }
    const g = snap.gear[i], list = Object.values(best).sort((p, q) => q.dps - p.dps), ok = g.epin ? list.filter(p => p.lay === g.epin) : ers ? list.filter(p => p.lay === '43311') : list;
    out[i] = { id: snap.team[i], list, ers, rec: (ers ? list.filter(p => p.lay === '43311') : list)[0]?.lay }; if (g.eauto !== false && ok[0]) Object.assign(g, strip(ok[0])); }
  if (job !== planJob || gkey() !== key0) return; plans = out;
  if (JSON.stringify(snap.gear) !== JSON.stringify(cfg.gear) && planRuns++ < 3) { cfg.gear = snap.gear; cfg.team.forEach((k, i) => { if (book[k]) { const y = book[k].syn; book[k] = clone(cfg.gear[i]); if (y) book[k].syn = 1; } }); calc(); drawTeam(); drawPan(); }
  else { planKey = gkey(); drawPlans(); }
}
function drawPlans() {
  const el = $('plans'); if (!el) return; const P = plans[ei], id = cfg.team[ei], g = cfg.gear[ei], c = CHARS[id];
  if (g.smode === 'tot' || !P || P.id !== id) { el.innerHTML = ''; return; } /* 填了自己的声骸就不再推荐主词条 */
  if (!P.list.length) { el.innerHTML = ''; return; }
  const [a, b] = P.list, show = b && a.dps / b.dps - 1 <= .1 ? [a, b] : [a];
  el.innerHTML = `<p class="hint">推荐主词条（按现在的队友、链数和武器算，点一套换上）</p><div class="pl">` +
    show.map(p => `<button data-pl="${p.lay}" class="${same(g, p) ? 'on' : ''}" aria-pressed="${same(g, p)}"><b>${p.lay}${p.lay === P.rec ? '<i>推荐</i>' : ''}</b><span>${Engine.echoText(p, c.el)}</span><em class="num">队伍 DPS ${int(p.dps)}　自身 ${int(p.own)}</em>${P.ers && p.lay === '44111' ? '<small>没有 3 费共鸣效率，实战里大招可能转不过来</small>' : ''}</button>`).join('') + '</div>';
}

/* ---- 推荐配队：逐队模拟，用玩家自己的配装和敌人设置 ---- */
const keyOf = () => JSON.stringify([book, cfg.enemy, cfg.inc]), keyRec = () => JSON.stringify([cfg.enemy, cfg.inc]); /* 推荐配队只随敌人设置变 */
/* 0+1 配队推荐（原主力输出配队）：主力输出站 1 号位、全队伤害最高，按你记住的配装算；默认配装的结果在 recs.js 里 */
let recKey = '', recList = [], recJob = 0;
function search(tick) { /* 分块计算，不卡页面 */
  const key = keyRec(); if (key === recKey && recList.length) return Promise.resolve(recList);
  try { const c = JSON.parse(localStorage.getItem('wuwa-rec')); if (c && c.k === VERSION + key && Array.isArray(c.l) && c.l.every(x => Array.isArray(x.ids) && x.ids.length === 3 && x.ids.every(i => Object.hasOwn(CHARS, i)))) { recList = c.l; recKey = key; return Promise.resolve(recList); } } catch {} /* 上次算过就直接用 */
  /* 默认配装的结果已经算好放在 recs.js；玩家改过配装的角色只重算相关队伍，改过敌人则全部重算 */
  const mine = new Set(), std = typeof RECS !== 'undefined' && RECS.v === VERSION && RECS.env === JSON.stringify([Engine.team(DEFAULT_TEAM).enemy, 'auto']) && JSON.stringify([cfg.enemy, cfg.inc]) === RECS.env;
  const keep = std ? RECS.l.map(([i, j, k, o, dps]) => ({ ids: [i, j, k].map(n => RECS.k[n]), ord: ORDS[o], dps })).filter(x => !x.ids.some(i => mine.has(i))) : [];
  if (std && !mine.size) { recList = keep; recKey = key; return Promise.resolve(recList); }
  const job = ++recJob, todo = [], best = new Map(), any = id => !ROLES.main.includes(id) && !ROLES.sub.includes(id) && !ROLES.heal.includes(id);
  const all = Object.keys(CHARS), M = all.filter(k => fit[0](k) || any(k)), S = all.filter(k => ROLES.sub.includes(k) || any(k)), H = ROLES.heal; /* 没写定位的角色主力输出、副C 都试 */
  for (const m of M) for (const x of S) for (const y of (ROLES.heal.includes(m) ? Y3(m) : H)) if (new Set([m, x, y].map(who)).size === 3 && (!std || mine.has(m) || mine.has(x) || mine.has(y))) { todo.push([[m, x, y], ORDS[0]]); if (ROLES.sub.includes(y)) todo.push([[m, x, y], ORDS[1]]); }
  return new Promise(ok => { let n = 0; (function step() { if (job !== recJob) return ok(null); const t0 = performance.now();
    while (n < todo.length && performance.now() - t0 < 24) { const [ids, ord] = todo[n++], r = Engine.run(pure(ids, ord), { lite: 1 }); if (r.warn.length || !LEAD(ids, r.by)) continue; /* 主力输出 得是队里伤害最高的（两用角色见 LEAD） */ const k = ids[0] + '|' + [ids[1], ids[2]].sort(), o = best.get(k); if (!o || r.dps > o.dps) best.set(k, { ids, ord, dps: r.dps }); }
    tick?.(n / todo.length); if (n < todo.length) return setTimeout(step); recList = keep.concat([...best.values()]).sort((p, q) => q.dps - p.dps); recKey = key; try { localStorage.setItem('wuwa-rec', JSON.stringify({ k: VERSION + key, l: recList })); } catch {} ok(recList); })(); });
}
const topOf = (id, mode) => recList.filter(x => mode === 'main' ? x.ids[0] === id : x.ids.indexOf(id) > 0);
/* ---- 推荐配队三种：0+1（不指定主力输出，按总 DPS）、副C变主力输出、主力输出 6+1。敌人是默认设置时直接用 recs.js，改过敌人就现算 ---- */
const MS = [...new Set(ROLES.main.concat(ROLES.sub))], HL = ROLES.heal, ok3 = ids => new Set(ids.map(who)).size === 3, ordsOf = y => ROLES.sub.includes(y) ? [ORDS[0], ORDS[1]] : [ORDS[0]];
const topIdx = r => r.by.indexOf(Math.max(...r.by)), MODE = { all: '配队推荐', sub: '副C变主力输出推荐配队', three: '主力输出 3+1 配队推荐', six: '主力输出 6+1 配队推荐', high: '高链副C配队推荐', tune: '调整配置后更匹配的队伍' };
const stdRecs = () => typeof RECS !== 'undefined' && RECS.v === VERSION && RECS.x && RECS.t && RECS.h && JSON.stringify([cfg.enemy, cfg.inc]) === RECS.env;
const pure = (ids, ord) => { const c = Engine.team(ids, ord); c.enemy = clone(cfg.enemy); c.inc = cfg.inc; return c; }; /* 全员 0 链、1 阶、默认配装 */
const makeSix = (ids, ord, n = 6) => { const c = Engine.team(ids, ord, [n, 0, 0]), g = c.gear[0]; g.seq = n; g.rank = 1; if (SIG[ids[0]]) g.weapon = SIG[ids[0]]; c.enemy = clone(cfg.enemy); c.inc = cfg.inc; return c; };
const uniq = (l, f) => { const seen = new Set(); return l.filter(x => { const q = f(x); return !seen.has(q) && seen.add(q); }); };
const unpack = ([i, j, k, o, dps, t]) => ({ ids: [i, j, k].map(n => RECS.k[n]), ord: ORDS[o], dps, t });
const of01 = k => topOf(k, ROLES.main.includes(k) ? 'main' : 'sub'); /* 主力输出：他站 1 号位的队伍；其他角色：他当队友的队伍 */
const list01 = (k, tick) => search(tick).then(l => l && of01(k).slice(0, 4));
/* 高链主C：这名角色按 MAIN_AT 的链数、专武 1 阶，队友 0+1，只收他伤害最高的队伍 */
const makeHigh = k => (ids, ord) => makeSix(ids, ord, MAIN_AT[k] ?? 6), make3 = (ids, ord) => makeSix(ids, ord, 3);
function listHigh(k, tick) {
  if (stdRecs()) return Promise.resolve((RECS.h[k] || []).map(x => ({ ...unpack(x), t: 0 })));
  const todo = []; for (const x of MS) for (const y of Y3(k)) if (x !== k && ok3([k, x, y])) for (const o of ordsOf(y)) todo.push([[k, x, y], o]);
  return crunch(todo, tick, (r, ids) => LEAD(ids, r.by), 'rec', makeHigh(k)).then(l => l && uniq(l, x => x.ids.slice(1).sort().join()).slice(0, 4));
}
function listThree(k, tick) {
  if (stdRecs()) return Promise.resolve((RECS.t[k] || []).map(x => ({ ...unpack(x), t: 0 })));
  const todo = []; for (const x of MS) for (const y of Y3(k)) if (x !== k && ok3([k, x, y])) for (const o of ordsOf(y)) todo.push([[k, x, y], o]);
  return crunch(todo, tick, (r, ids) => LEAD(ids, r.by), 'rec', make3).then(l => l && uniq(l, x => x.ids.slice(1).sort().join()).slice(0, 4));
}
function listSix(k, tick) {
  if (stdRecs()) return Promise.resolve((RECS.x[k] || []).map(x => ({ ...unpack(x), t: 0 })));
  const todo = []; for (const x of MS) for (const y of Y3(k)) if (x !== k && ok3([k, x, y])) for (const o of ordsOf(y)) todo.push([[k, x, y], o]);
  return crunch(todo, tick, (r, ids) => LEAD(ids, r.by), 'rec', makeSix).then(l => l && uniq(l, x => x.ids.slice(1).sort().join()).slice(0, 4));
}
/* 副C当主力输出：默认配装的结果在 recs.js 里；改过配装时现算 */
const asMainStd = k => !Object.keys(book).length && typeof RECS !== 'undefined' && RECS.v === VERSION && RECS.s && JSON.stringify([cfg.enemy, cfg.inc]) === RECS.env;
const fromRecs = l => (l || []).map(([i, j, k, o, dps]) => ({ ids: [i, j, k].map(n => RECS.k[n]), ord: ORDS[o], dps }));
function asMain(k, tick) {
  if (asMainStd(k)) return Promise.resolve(fromRecs(RECS.s[k]));
  const S = ROLES.sub.concat(ROLES.heal.filter(h => !ROLES.sub.includes(h))), todo = [];
  for (const x of S) for (const y of Y3(k)) if (new Set([k, x, y].map(who)).size === 3) { todo.push([[k, x, y], ORDS[0]]); if (ROLES.sub.includes(y)) todo.push([[k, x, y], ORDS[1]]); }
  return crunch(todo, tick, () => true).then(l => l && uniq(l.sort((p, q) => q.top - p.top || q.dps - p.dps), x => x.ids.slice(1).sort().join()).slice(0, 4)); /* 先选这名角色伤害最高的队伍 */
}
/* 分块逐队模拟，不卡页面；keep 决定一队算不算数 */
const crunchJob = {};
function crunch(todo, tick, keep, lane = 'a', make = build) {
  const job = crunchJob[lane] = (crunchJob[lane] || 0) + 1, best = new Map(); let n = 0;
  return new Promise(ok => (function step() { if (job !== crunchJob[lane]) return ok(null); const t0 = performance.now();
    while (n < todo.length && performance.now() - t0 < 24) { const [ids, ord] = todo[n++], r = Engine.run(make(ids, ord), { lite: 1 }); if (r.warn.length || !keep(r, ids)) continue; const key = ids.join(), o = best.get(key); if (!o || r.dps > o.dps) best.set(key, { ids, ord, dps: r.dps, top: LEAD(ids, r.by), t: topIdx(r) }); }
    tick?.(n / todo.length); if (n < todo.length) return setTimeout(step); ok([...best.values()].sort((p, q) => q.dps - p.dps)); })());
}
/* 推荐配队常驻：默认显示 1 号位角色的 0+1 推荐；玩家点过的推荐、自动换人给的备选会保留到队伍变了为止 */
let recFor = '';
function autoRecs() {
  if (rv && (rv.hold || cfg.team.includes(rv.id))) return; const k = cfg.team[0], key = k + keyOf(); if (recFor === key) return; recFor = key; rv = null;
  list01(k).then(l => { if (cfg.team[0] !== k || !l?.length || rv) return; rv = { id: k, mode: 'all', list: l }; drawRecs(); });
}
const RNOTE = { all: '', sub: '这名角色站 1 号位，优先选他自己伤害最高的队伍', three: n => `${n} 3 链、专武 1 阶，队友 0+1，只收${n}伤害最高的队伍`, six: n => `${n} 6 链、专武 1 阶，队友 0+1，只收${n}伤害最高的队伍`, high: (n, id) => `${n} ${MAIN_AT[id]} 链、专武 1 阶，队友 0+1，只收${n}伤害最高的队伍`, tune: '按你现在的配装算' };
function drawRecs() {
  autoRecs(); if (!rv) { $('recs').innerHTML = `<p><span>正在计算 <b>${CHARS[cfg.team[0]].name}</b> 的推荐配队…</span></p>`; return; }
  /* 推荐栏跟着玩家当前的配置算：改过链数、武器的角色按改过的算，其余按 0 链、1 阶；算完按 DPS 重新排序 */
  const l = rv.list, now = cfg.team.join(), live = true, nm = CHARS[rv.id].name;
  l.forEach(x => { if (x.ids.join() === now && R) { x.show = R.dps; x.t = topIdx(R); } else { const r = Engine.run(barCfg(x), { lite: 1 }); x.show = r.dps; x.t = topIdx(r); } });
  l.sort((p, q) => q.show - p.show);
  /* 主流配队：社区公认的标准阵容，单独一排放在 DPS 推荐上面；DPS 推荐里有同一队就不再重复显示 */
  let ms = null; if (rv.mode === 'all') { const t = META.find(t => t[0] === rv.id) || META.find(t => t.includes(rv.id));
    if (t && t.every(k => CHARS[k])) { const i = l.findIndex(x => x.ids.join() === t.join()); if (i >= 0) ms = l.splice(i, 1)[0];
      else { ms = { ids: t.slice(), ord: ORDS[0] }; const r = Engine.run(barCfg(ms), { lite: 1 }); ms.show = r.dps; ms.t = topIdx(r); } } }
  rv.ms = ms;
  const note = typeof RNOTE[rv.mode] === 'function' ? RNOTE[rv.mode](nm, rv.id) : RNOTE[rv.mode];
  const own = ownMode && ownAny(), oBtn = ownAny() ? `<button id="rown" class="rown${own ? ' on' : ''}" role="switch" aria-checked="${own}" title="链数、武器和声骸按你录入的算；没记录的角色按 0 链、1 阶专武、默认声骸"><i></i><span>按我的阵容算</span></button>` : '';
  const chip = (x, r, hot) => `<button data-r="${r}" class="${x.ids.join() === now ? 'on' : ''}"><span class="tri">${x.ids.map(face).join('')}</span><span class="num rt">${x.ids.map(k => CHARS[k].name).join(' ')}<br><b>${int(x.show)}</b>${hot ? '<em>主流</em>' : ''}${x.t >= 0 && x.ids[x.t] !== rv.id && !hot ? `<small class="mc">实际主力输出：${CHARS[x.ids[x.t]].name}</small>` : ''}</span></button>`;
  $('recs').innerHTML = `<p class="rh"><span><b>${nm}</b> 的${MODE[rv.mode]}</span>${oBtn}</p>${note ? `<small class="rn">${note}</small>` : ''}<div class="row">${ms ? chip(ms, 'm', 1) : ''}${l.map((x, i) => chip(x, i)).join('')}</div>`;
}
/* 推荐栏可以切到“按我的阵容”：队伍里每个人按你记录的链数、配装算，武器从你拥有的里挑（专武优先，不重复用同一把） */
const OWN_KEY = 'wuwa-own2'; let ownMode = (() => { try { return localStorage.getItem(OWN_KEY) === '1'; } catch { return false; } })(); /* 推荐栏默认按默认配装算，玩家自己打开才按“我的阵容”算 */
const ownAny = () => Object.keys(mineSet.c).some(k => CHARS[k]);
const ownWs = ids => { const used = wUsed(); return ids.map(id => { const ty = CHARS[id].weapon, sig = SIG[id], l = [sig && mineSet.w[sig] !== undefined ? sig : null, ...ownW().filter(w => w !== sig && WEAPONS[w]?.type === ty).sort((p, q) => SUPP.has(id) ? suppScore(id, q) - suppScore(id, p) : wStar(q) - wStar(p) || WEAPONS[q].atk - WEAPONS[p].atk)].filter(Boolean);
  const w = l.find(w => wStar(w) === 3 || !used.has(w)) || fall3(ty); used.add(w); return w; }); };
const HYP = ['six', 'three', 'high'], barCfg = x => ownMode && ownAny() ? myCfg(x.ids, x.ord) : stdCfg(x.ids, x.ord, rv?.mode);
/* 从“主流配队”点进来：全部用默认配装，不带玩家录入的；玩家录入的数据还在，角色配装里可以换回来 */
function load(x, mode) {
  edit(() => { ownMode = false; x.ids.forEach(id => { delete book[id]; delete hold[id]; }); cfg = stdCfg(x.ids, x.ord, mode); if (HYP.includes(mode)) { remember(0); book[x.ids[0]].syn = 1; } sel = best(); ei = gi = 0; }, 1);
}

/* ---- 弹窗：选角色 / 推荐配队 ---- */
let dm = { t: 'pick', i: 0, el: '', mode: 'all' };
function dlgDraw() {
  $('dlg').classList.toggle('mx', dm.t === 'mx'); $('dtot').innerHTML = '';
  const tab = (v, n, on) => `<button data-v="${v}" class="${on ? 'on' : ''}" aria-pressed="${on}">${n}</button>`;
  if (dm.t === 'pick') {
    $('dt').textContent = `选择 ${dm.i + 1} 号位角色（${SPOT[dm.i]}）`; $('dtab').innerHTML = tab('', '全部', !dm.el) + Object.keys(EL).map(e => tab(e, e, dm.el === e)).join(''); $('dn').textContent = '适合这个位置的角色排在前面，其他角色也可以选。选已在队里的角色会交换位置，漂泊者一队只能带一种形态。';
    const l = Object.keys(CHARS).filter(k => !dm.el || CHARS[k].el === dm.el), ok = k => fit[dm.i](k) || role(k) === '任意位置', cell = k => { const at = cfg.team.indexOf(k), twin = at < 0 && cfg.team.findIndex(x => who(x) === who(k)); return `<button data-c="${k}" aria-current="${at === dm.i}">${face(k)}${CHARS[k].name}<small>${at >= 0 ? '已在 ' + (at + 1) + ' 号位' : twin !== false && twin >= 0 ? '替换 ' + (twin + 1) + ' 号位形态' : role(k)}</small></button>`; };
    $('dg').innerHTML = [['适合这个位置', l.filter(ok)], ['其他角色', l.filter(k => !ok(k))]].map(([n, g]) => g.length ? `<h3>${n}</h3>` + g.map(cell).join('') : '').join('') || '<p>暂时没有这个属性的角色。</p>';
  } else if (dm.t === 'seq') {
    const i = dm.i, id = cfg.team[i], now = cfg.gear[i].seq, at = k => Engine.run({ ...cfg, gear: cfg.gear.map((g, q) => q === i ? { ...g, seq: k } : g) }, { lite: 1 }).dps;
    $('dt').textContent = `${CHARS[id].name}的共鸣链`; $('dtab').innerHTML = ''; $('dn').textContent = '选你拥有的链数，前面各链的效果会一起算上。右边是换成这个链数后的队伍 DPS。';
    $('dg').innerHTML = '<div class="sqs">' + [0, 1, 2, 3, 4, 5, 6].map(k => { const q = k && CHAINS[id][k - 1]; return `<button data-q="${k}" aria-current="${k === now}"><b>${k} 链</b><span>${k ? q[0] + (q[1] || SEQX[id]?.includes(k) ? '' : '<small>不影响伤害，或没有模拟</small>') : '没有共鸣链'}</span><i class="num">${int(at(k))}</i></button>`; }).join('') + '</div>';
  } else if (dm.t === 'view') { viewDraw();
  } else if (dm.t === 'wv') { wpnDraw();
  } else if (dm.t === 'tw') { twDraw(twS.mine && twS.key === twKeyNow() ? undefined : 'run');
  } else if (dm.t === 'mx') { mxDraw(mx.tab === 'task' || mx.res && mx.key === mxKeyNow() ? undefined : 'run');
  } else if (dm.t === 'mine' && dm.ge) { meDraw();
  } else if (dm.t === 'mine') {
    const m = dm.mm || 'c', tb = (v, n) => `<button data-mv="${v}" class="${m === v ? 'on' : ''}" aria-pressed="${m === v}">${n}</button>`;
    const f = m === 'c' ? dm.mfc || '' : dm.mfw || '', ft = (v, n) => `<button data-mf="${v}" class="${f === v ? 'on' : ''}" aria-pressed="${f === v}">${n}</button>`; /* 共鸣者按属性筛、武器按类型筛 */
    $('dt').textContent = '我的阵容'; if (m === 'io') { $('dtab').innerHTML = tb('c', '共鸣者') + tb('w', '武器') + tb('r', '推荐配队') + tb('io', '导出 / 导入'); $('dn').textContent = '把下面的阵容代码复制给别人（或发给开发者排查问题），对方粘贴到导入框里就能得到同样的阵容。代码里只有角色、链数、武器、阶数和你填写的配装，没有任何账号信息。';
      $('dg').innerHTML = `<div class="mio"><h3>导出</h3><textarea id="mexp" readonly rows="4" aria-label="阵容代码">${esc(mineCode())}</textarea><div class="row"><button id="mcopy" class="on">复制代码</button><span id="mcopied" class="hint"></span></div><h3>导入</h3><textarea id="mimp" rows="4" placeholder="粘贴阵容代码" aria-label="粘贴阵容代码"></textarea><div class="row"><button id="mimport">导入（会替换现在的阵容）</button><span id="mimpmsg" class="hint"></span></div></div>`; return; }
    if (m === 'r') { const fr = dm.mfr || '', fb = (v, n) => `<button data-mf="${v}" class="${fr === v ? 'on' : ''}" aria-pressed="${fr === v}">${n}</button>`; $('dtab').innerHTML = tb('c', '共鸣者') + tb('w', '武器') + tb('r', '推荐配队') + tb('io', '导出 / 导入') + '<span class="br"></span>' + fb('', '全部属性') + Object.keys(EL).map(e => fb(e, e)).join(''); return mrOpen(); } $('dtab').innerHTML = tb('c', '共鸣者') + tb('w', '武器') + tb('r', '推荐配队') + tb('io', '导出 / 导入') + `<button id="mreset" class="rs">${m === 'c' ? '重置共鸣者' : '重置武器'}</button>` + '<span class="br"></span>' + (m === 'c' ? ft('', '全部属性') + Object.keys(EL).map(e => ft(e, e)).join('') : ft('', '全部类型') + WT.map(t => ft(t, t)).join('')); $('dn').innerHTML = mineNote();
    $('dg').innerHTML = m === 'c' ? Object.keys(EL).filter(e => !f || e === f).map(e => { const l = Object.keys(CHARS).filter(k => CHARS[k].el === e); return l.length ? `<h3>${e}</h3>` + l.map(k => mineCell('c', k)).join('') : ''; }).join('')
      : WT.filter(t => !f || t === f).map(t => { const l = Object.keys(WEAPONS).filter(w => WEAPONS[w].type === t && wStar(w) >= 4).sort((p, q) => wStar(q) - wStar(p)); /* 3 星武器不显示 */ return l.length ? `<h3>${t}</h3>` + l.map(w => mineCell('w', w)).join('') : ''; }).join('');
  } else {
    if (dm.mode !== 'six' && dm.mode !== 'three' && dm.mode !== 'high') dm.mode = 'all'; const f = dm.rel || '', ftab = (v, n) => `<button data-f="${v}" class="${f === v ? 'on' : ''}" aria-pressed="${f === v}">${n}</button>`;
    $('dt').textContent = '主流配队'; $('dtab').innerHTML = tab('all', '配队推荐', dm.mode === 'all') + tab('three', '主力输出3+1 DPS配队推荐', dm.mode === 'three') + tab('six', '主力输出6+1 DPS配队推荐', dm.mode === 'six') + tab('high', '高链副C配队推荐', dm.mode === 'high') + '<span class="br"></span>' + ftab('', '全部属性') + Object.keys(EL).map(e => ftab(e, e)).join('');
    const ok = dm.mode === 'all' ? recKey === keyRec() && recList.length : stdRecs(), val = k => !ok ? 0 : dm.mode === 'all' ? of01(k)[0]?.dps : (dm.mode === 'high' ? RECS.h : dm.mode === 'three' ? RECS.t : RECS.x)[k]?.[0]?.[4];
    const sel = l => { const r = l.filter(k => !f || CHARS[k].el === f).map(k => [k, val(k)]); if (ok) r.sort((p, q) => (q[1] || 0) - (p[1] || 0)); return r; };
    const HI = Object.keys(MAIN_AT), groups = dm.mode === 'all' ? [['主力输出', ROLES.main], ['其他', Object.keys(CHARS).filter(k => !ROLES.main.includes(k))]] : dm.mode === 'high' ? [['', HI]] : dm.mode === 'three' ? [['主力输出', ROLES.main]] : [['主力输出', ROLES.main], ['高链副C', HI]];
    $('dn').innerHTML = '<span>' + { all: '数字按全员 0 链、1 阶、默认声骸算；选中后也用这套默认配装，要用自己的配装，到“我的阵容”的推荐配队里点。上面是主力输出：换成他站 1 号位、全队伤害最高的最强队伍。下面是其他角色：换成带上他的最强队伍。', three: '这名角色 3 链、专武 1 阶，队友 0 链 1 阶；选中后声骸也用默认的。点头像，主页会换成他当主力输出（全队伤害最高）时总 DPS 最高的队伍。', six: '这名角色 6 链、专武 1 阶，队友 0 链 1 阶；选中后声骸也用默认的。点头像，主页会换成他当主力输出（全队伤害最高）时总 DPS 最高的队伍。', high: '这些角色平时是副C，到头像下标的链数后可以当主力输出：站 1 号位、自己是全队伤害最高，而且队伍 DPS 不低于他当队友时最强队伍的 80%（按本站模型算）。按这个链数、专武 1 阶计算，队友 0 链 1 阶；选中后声骸也用默认的。点头像，主页会换成他当主力输出时总 DPS 最高的队伍。' }[dm.mode] + '</span>' + (ok ? ' <span>数字是最高队伍 DPS。</span>' : dm.mode === 'all' ? '<progress id="pg" max="1" value="0" aria-label="计算进度"></progress>' : ' <span>你改过敌人设置，点头像后现算。</span>');
    const cell = ([k, v]) => `<button data-c="${k}"${ok && !v ? ' disabled' : ''}>${face(k)}${CHARS[k].name}<small class="num">${dm.mode === 'high' ? MAIN_AT[k] + ' 链 · ' : ''}${ok ? v ? int(v) : '无可用队伍' : dm.mode === 'all' ? '计算中' : '点击计算'}</small></button>`;
    $('dg').innerHTML = groups.map(([n, l]) => { const r = sel(l); return r.length ? (n ? `<h3>${n}</h3>` : '') + r.map(cell).join('') : ''; }).join('') || '<p>暂时没有这个属性的角色。</p>';
  }
}
/* ---- 我的阵容：记录玩家拥有的共鸣者（链数）和武器（阶数），存在浏览器里，关掉网页再打开也还在 ---- */
const MINE_KEY = 'wuwa-mine', mineSet = (() => { try { const v = fixN(localStorage.getItem(MINE_KEY)); if (v && typeof v === 'object') return { c: v.c || {}, w: v.w || {}, wx: v.wx && typeof v.wx === 'object' ? v.wx : Object.fromEntries(Object.entries(v.wn || {}).filter(([k, n]) => v.w?.[k] !== undefined && +n > 1).map(([k, n]) => [k, Array(Math.min(5, +n) - 1).fill(v.w[k])])), e: v.e && typeof v.e === 'object' ? v.e : {} }; } catch {} return { c: {}, w: {}, wx: {}, e: {} }; })();
/* 同一把武器可以有好几把，每把阶数可以不同：w 记第 1 把的阶数，wx 记第 2 把起的阶数。
   分配武器时每一把当成单独的一件（第 2 把起写成“名字#2”），算伤害前再换回原名和那一把的阶数 */
const wBase = t => String(t).replace(/#\d+$/, '');
const wRank = t => { const m = String(t).match(/^(.*)#(\d+)$/); return m ? mineSet.wx[m[1]]?.[m[2] - 2] : mineSet.w[t]; };
const ownW = () => Object.keys(mineSet.w).filter(w => WEAPONS[w]).flatMap(w => [w, ...(mineSet.wx[w] || []).map((_, i) => { const t = w + '#' + (i + 2); if (!(t in WEAPONS)) Object.defineProperty(WEAPONS, t, { value: WEAPONS[w], enumerable: false, configurable: true }); return t; })]);
const wCnt = w => mineSet.w[w] === undefined ? 0 : 1 + (mineSet.wx[w]?.length || 0);
const wUsed = (list = []) => new Set(list);
const saveMine = () => { try { localStorage.setItem(MINE_KEY, JSON.stringify(mineSet)); } catch {} if (cfg) save(); };
const wStar = w => WEAPONS[w].star || 5, WT = ['迅刀', '长刃', '佩枪', '臂铠', '音感仪'];
function mineCell(kind, k) {
  const own = kind === 'c' ? mineSet.c[k] : mineSet.w[k], on = own !== undefined, n = kind === 'c' ? 7 : 5, first = kind === 'c' ? 0 : 1, unit = kind === 'c' ? ' 链' : ' 阶';
  const opt = on ? Array.from({ length: n }, (_, q) => q + first).map(q => `<option value="${q}"${q === own ? ' selected' : ''}>${q}${unit}</option>`).join('') : '<option>—</option>';
  const name = kind === 'c' ? CHARS[k].name : k, head = kind === 'c' ? face(k) : wsrc(k) ? `<span class="wi s${wStar(k)} im" aria-hidden="true"><img src="${wsrc(k)}" alt="" loading="lazy"></span>` : `<span class="wi s${wStar(k)}" aria-hidden="true">${k[0]}</span>`;
  const sub = kind === 'c' ? CHARS[k].el : `${wStar(k)} 星 · ${WEAPONS[k].type}`;
  return `<div class="own${on ? ' on' : ''}" data-cell="${kind}:${esc(k)}"><button data-own="${kind}" data-k="${esc(k)}" aria-pressed="${on}" aria-label="${esc(name)}，${on ? '已拥有，点击取消' : '未拥有，点击标记为拥有'}">${head}<span class="wn">${esc(name)}</span><small>${sub}</small></button><select data-ownq="${kind}" data-k="${esc(k)}"${on ? '' : ' disabled'} aria-label="${esc(name)}的${kind === 'c' ? '共鸣链' : '谐振阶数'}">${opt}</select>${kind === 'c' ? `<button class="meb${mineSet.e[k] ? ' has' : ''}" data-meg="${esc(k)}"${on ? '' : ' disabled'} aria-label="${esc(name)}的配装${mineSet.e[k] ? '（已填写）' : ''}">${mineSet.e[k] ? '配装已填 ✓' : '填写配装'}</button>` : `<select data-ownn="${esc(k)}"${on ? '' : ' disabled'} aria-label="${esc(name)}的数量">${on ? [1, 2, 3, 4, 5].map(q => `<option value="${q}"${q === wCnt(k) ? ' selected' : ''}>${q} 把</option>`).join('') : '<option>—</option>'}</select>${on ? (mineSet.wx[k] || []).map((r, i) => `<label class="wxr">第 ${i + 2} 把<select data-ownx="${esc(k)}" data-xi="${i}" aria-label="${esc(name)}第 ${i + 2} 把的谐振阶数">${[1, 2, 3, 4, 5].map(q => `<option value="${q}"${q === r ? ' selected' : ''}>${q} 阶</option>`).join('')}</select></label>`).join('') : ''}`}</div>`;
}
/* 阵容代码：WW1: 开头，后面是 base64 的 JSON（角色链数、武器阶数、配装） */
const mineCode = () => 'WW1:' + btoa(unescape(encodeURIComponent(JSON.stringify({ c: mineSet.c, w: mineSet.w, wx: mineSet.wx, e: mineSet.e }))));
const readCode = t => { t = String(t || '').trim(); if (!t.startsWith('WW1:')) throw 0; const v = fixN(decodeURIComponent(escape(atob(t.slice(4).replace(/\s+/g, ''))))); if (!v || typeof v !== 'object') throw 0;
  const c = {}, w = {}, e = {}; for (const [k, n] of Object.entries(v.c || {})) if (CHARS[k]) c[k] = Math.max(0, Math.min(6, +n || 0)); for (const [k, n] of Object.entries(v.w || {})) if (WEAPONS[k]) w[k] = Math.max(1, Math.min(5, +n || 1));
  for (const [k, g] of Object.entries(v.e || {})) if (CHARS[k] && g && typeof g === 'object') e[k] = g; const wx = {}; for (const [k, l] of Object.entries(v.wx || {})) if (w[k] !== undefined && Array.isArray(l) && l.length) wx[k] = l.slice(0, 4).map(n => Math.max(1, Math.min(5, Math.round(+n) || 1))); return { c, w, wx, e }; };
const mineNote = () => `点头像表示拥有，再点一次取消；拥有后可以在下面选${dm.mm === 'w' ? '阶数和数量（同一把武器有好几把时，每一把的阶数可以分别选，矩阵配队会把它们分给不同的队伍）' : '链数'}。点“填写配装”可以记下你账号里这名角色的声骸，矩阵配队会按它算。选择会保存在这个浏览器里。<span class="cnt">已拥有 ${Object.keys(mineSet.c).length} 名共鸣者、${Object.keys(mineSet.w).reduce((a, w) => a + wCnt(w), 0)} 把武器</span>`;

/* ---- 我的阵容·配装：玩家自己账号里这名角色的声骸，存在浏览器里；矩阵配队会按这份配装算 ---- */
const MEK = ['set', 'echo', 'lay', 'c4', 'c4b', 'c3a', 'c3b', 'c1', 'sty', 'smode'];
const meBase = id => { const g = clone(CHARS[id].gear); g.lay ||= '43311'; g.c4b ||= g.c4 === 'cr' ? 'cd' : 'cr'; g.sty ||= 'skill'; g.s = { cr: 0, cd: 0, atk: 0, fatk: 0, hp: 0, er: 0, ty: 0, ...g.s }; return g; };
const meGear = id => { const e = mineSet.e[id]; if (!e) return null; const g = meBase(id); MEK.forEach(k => { if (e[k] !== undefined) g[k] = e[k]; }); g.s = { ...g.s, ...e.s }; if (g.smode === 'tot') g.tot = cleanTot(e.tot); return g; };
function meDraw() {
  const id = dm.ge, c = CHARS[id], g = dm.gd, S = (k, n, h) => `<label for="me-${k}">${n}<select id="me-${k}" data-mek="${k}">${h}</select></label>`;
  $('dt').textContent = `${c.name}的配装`; $('dtab').innerHTML = '<button id="me-back">返回我的阵容</button>';
  $('dn').innerHTML = `照着游戏里${c.name}的“声骸 → 属性总览”抄总数，没有的项填 0。保存后矩阵配队会按这份配装计算${mineSet.e[id] ? '。' : '；下面先填好了默认配装，改成你自己的再保存。'}`;
  $('dg').innerHTML = `<div class="meg ch">${ocrUI('me')}<div class="wide"><h3>声骸</h3><div class="g3">${S('lay', '声骸布局', opts(LAYN, String(g.lay), k => LAYN[k]))}${setSel('me-set', 'data-mek="set"', g.set)}${echoSel('me-echo', 'data-mek="echo"', String(g.echo))}</div>${effNote}<div class="g3 tg">${totHTML(totOf(id, g), c.el, 'me', 'me-', id)}</div></div>
<div class="row mea"><button id="me-save" class="main">保存配装</button>${mineSet.e[id] ? '<button id="me-clear">清除，改回默认配装</button>' : ''}</div></div>`;
  (dm.ocr?.miss || []).forEach(k => $('me-t' + k)?.classList.add('ocrmiss'));
}
/* 截图识别：结果先填进表格，保存时才写入 */
/* 截图识别的界面：me 和 gm 两处共用 */
function ocrUI(w) { const { F, oc } = ocrGet(w), tiles = F.map((f, i) => `<div class="ocrw"><button class="ocrtile has" data-ocz="${i}" data-ocw="${w}" aria-label="放大第 ${i + 1} 张截图"><img src="${f.url}" alt=""><span class="ocrc">点击放大</span></button><button class="ocrdel" data-ocdel="${i}" data-ocw="${w}" aria-label="删掉第 ${i + 1} 张截图">×</button></div>`).join('') + (F.length < 5 ? `<label class="ocrtile"><input type="file" accept="image/*" multiple data-oci="${F.length}" data-ocw="${w}" aria-label="添加截图"><b aria-hidden="true">+</b><span>${F.length ? '再加一张' : '添加截图'}</span></label>` : '');
  return `<div class="wide ocr"><h3>从游戏截图识别</h3><p class="hint">上传属性截图，自动填好下面的数字。</p><details class="ocrhelp"><summary>使用说明</summary>
<h4>需要截哪几张</h4><ol><li><b>属性详情（必须，2 张）</b>：在声骸页点属性下面的“···”打开属性详情。第 1 张截上半部分（生命～重击伤害加成），往下滑再截第 2 张（共鸣解放伤害加成～治疗效果加成）。两张合起来要包含所有项目，重叠没关系。</li><li><b>声骸页（建议）</b>：用来读合鸣套装，也能补上生命、攻击、防御。</li><li><b>武器页（可选）</b>：用来读武器名和谐振阶数，保存时会记进“拥有的武器”。</li></ol>
<h4>截图要求</h4><ul><li>游戏语言要设为简体中文。</li><li>直接截全屏就行，不用裁剪；项目名和右边的数字要在同一张图里完整露出来。</li><li>别用太小或模糊的图，手机截图也可以。</li></ul>
<h4>怎么操作</h4><ul><li>点带“+”的框添加截图，一次可以选多张，最多 5 张。</li><li>点已经放好的图可以放大查看；要换图，先点图片左上角的 × 删掉，再重新添加。</li><li>点“识别并写入”后，请对照游戏核对一遍：标黄的项是没认出来的，需要手动填。点“保存配装”后才会保存。</li><li>截图只在你的浏览器里识别，不会上传。第一次使用要下载约 10 MB 的识别数据，之后会快很多。</li></ul>
<h4>示例图</h4><p class="hint">示例只截了左侧，你截全屏即可。</p><div class="ocrex"><figure><button class="ocrexb" data-ocex="ocr-ex/s1.jpg" aria-label="放大：属性详情上半部分的示例截图"><img src="ocr-ex/s1.jpg" alt="" loading="lazy"></button><figcaption>属性详情 第 1 张（必须）</figcaption></figure><figure><button class="ocrexb" data-ocex="ocr-ex/s2.jpg" aria-label="放大：属性详情下半部分的示例截图"><img src="ocr-ex/s2.jpg" alt="" loading="lazy"></button><figcaption>属性详情 第 2 张（必须）</figcaption></figure><figure><button class="ocrexb" data-ocex="ocr-ex/e.jpg" aria-label="放大：声骸页左侧的示例截图"><img src="ocr-ex/e.jpg" alt="" loading="lazy"></button><figcaption>声骸页（建议）</figcaption></figure><figure><button class="ocrexb" data-ocex="ocr-ex/w.jpg" aria-label="放大：武器页左侧的示例截图"><img src="ocr-ex/w.jpg" alt="" loading="lazy"></button><figcaption>武器页（可选）</figcaption></figure></div></details></p><div class="ocrts">${tiles}</div><div class="row"><button id="${w}-ocrgo" data-ocgo="${w}" class="main"${F.length ? '' : ' disabled'}>识别并写入</button><span id="${w}-ocrs" class="hint" aria-live="polite">${oc.msg || ''}</span></div>${oc.log ? `<details class="ocrlog"><summary>识别详情（认错时可以把这里截图发给作者）</summary>${oc.log.map((p, i) => `<h4>第 ${i + 1} 张：${{ weapon: '武器页', echo: '声骸页', stats: '属性详情' }[p.page]}</h4><ul>${p.rows.map(r => `<li><code translate="no">${esc(r.t)}</code>${p.page === 'weapon' ? '' : r.lab ? ` → <span>${esc(r.lab)}</span> <span translate="no">${r.v ?? '—'}</span>` : ' → <span>未对上项目</span>'}</li>`).join('')}</ul>`).join('')}</details>` : ''}</div>`.replace(w === 'gm' ? '，保存时会记进“拥有的武器”' : '\u0000', '').replace(w === 'gm' ? '点“保存配装”后才会保存。' : '\u0000', '识别后会直接写进当前角色的配装，伤害马上重新计算。');
}
/* 截图识别的状态：me 是“我的阵容”配装窗口，gm 是主页面的角色配装 */
let gocr = { F: [], oc: null, id: '' };
const ocrGet = w => { if (w === 'me') return { F: dm.ocrF ||= [], oc: dm.ocr || {} }; const id = cfg.team[ei]; if (gocr.id !== id) { gocr.F.forEach(f => URL.revokeObjectURL(f.url)); gocr = { F: [], oc: null, id }; } return { F: gocr.F, oc: gocr.oc || {} }; };
const ocrRedraw = w => w === 'me' ? meDraw() : drawTeam();
/* 截图框：点空框添加（可多选），最多 5 张 */
function ocrAdd(w, i, files) {
  const F = ocrGet(w).F, list = [...files].filter(f => /^image\//.test(f.type)); if (!list.length) return;
  list.forEach((f, k) => { const j = i + k; if (j >= 5) return; const o = { file: f, url: URL.createObjectURL(f) }; if (F[j]) { URL.revokeObjectURL(F[j].url); F[j] = o; } else F.push(o); });
  ocrRedraw(w);
}
function ocrDel(w, i) { const F = ocrGet(w).F, [f] = F.splice(i, 1); if (f) URL.revokeObjectURL(f.url); ocrRedraw(w); document.querySelector(`[data-ocw="${w}"].ocrdel, input[data-ocw="${w}"]`)?.focus(); }
/* 识别结果整理成提示文字和缺项 */
function ocrSum(r, id, saveNote) { const c = CHARS[id], got = Object.entries(r.tot).filter(([, v]) => v !== undefined), sp = t => `<span>${t}</span>`, parts = [sp(`识别到 ${got.length} 项属性`)];
  if (r.set) parts.push(sp('套装') + ' ' + sp(r.set)); if (r.weapon) parts.push(sp('武器') + ' ' + sp(r.weapon) + (r.rank ? ' ' + sp(`${r.rank} 阶`) : '') + (saveNote ? sp('（保存时记入拥有的武器）') : ''));
  const usesDef = Object.values(c.acts).some(a => a.base === 'def' || a.tick?.base === 'def'), miss = r.miss.filter(k => (k !== 'defv' || usesDef) && (k !== 'heal' || ROLES.heal.includes(id)));
  return { got, miss, msg: parts.join('，') + '；' + sp(miss.length ? `标黄的 ${miss.length} 项没认出来，请对照游戏补上` : '请对照游戏核对一遍') + '。' }; }
/* 主页面的角色配装：识别后直接写进当前角色的配装 */
async function gmOcr() {
  const id = cfg.team[ei], i = ei, c = CHARS[id], F = ocrGet('gm').F, st = m => { const e = $('gm-ocrs'); if (e) e.textContent = m; }; if (!F.length) return;
  if (!window.WWOCR) { st('识别组件没有加载，请刷新页面再试'); return; }
  const go = $('gm-ocrgo'); if (go) go.disabled = true;
  try {
    st('准备识别组件…');
    const r = await WWOCR.read(F.map(f => f.file), { el: c.el, sets: Object.keys(SETS), weapons: Object.keys(WEAPONS).filter(k => WEAPONS[k].type === c.weapon) }, st);
    if (cfg.team[i] !== id) return; const S = ocrSum(r, id, false);
    edit(() => { const g = cfg.gear[i]; if (S.got.length) { g.smode = 'tot'; g.eauto = false; g.tot = { ...cleanTot(g.tot), ...Object.fromEntries(S.got) }; } if (r.set) g.set = r.set; if (r.weapon && WEAPONS[r.weapon]) { g.weapon = r.weapon; if (r.rank) g.rank = r.rank; } remember(i); noteEcho(i, 1); }, 1);
    ei = i; gocr.oc = { miss: S.miss, log: r.log, msg: S.msg + '<span>已写入当前配装，上面的伤害已经按新配装重新计算。</span>' }; drawTeam();
    S.miss.forEach(k => $('g' + i + '-t' + k)?.classList.add('ocrmiss'));
  } catch (e) { st('识别失败：' + (e.message || e)); if ($('gm-ocrgo')) $('gm-ocrgo').disabled = false; }
}
async function meOcr(files) {
  if (!files.length || !dm.gd) return; const id = dm.ge, c = CHARS[id], st = m => { const e = $('me-ocrs'); if (e) e.textContent = m; };
  if (!window.WWOCR) { st('识别组件没有加载，请刷新页面再试'); return; }
  const go = $('me-ocrgo'); if (go) go.disabled = true;
  try {
    st('准备识别组件…');
    const r = await WWOCR.read([...files], { el: c.el, sets: Object.keys(SETS), weapons: Object.keys(WEAPONS).filter(k => WEAPONS[k].type === c.weapon) }, st);
    if (dm.ge !== id) return; const g = dm.gd, S = ocrSum(r, id, true);
    if (S.got.length) { g.smode = 'tot'; g.tot = { ...cleanTot(g.tot), ...Object.fromEntries(S.got) }; }
    if (r.set) g.set = r.set;
    dm.ocr = { miss: S.miss, w: r.weapon, rank: r.rank, log: r.log, msg: S.msg };
    meDraw(); $('me-save')?.focus();
  } catch (e) { st('识别失败：' + (e.message || e)); if ($('me-ocrgo')) $('me-ocrgo').disabled = false; }
}
/* 效果写在 engine.js 里的链 */
const SEQX = { iuno: [2], chisa: [4], mornye: [1, 2], sigrika: [3], jingran: [3], suisui: [2], lily: [1, 2], buling: [6] };
const openDlg = o => { Object.assign(dm, o); dlgDraw(); if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; };
const recProg = () => { if (dm.mode === 'all' && !(recKey === keyRec() && recList.length)) search(v => { const p = $('pg'); if (p) p.value = v; }).then(l => l && $('dlg').open && dm.t === 'rec' && dlgDraw()); };
function openRec() { openDlg({ t: 'rec' }); recProg(); }
async function choose(k) {
  const mode = dm.mode, tick = v => { const p = $('pg'); if (p) p.value = v; };
  if (mode !== 'all' && !(mode === 'sub' ? asMainStd() : stdRecs())) $('dn').innerHTML = '<progress id="pg" max="1" value="0" aria-label="计算进度"></progress>';
  const l = await (mode === 'six' ? listSix(k, tick) : mode === 'three' ? listThree(k, tick) : mode === 'high' ? listHigh(k, tick) : list01(k, tick)); if (!l?.length) return;
  rv = { id: k, mode, list: l }; $('dlg').close(); load(l[0], mode); $('dps').scrollIntoView({ block: 'center' });
}
function drawPal() {
  $('pal').innerHTML = cfg.team.map((id, i) => `<div class="pal c${i}"><b>${CHARS[id].name}</b><div class="row">${Object.entries(CHARS[id].acts).map(([k, a]) => `<button data-add="${i}" data-a="${k}">${a.echo ? '声骸' : a.n}</button>`).join('')}</div></div>`).join('');
}
const nm = x => { const a = CHARS[cfg.team[x.s]].acts[x.a]; return a.echo ? cfg.gear[x.s].echo : a.n; };
/* 动作的操作类型（按什么键放）：数据里的 ty 是伤害算哪一类，和操作不一定一样（如椿的共鸣技能红椿盛绽按普攻伤害算），所以先看动作代号和名字 */
const TYN = { basic: '普攻', heavy: '重击', skill: '共鸣技能', lib: '共鸣解放', intro: '变奏技能', outro: '延奏技能', echo: '声骸技能' };
const sknOf = (id, a) => { const m = SKN[id]; if (!m || !a?.n) return null; let top = null, tl = 0;
  for (const n in m) for (const c of [n, n.split('·')[0]]) if (c.length >= (c === n ? 2 : 3) && a.n.includes(c) && c.length > tl) { top = n; tl = c.length; } return top ? m[top] : null; };
const actKind = (k, a, id) => { if (!a || k === 'wait' || k === 'tb' || !a.n) return ''; if (a.key) return a.key; /* 数据里写明了按键的（如琳奈：长按普攻、跳跃） */ if (/^共鸣解放/.test(a.n)) return '共鸣解放';
  if (k === 'intro' || a.ty === 'intro' || /^变奏/.test(a.n)) return '变奏技能'; if (k === 'outro' || a.ty === 'outro' || /^延奏/.test(a.n)) return '延奏技能'; if (a.echo || k === 'echo') return '声骸技能'; /* ty 是 echo 只说明伤害算声骸伤害（如仇远、西格莉卡），不是声骸技能 */
  if (/^共鸣技能/.test(a.n)) return '共鸣技能'; if (/普攻/.test(a.n) && !/重击/.test(a.n)) return '普攻'; if (/重击/.test(a.n)) return '重击'; /* 名字里写明了的以名字为准 */
  const sk = sknOf(id, a); if (sk && sk[0]) return sk[0];
  if (/下落/.test(a.n)) return '下落攻击'; if (/^空中|空中攻击/.test(a.n)) return '空中攻击'; if (/^共鸣解放/.test(a.n) || k === 'lib') return '共鸣解放';
  if (/普攻/.test(a.n)) return '普攻'; if (/重击/.test(a.n) || k === 'heavy') return '重击'; if (/^共鸣技能/.test(a.n) || /^e\d?$/.test(k)) return '共鸣技能';
  if (/^(b\d+|basic)$/.test(k)) return '普攻'; return a.ty === 'echo' ? '' : '?' + (TYN[a.ty] || ''); }; /* 开头是 ? 的是按伤害类型推测的 */
const isForte = (k, a, id) => !!a?.forte || !/^(intro|outro|echo|lib|wait|tb)$/.test(k) && !/^(变奏|延奏|共鸣解放)/.test(a?.n || '') && !!sknOf(id, a)?.[1];
const akTag = x => { const id = cfg.team[x.s], a = CHARS[id].acts[x.a], k = actKind(x.a, a, id), f = isForte(x.a, a, id) ? '<i class="ak akf" title="属于共鸣回路（回路强化过的招式）">回路强化</i>' : ''; return (!k || k === '?' ? '' : k[0] === '?' ? `<i class="ak akg" title="按伤害类型推测，实际按键可能不同">${k.slice(1)}</i>` : `<i class="ak">${k}</i>`) + f; };
let axMode = (() => { try { return localStorage.getItem('wuwa-ax') === 'open' ? 'open' : 'loop'; } catch { return 'loop'; } })(); /* 循环·轮椅轴：无变奏起手 / 有变奏循环 */
function drawSteps() {
  const bad = new Set(R.warn.map(w => w.i)), op = Engine.opening(cfg), ow = op && CHARS[cfg.team[op.s]], ox = axMode === 'open';
  $('axm').innerHTML = [['open', '无变奏起手'], ['loop', '有变奏循环']].map(([k, n]) => `<button data-ax="${k}" class="${axMode === k ? 'on' : ''}" aria-pressed="${axMode === k}">${n}</button>`).join('');
  $('axis').classList.toggle('axo', ox);
  if (ox) { const l = Engine.openSteps(cfg, cfg.steps), bi = l.find(x => x.build), ni = l.find(x => x.need);
    const r = Engine.run(cfg, { lite: 1, open: 1 });
    $('open').innerHTML = `<b>无变奏起手</b>开局第一轮的打法：${op ? `<span class="c${op.s}">${ow.name}</span>${/^zh|^ja/.test(window.LANG || "zh") ? "" : " "}${op.then ? (() => { const L = [op.a, ...op.then], B = ow.openB || 1, S = ow.openShow || L.length; return `<span>先打</span> ${L.slice(0, B).map(q => `<b>${ow.acts[q].n}</b>`).join(/^zh|^ja/.test(window.LANG || 'zh') ? '、' : ', ')} ${S > B ? `<span>攒满回路，再放</span> ${L.slice(B, S).map(q => `<b>${ow.acts[q].n}</b>`).join(/^zh|^ja/.test(window.LANG || 'zh') ? '、' : ', ')} <span>进入强化形态，代替变奏入场</span>` : '<span>攒共鸣回路，代替变奏入场</span>'}`; })() : op.a ? `<span>先打</span> <b>${ow.acts[op.a].n}</b> <span>攒共鸣回路，代替变奏入场</span>` : '没有普攻数据，开局直接从第 2 步打起'}` : '第一位角色不是变奏入场，照原样打'}${/^zh|^ja/.test(window.LANG || 'zh') ? '。' : '. '}${bi ? `<span>开局共鸣回路是空的，所以在第一次放回路强化招式前先多打一段</span> <b>${CHARS[cfg.team[bi.s]].acts[bi.a].n}</b> <span>攒回路（标着“攒回路”；各段回多少回路官方没有公布，这里按一段估算）。</span>` : ''}${ni ? `<span>开局共鸣回路是空的，</span> <b>${CHARS[cfg.team[ni.s]].acts[ni.a].n}</b> <span>要等回路攒满才能放，实战里先打几下普攻或技能攒回路（本站没有这名角色的普通普攻数据，这里没有补上）。</span>` : ''}<span>这一轮用时</span> <b class="num">${r.len.toFixed(1)} 秒</b>，总伤害 <b class="num">${int(r.total)}</b>，DPS <b class="num">${int(r.dps)}</b>（开局没有上一轮留下的增益，所以比循环 DPS ${int(R.dps)} 低）。要改动作请切到“有变奏循环”。`;
    $('steps').innerHTML = l.map(x => `<li><span class="ro c${x.s}${x.a === 'wait' ? ' idle' : ''}${x.op || x.build ? ' op' : ''}">${x.build ? '<i class="ak akb">攒回路</i>' : ''}${akTag(x)}${nm(x)}<small class="num">${x.t}s</small></span></li>`).join(''); $('warn').innerHTML = ''; return; }

  $('open').innerHTML = op ? `<b>有变奏循环</b>每轮都接在上一名角色的延奏后变奏入场，DPS 按这个循环算。开局第一轮怎么打见“无变奏起手”：<span class="c${op.s}">${ow.name}</span>${op.then ? (() => { const L = [op.a, ...op.then], B = ow.openB || 1, S = ow.openShow || L.length; return `<span>先打</span> ${L.slice(0, B).map(q => `<b>${ow.acts[q].n}</b>`).join(/^zh|^ja/.test(window.LANG || 'zh') ? '、' : ', ')} ${S > B ? `<span>攒满回路，再放</span> ${L.slice(B, S).map(q => `<b>${ow.acts[q].n}</b>`).join(/^zh|^ja/.test(window.LANG || 'zh') ? '、' : ', ')} <span>进入强化形态，代替第 1 步的</span>` : '<span>攒共鸣回路，代替第 1 步的</span>'}<b>${ow.acts[op.from].n}</b>${/^zh|^ja/.test(window.LANG || 'zh') ? '。' : '.'}`; })() : op.a ? `<span>先打</span> <b>${ow.acts[op.a].n}</b> <span>攒共鸣回路，代替第 1 步的</span><b>${ow.acts[op.from].n}</b>${/^zh|^ja/.test(window.LANG || 'zh') ? '。' : '.'}` : `直接从第 2 步开始。`}` : '';
  $('steps').innerHTML = cfg.steps.map((x, i) => `<li><button class="c${x.s}${x.a === 'wait' ? ' idle' : ''}${i === sel ? ' sel' : ''}${bad.has(i) ? ' bad' : ''}" data-step="${i}" aria-pressed="${i === sel}">${akTag(x)}${nm(x)}<small class="num">${x.t}s${CHARS[cfg.team[x.s]].acts[x.a].est ? ' 估' : ''}</small></button></li>`).join('');
  $('warn').innerHTML = [...R.warn, ...(R.ewarn || [])].map(w => `<li><b>第 ${w.i + 1} 步 ${nm(cfg.steps[w.i])}：</b>${w.msg}</li>`).join('');
  const x = cfg.steps[sel]; $('tool').hidden = !x; $('tool').style.display = x ? '' : 'none';
  if (x) { $('tname').textContent = `第 ${sel + 1} 步 ${nm(x)}`; if (document.activeElement !== $('tsec')) $('tsec').value = x.t; $('left').disabled = !sel; $('right').disabled = sel === cfg.steps.length - 1; }
  $('undo').disabled = !undo.length; $('redo').disabled = !redo.length;
}
function drawZone() {
  const x = cfg.steps[sel]; if (!x) { $('zone').textContent = '循环·轮椅轴是空的，先从下面添加动作。'; return; }
  const more = R.hits.filter(h => h.step === -2 - sel), h = R.hits.find(h => h.step === sel), z = h && h.z, I = (n, v) => `<span><span>${n}</span> ${v}</span>`, A = CHARS[cfg.team[x.s]].acts[x.a], ce = A.ce ? I('协奏', '+' + A.ce) : '';
  const kd = actKind(x.a, A, cfg.team[x.s]), dt = TYN[A.ty]; $('zone').innerHTML = `<b>${CHARS[cfg.team[x.s]].name} · ${nm(x)}</b> ${akTag(x)}${kd && kd[0] !== '?' && dt && dt !== kd && !/变奏|延奏|声骸/.test(kd) ? `<small class="akd"><span>伤害按</span><span>${dt}</span><span>伤害计算</span></small>` : kd[0] === '?' ? `<small class="akd">（按伤害类型标注，实际按键可能不同）</small>` : ''}` + (z ? `<div class="row num">${I('期望伤害', int(h.v))}${I('基础', int(z.base))}${I('倍率', z.mult.toFixed(0) + '%')}${I('加成', '×' + z.bonus.toFixed(2))}${I('加深', '×' + z.deep.toFixed(2))}${I('暴击', '×' + z.crit.toFixed(2))}${I('抗性', '×' + z.res.toFixed(2))}${I('防御', '×' + z.df.toFixed(2))}${more.map(m => I(m.n, '+' + int(m.v))).join('')}${ce}</div>` : `<div class="row num">${x.a === 'wait' ? '等冷却或手法损耗的时间，打得越紧凑可以调得越短。' : '这个动作没有直接伤害，提供增益或协同攻击。'}${ce}</div>`);
}
/* 增益说明：加什么、加多少（满层总数和每层数值）、持续多久 */
const STN = { fz: '光噪效应', er: '风蚀效应', fl: '电磁效应', fb: '聚爆效应', ch: '霜渐效应', hv: '虚湮效应' }, DMN = { basic: '普攻', heavy: '重击', skill: '共鸣技能', lib: '共鸣解放', echo: '声骸技能', intro: '变奏技能', outro: '延奏技能' };
const modName = k => { const [a, v] = k.split(':'), ty = DMN[v] || v; return { atk: '攻击', hp: '生命', def: '防御', er: '共鸣效率', heal: '治疗效果加成', cr: '暴击', cd: '暴击伤害', all: '全属性伤害加成', dp: '全伤害加深', dpco: '协同攻击伤害加深', ign: '无视防御', ignst: '异常效应无视防御', dr: '目标防御降低', tbb: '谐度破坏增幅', fin: '最终伤害',
    'atk@tz': '每层同奏增益加攻击', 'atk@uni': '有同奏增益时攻击', 'atk@tbb': '按谐度破坏增幅加攻击', 'dp@er': '目标有风蚀效应时全伤害加深', 'fin@tz': '每层同奏增益加最终伤害' }[k]
  || { el: `${v}伤害加成`, ty: `${ty}伤害加成`, dpel: `${v}伤害加深`, dpty: `${ty}伤害加深`, dpst: `${STN[v] || v}伤害加深`, crty: `${ty}暴击`, cdty: `${ty}暴击伤害`, ign: `${ty}无视防御`, res: `无视${v}抗性`, rest: `${ty}无视抗性` }[a] || k; };
const buffTxt = l => { const f = (k, v) => k === 'tbb' ? `+${+(v * 100).toFixed(1)}` : k === 'atk@tbb' ? `≤15%` : `${/^(ign|res|dr)/.test(k) ? '' : '+'}${+(v * 100).toFixed(1)}%`, n = l.st || 1;
  const A = Object.entries(l.mods || {}).filter(([, v]) => v).map(([k, v]) => `<span class="ef"><span>${modName(k)}</span> <b class="num">${f(k, v * n)}</b>${n > 1 ? `<small>（${n} 层，每层 ${f(k, v)}）</small>` : ''}</span>`);
  if (l.ramp) A.push(`<span class="ef"><span>${modName(l.ramp[0])}</span> <b class="num">${f(l.ramp[0], l.ramp[2])}</b><small>（每秒 ${f(l.ramp[0], l.ramp[1])}，逐渐叠满）</small></span>`);
  return A.join('') + `<span class="du">${l.d < .5 ? '只对这一下生效' : `持续 ${+(+l.d).toFixed(1)} 秒`}${l.leave ? '，切人后提前结束' : ''}${l.cond === 'on' ? '，只对场上角色生效' : l.cond === 'off' ? '，只在场下生效' : ''}</span>`; };
function calc() {
  R = Engine.run(cfg); const T = R.total || 1;
  if ($('mlh')) $('mlh').textContent = `轮椅轴一轮 ${R.simLen.toFixed(1)} 秒。实际轴长填 0 就按轮椅轴算；你实战打一轮更久时，填你实际用的秒数，DPS 会按这个时间重算。`;
  tween($('dps'), R.dps); fxGlow(); { const d = $('dps'); d.classList.remove('pulse'); void d.offsetWidth; d.classList.add('pulse'); } $('meta').textContent = `一轮 ${R.len.toFixed(1)} 秒，共 ${int(R.total / 1e4)} 万伤害` + (R.inc.length ? `，惊龙破空消耗 ${R.inc.join('、')} 点韶光` : ''); if (R.len > R.simLen + .05) $('meta').insertAdjacentHTML('beforeend', '<span>（按你填的实际轴长）</span>');
  /* 占比：上面一行图例（色点、名字、百分比），下面一条细长渐变条；条用固定的三段，换数据时只改宽度，能平滑过渡 */
  if (!$('share').querySelector('.bar')) $('share').innerHTML = `<div class="lg">${[0, 1, 2].map(i => `<span class="c${i}"><i></i><b></b><em class="num"></em></span>`).join('')}</div><div class="bar">${[0, 1, 2].map(i => `<div class="c${i}"></div>`).join('')}</div>`;
  const lg = $('share').querySelectorAll('.lg span'), seg = $('share').querySelectorAll('.bar div');
  cfg.team.forEach((id, i) => { const v = R.by[i] / T; lg[i].querySelector('b').textContent = CHARS[id].name; lg[i].querySelector('em').textContent = pct(v); lg[i].style.setProperty('--c', EL[CHARS[id].el]); seg[i].style.setProperty('--c', EL[CHARS[id].el]); seg[i].style.flexGrow = Math.max(v, .012); seg[i].title = `${CHARS[id].name} ${pct(v)}`; });
  const tri = ids => `<span class="tri">${ids ? ids.map(face).join('') : '<span class="av nil"></span>'.repeat(3)}</span>`, d = base?.dps ? R.dps / base.dps - 1 : null;
  $('cmp').innerHTML = d === null ? '' : `<div class="vs"><span class="lb">对比基准</span>${tri(base?.ids)}<b class="num">${int(base.dps)}</b><i class="num ${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '+' : ''}${pct(d)}</i></div>`;
  $('acts').innerHTML = R.acts.filter(a => a.v / T > .001).map(a => `<div class="bar c${a.i}"><span>${a.n}${a.c > 1 ? ' ×' + a.c : ''}</span><i style="width:${a.v / R.acts[0].v * 100}%"></i><b>${pct(a.v / T)}</b></div>`).join('');
  const row = l => { const cov = l.seg.reduce((s, [a, b]) => s + b - a, 0) / R.len, own = CHARS[cfg.team[l.owner]]?.name, sk = Object.keys(SETS).find(k => k === l.n);
    return `<div class="ln ${l.target === 'team' ? 'all' : 'c' + l.target}"><div class="lh"><b class="lt">${sk ? setImg(sk) : ECHOES[l.n] ? echoImg(l.n) : ''}<span>${l.n}</span></b>${own && l.owner !== l.target ? `<small><span>来自</span> <span>${own}</span></small>` : ''}<span class="le">${buffTxt(l)}</span></div><div class="tr">${l.seg.map(([a, b]) => `<i style="left:${a / R.len * 100}%;width:${(b - a) / R.len * 100}%"></i>`).join('')}</div><b class="lc">${pct(Math.min(1, cov), 0)}</b></div>`; };
  $('lanes').innerHTML = ['team', 0, 1, 2].map(k => { const l = R.lanes.filter(l => l.target === k); return l.length ? `<h3>${k === 'team' ? '全队' : CHARS[cfg.team[k]].name}</h3>` + l.map(row).join('') : ''; }).join('');
  cardNums(); drawPan();
  drawSteps(); drawZone(); drawGains(); drawRecs(); save(); sortWs(); schedPlans(); syncTot();
}
function drawGains() {
  $('gtab').innerHTML = cfg.team.map((id, i) => `<button data-g="${i}" class="${i === gi ? 'on' : ''}" aria-pressed="${i === gi}">${CHARS[id].name}</button>`).join('');
  const g = Engine.gains(cfg, gi), m = Math.max(1e-9, ...g.map(x => x.g));
  $('gains').innerHTML = g.map(x => `<div class="bar g c${gi}"><span>${x.n} +${x.v}${x.k === 'fatk' ? '' : '%'}</span><i style="width:${Math.max(0, x.g / m * 100)}%"></i><b>${pct(x.g, 2)}</b></div>`).join('');
}
function drawFoe() {
  const N = (id, n, v) => `<label for="${id}">${n}<input id="${id}" type="number" value="${v}" inputmode="numeric"></label>`;
  $('foe').innerHTML = N('elv', '敌人等级', cfg.enemy.lv) + Object.keys(cfg.enemy.res).map((k, i) => N('res' + i, k + '抗性 %', cfg.enemy.res[k])).join('') + `<label for="inc">今汐韶光<select id="inc"><option value="auto">按循环模拟</option><option value="full"${cfg.inc === 'full' ? ' selected' : ''}>固定 50 点</option></select></label>` + `<label for="minlen">实际轴长 秒<input id="minlen" type="number" min="0" max="120" step="0.5" value="${cfg.minLen || 0}" inputmode="decimal"></label><p class="hint wide" id="mlh"></p>`;
}
const drawOrd = () => { $('ord').innerHTML = ORDS.map((o, i) => `<option value="${i}"${o.join() === cfg.ord.join() ? ' selected' : ''}>${o.map(s => CHARS[cfg.team[s]].name).join(' → ')}</option>`).join(''); };
function all() { drawOrd(); drawCards(); drawTeam(); drawPal(); drawFoe(); calc(); }


/* ---- 矩阵配队：只用“我的阵容”里的角色和武器；先保证 4 队各 5000 分领满星声，再让总分最高，并排好出场顺序 ---- */
const MXK = ['gen', 'neg', 'base', 'tune'];
let mx = { key: '', res: null, job: 0, eff: .8, lv: MATRIX.lv[0], sig: false }; /* 队伍按第一轮 BOSS 等级算，后面轮次按防御差折算 */
const fall3 = t => Object.keys(WEAPONS).filter(w => WEAPONS[w].type === t && wStar(w) === 3).sort((p, q) => WEAPONS[q].atk - WEAPONS[p].atk)[0]; /* 3 星武器人人都有，不占数量 */
const mxCfg = (ids, ord, ws) => { const c = Engine.team(ids, ord, ids.map(id => mineSet.c[id] || 0));
  ids.forEach((id, i) => { const e = meGear(id); if (e) { MEK.forEach(k => { c.gear[i][k] = e[k]; }); c.gear[i].s = clone(e.s); if (e.tot) c.gear[i].tot = sane(e.tot); c.gear[i].eauto = false; } const g = c.gear[i]; g.seq = mineSet.c[id] || 0; const w = ws?.[i]; if (w) { g.weapon = wBase(w); g.rank = wStar(w) === 3 ? 5 : wRank(w) ?? 1; } });
  c.enemy = clone(cfg.enemy); c.enemy.lv = mx.lv; c.inc = cfg.inc; c.mx = { boost: MATRIX.boost, sp: MATRIX.special?.v || 0 }; return c; };
/* 拿了队友或别队角色的专武、而那名角色你也拥有时，按伤害低 3% 比较：两把差不多时专武归本人，明显更好才借用 */
const SIGOF = Object.fromEntries(Object.entries(SIG).map(([k, w]) => [w, k])), lent = (ids, ws) => ids.reduce((n, id, q) => { const o = ws[q] && SIGOF[wBase(ws[q])]; return n + (o && o !== id && mineSet.c[o] !== undefined ? 1 : 0); }, 0), fair = (ids, ws, v) => v * (1 - .03 * lent(ids, ws));
/* 矩阵每队只有 2 分钟：第一轮从没有增益、没有层数的状态开打，之后接稳定循环，最后没打完的那轮只算已经打出的动作。
   把这段时间的平均伤害折回各增幅回路的 DPS；结束的时刻取几个点平均，免得结果随轴长跳动 */
const MXT_END = [108, 111, 114, 117, 120], mxRun = c => { const r = Engine.run(c, { lite: 1 }); if (r.warn.length || !r.dps) return r;
  const o = Engine.run(c, { lite: 1, open: 1 }), L0 = o.simLen, L = r.simLen, cut = (q, t) => q.hits.reduce((a, h) => a + (h.at <= t ? h.v : 0), 0), A = cut(o, 1e9), B = cut(r, 1e9); if (!B || !L) return r;
  const f = MXT_END.reduce((a, T) => { const t = T - L0, n = Math.floor(t / L); return a + (t <= 0 ? cut(o, T) : A + n * B + cut(r, t - n * L)) / T; }, 0) / MXT_END.length / (B / L);
  MXK.concat('sp', 'none').forEach(k => { if (r.mx[k]) r.mx[k] *= f; }); r.f2 = f; return r; };
const mxBest = r => MXK.reduce((b, k) => r.mx[k] > r.mx[b] ? k : b, 'gen');
const mxKeyNow = (F = mxFod) => JSON.stringify([mineSet, cfg.enemy, cfg.inc, VERSION, mx.lv, mx.sig, mxDrop, F]);
function mxPool(own) {
  const S = new Set(own); let l = [];
  if (typeof RECS !== 'undefined' && RECS.l) l = RECS.l.map(([i, j, k, o]) => ({ ids: [i, j, k].map(n => RECS.k[n]), ord: ORDS[o] }));
  /* 再补上用自己拥有的角色能组出的所有“主C＋副C＋生存”组合：推荐列表只收每名角色最强的几队，那些队友被别的队占用后，
     剩下的角色（比如 6 链忌炎＋6 链莫特斐）就组不出队了 */
  /* 副C 给队友的增益既不加深主C 的属性、也不加深主C 常用的伤害类型时（比如散华的普攻加深给长离），这样临时拼的队伍没有配合，不收 */
  const tyShare = m => { const c = CHARS[m], o = {}; let t = 0; for (const a of c.combo || []) { const x = c.acts[a]; if (!x) continue; const v = [].concat(x.m || 0).reduce((p, q) => p + (+q || 0), 0); o[x.ty] = (o[x.ty] || 0) + v; t += v; } return q => t ? (o[q] || 0) / t : 0; };
  const elOk = (m, x) => { const E = CHARS[m].el, sh = tyShare(m), K = Object.values(CHARS[x].acts).flatMap(a => [].concat(a.buff || [])).filter(b => b.to === 'next' || b.to === 'team').flatMap(b => Object.keys(b.mods || {}));
    return !K.length ? CHARS[x].el === E : K.some(q => { const [a, v] = q.split(':'); return a === 'dpel' || a === 'el' ? v === E : a === 'dpty' ? sh(v) >= .25 : true; }); };
  { const seen = new Set(l.map(x => x.ids.join())), any = id => !ROLES.main.includes(id) && !ROLES.sub.includes(id) && !ROLES.heal.includes(id), M = own.filter(k => canMain(k) || any(k)), X = own.filter(k => ROLES.sub.includes(k) || any(k)), H = own.filter(k => ROLES.heal.includes(k)); /* 高链能当主C的副C（如 6 链仇远）也当主C试 */
    for (const m of M) for (const x of X) for (const y of (ROLES.heal.includes(m) ? own.filter(k => Y3(m).includes(k)) : H)) if (ok3([m, x, y]) && elOk(m, x) && !seen.has([m, x, y].join())) { seen.add([m, x, y].join()); l.push({ ids: [m, x, y], ord: ORDS[0] }); } }
  if (0) { const any = id => !ROLES.main.includes(id) && !ROLES.sub.includes(id) && !ROLES.heal.includes(id), M = own.filter(k => ROLES.main.includes(k) || any(k)), X = own.filter(k => ROLES.sub.includes(k) || any(k)), H = own.filter(k => ROLES.heal.includes(k));
    for (const m of M) for (const x of X) for (const y of (ROLES.heal.includes(m) ? own.filter(k => Y3(m).includes(k)) : H)) if (ok3([m, x, y])) l.push({ ids: [m, x, y], ord: ORDS[0] }); }
  return l.filter(x => x.ids.every(k => S.has(k)));
}
/* 分块跑，不卡页面 */
function chunked(list, fn, tick, job) {
  let n = 0; return new Promise(ok => (function step() { if (job !== mx.job) return ok(false); const t0 = performance.now();
    while (n < list.length && performance.now() - t0 < 24) fn(list[n++]); tick(n / Math.max(1, list.length)); if (n < list.length) return setTimeout(step); ok(true); })());
}
/* ---- 积分模拟：BOSS 按固定顺序出场，血量在队伍之间接力；每队 2 分钟 ---- */
const SC = MATRIX.score, NB = MATRIX.bosses.length, MIMIC = NB - 1;
const bossHp = (R, p) => R <= 2 ? SC.hp[R - 1][p === MIMIC ? 1 : 0] : R === 3 ? SC.base : SC.base * (1 + SC.step * (NB * (R - 4) + p + 1));
const coefOf = (R, p) => SC.coef[Math.min(R, 3) - 1][p === MIMIC ? 1 : 0];
const RESX = Engine.resMult(SC.res / 100) / Engine.resMult(.1), RES0 = Engine.resMult(0) / Engine.resMult(.1), lvOf = R => MATRIX.lv[Math.min(R, MATRIX.lv.length) - 1], defX = R => Engine.defMult(90, lvOf(R), 0, 0) / Engine.defMult(90, MATRIX.lv[0], 0, 0);
function vsBoss(x, p) { /* 这队打这只 BOSS 时的伤害倍率：属性抗性、BOSS 特性 */
  const B = MATRIX.bosses[p], m = x.r.mx; let f = 1;
  const res0 = B.tzUp && m.tz; if (res0) f *= RES0; else if (B.res) f -= (m.el[B.res] || 0) * (1 - RESX); if (B.stUp) f += m.st * B.stUp; if (B.rupUp) f += (m.rup || 0) * B.rupUp; if (B.dr) f *= 1 - B.dr; if (B.tb && m.shift) f *= 1 + B.tb; if (B.zxTb && m.zx) f *= 1 + B.zxTb; if (B.healUp && m.heal) f *= 1 + B.healUp; if (res0) f *= 1 + B.tzUp; return f;
}
function runTeam(x, st, eff, b) {
  let t = 120, pts = 0, s = { ...st }, kills = 0, k2 = 0; const d = x.r.mx[b] * eff;
  while (t > 1e-6 && d > 0) { const v = d * vsBoss(x, s.p) * defX(s.R), need = s.hp / v;
    if (need <= t) { pts += s.hp * coefOf(s.R, s.p) + (s.p === MIMIC ? SC.kill : 0); kills++; if (s.R >= 2) k2++; t -= need + SC.gap; s = s.p === MIMIC ? { R: s.R + 1, p: 0 } : { R: s.R, p: s.p + 1 }; s.hp = bossHp(s.R, s.p); }
    else { pts += v * t * coefOf(s.R, s.p); s.hp -= v * t; t = 0; } }
  return { pts: Math.floor(pts), s, kills, k2 };
}
/* 玩家可以按实测给某支队伍指定增幅回路；没指定时自动选积分最高的 */
const MXP_KEY = 'wuwa-mxp', mxPref = (() => { try { const v = JSON.parse(localStorage.getItem(MXP_KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } })();
const mxKeyT = ids => ids.slice().sort().join();
/* 玩家指定拿来当算力支援的队伍（整队拆掉，队员给别的队当支援） */
/* 玩家自己指定拿来当算力支援的角色（不排进任何队伍，每 3 名用一次算力支援） */
/* 算力支援只能用限定 5 星：不收 4 星、漂泊者和常驻 5 星 */
const STD5 = ['lingyang', 'encore', 'calcharo', 'jianxin', 'verina'], fodOk = k => !!CHARS[k] && !FOUR.includes(k) && !/^rover/.test(k) && !STD5.includes(k);
const MXF_KEY = 'wuwa-mxf', mxFod = (() => { try { const v = JSON.parse(localStorage.getItem(MXF_KEY)); return Array.isArray(v) ? v.filter(fodOk) : []; } catch { return []; } })();
/* 以前的“拿这队当支援”按钮已删除：清掉浏览器里留下的旧设置 */
const mxDrop = []; try { localStorage.removeItem('wuwa-mxd'); } catch {}
function simOrder(order, eff) {
  let s = { R: 1, p: 0, hp: bossHp(1, 0) }, tot = 0; const segs = [];
  for (const x of order) { let best = null; const pb = x.sp ? ['sp'] : MXK.includes(mxPref[mxKeyT(x.ids)]) ? [mxPref[mxKeyT(x.ids)]] : MXK; for (const b of pb) { const o = runTeam(x, s, eff, b); if (!best || o.pts > best.pts) best = { ...o, b, from: s }; } segs.push(best); tot += best.pts; s = best.s; }
  return { tot, segs, kt: segs.filter(g => g.kills).length, wv: segs.reduce((a, g) => a + g.kills, 0), end: s };
}
const MXT = SC.teams[SC.teams.length - 1], MXW = SC.waves[SC.waves.length - 1];
const mxObj = o => Math.min(o.kt, MXT) * 1e9 + Math.min(o.wv, MXW) * 1e7 + o.tot; /* 先拿满阶段奖励（6 支队伍各击败 1 波、累计 9 波），再比总分 */
const mxObjT = o => Math.min(o.kt, MXT) * 1e9 + Math.min(o.wv, MXW) * 1e7 + o.tot; /* 比较两种分法时用 */
/* 快速版积分模拟：只返回比较用的分数，和 simOrder＋mxObj 的结果一致（排顺序、换队要试几十万次） */
const fastT = new WeakMap(), HPT = [], CFT = [], DFT = []; for (let R = 1; R <= 40; R++) for (let p = 0; p < NB; p++) { const k = R * NB + p; HPT[k] = bossHp(R, p); CFT[k] = coefOf(R, p); DFT[k] = defX(R); }
const fastTab = x => { const pf = x.sp ? 'sp' : mxPref[mxKeyT(x.ids)] || ''; let q = fastT.get(x); if (q && q.pf === pf && q.r === x.r) return q.t; const l = x.sp ? ['sp'] : MXK.includes(pf) ? [pf] : MXK; q = { pf, r: x.r, t: l.map(b => MATRIX.bosses.map((_, p) => x.r.mx[b] * vsBoss(x, p))) }; fastT.set(x, q); return q.t; };
const LASTK = 40 * NB + NB - 1;
const fastStep = (x, eff, S) => { /* S = [BOSS 序号, 剩余血量, 总分, 击败过的队数, 波次]，返回打完这队之后的状态 */
  const T = fastTab(x), K = S[0], hp = S[1]; let bp = -1, bK = K, bh = hp, bn = 0;
  for (let q = 0; q < T.length; q++) { const D = T[q]; let k = K, h = hp, t = 120, pts = 0, n = 0;
    if (D[0] > 0) while (t > 1e-6 && k <= LASTK) { const p = k % NB, v = D[p] * eff * DFT[k], need = h / v; if (need <= t) { pts += h * CFT[k] + (p === MIMIC ? SC.kill : 0); n++; t -= need + SC.gap; k++; h = HPT[k]; } else { pts += v * t * CFT[k]; h -= v * t; t = 0; } }
    pts = Math.floor(pts); if (pts > bp) { bp = pts; bK = k; bh = h; bn = n; } }
  return [bK, bh, S[2] + bp, S[3] + (bn ? 1 : 0), S[4] + bn]; };
const fastEnd = S => Math.min(S[3], MXT) * 1e9 + Math.min(S[4], MXW) * 1e7 + S[2], FAST0 = [NB, HPT[NB], 0, 0, 0];
const fastScore = (order, eff, S = FAST0, i = 0) => { for (; i < order.length; i++) S = fastStep(order[i], eff, S); return fastEnd(S); };
const fastPre = (order, eff) => { const P = [FAST0]; for (const x of order) P.push(fastStep(x, eff, P[P.length - 1])); return P; };
function bestOrder(teams, eff, obj) { /* obj：换一种比较标准（任务配队用），不给就按预计总分 */
  const sc = obj ? n => obj(simOrder(n, eff)) : n => fastScore(n, eff);
  const starts = [teams.slice(), teams.slice().sort((p, q) => p.est - q.est), teams.slice().sort((p, q) => q.est - p.est)];
  let top = null;
  for (let o of starts) { let cur = sc(o), go = true;
    while (go) { go = false;
      for (let a = 0; a < o.length; a++) for (let b = 0; b < o.length; b++) { if (a === b) continue; const n = o.slice(), [x] = n.splice(a, 1); n.splice(b, 0, x); const r = sc(n); if (r > cur + .5) { o = n; cur = r; go = true; } }
      if (!go) for (let a = 0; a < o.length; a++) for (let b = a + 2; b < o.length; b++) { const n = o.slice(); n[a] = o[b]; n[b] = o[a]; const r = sc(n); if (r > cur + .5) { o = n; cur = r; go = true; } } }
    if (!top || cur > top.v) top = { o, v: cur }; }
  return { o: top.o, r: simOrder(top.o, eff) };
}
/* 出场顺序的深度搜索：随机挪位、互换，开始时允许变差一点，慢慢收紧；随机数固定 */
function deepOrder(teams, eff, steps = 24000) {
  let s0 = 777; const rnd = () => ((s0 = s0 * 1103515245 + 12345 & 0x7fffffff) / 0x7fffffff), n = teams.length;
  let T = teams.slice(), P = fastPre(T, eff), v = fastEnd(P[n]), top = T, tv = v; if (n < 3) return bestOrder(T, eff);
  for (let q = 0; q < steps; q++) { const heat = 1500 * (1 - q / steps) ** 2 + 1, a = Math.floor(rnd() * n), b = Math.floor(rnd() * n); if (a === b) continue;
    const N = T.slice(); if (rnd() < .5) { N[a] = T[b]; N[b] = T[a]; } else { const [x] = N.splice(a, 1); N.splice(b, 0, x); }
    const f = Math.min(a, b), w = fastScore(N, eff, P[f], f); if (w > v || rnd() < Math.exp((w - v) / heat)) { T = N; v = w; const Q = P.slice(0, f + 1); for (let i = f; i < n; i++) Q.push(fastStep(N[i], eff, Q[i])); P = Q; if (v > tv + .5) { tv = v; top = T; } } }
  return bestOrder(top, eff);
}
/* 奶妈和纯辅助的武器按实战习惯挑：先专武，再她默认带的武器（多是回能武器），再其他带共鸣效率的；
   本站不模拟能量，按伤害挑会把回能武器换成攻击武器，所以不按伤害排。她们拥有的专武也只留给本人 */
const SUPP = new Set(ROLES.heal.filter(k => !ROLES.main.includes(k) && !ROLES.sub.includes(k)));
const suppScore = (id, t) => { const w = wBase(t), W = WEAPONS[w]; return (w === SIG[id] ? 8 : 0) + (w === CHARS[id].gear?.weapon ? 4 : 0) + (W?.sub?.er ? 2 : 0) + (wRank(t) || 0) * .1 + (W?.star || 3) * .01; };
const suppSort = (id, l) => { if (SUPP.has(id)) l.sort((p, q) => suppScore(id, q.w) - suppScore(id, p.w) || q.v - p.v); };
const mxMemo = new Map(); /* 算过的分队结果：选了支援和没选支援的都留着，方便对比总分 */
/* 候选队伍（矩阵分队和任务配队共用）：每支配好各自最好的武器，并算出各增幅回路的 DPS */
const mxCands = new Map();
async function mxCand(tick, FOD, job) {
  const key = mxKeyNow(FOD); if (mxCands.has(key)) return mxCands.get(key);
  const own = Object.keys(mineSet.c).filter(k => CHARS[k]), noW = !Object.keys(mineSet.w).length, pool = mxPool(own.filter(k => !FOD.includes(k))); /* 玩家指定当支援的角色不排进队伍 */
  /* 1. 每名角色在自己最强的队伍里试一遍拥有的同类武器，排出先后 */
  const wr = {}, probe = [];
  for (const id of own) { const t = pool.find(x => x.ids.includes(id)); if (!t) continue; const ty = CHARS[id].weapon; /* 只用玩家记录过的武器，没有就用 3 星武器 */
    const ws = ownW().filter(w => WEAPONS[w]?.type === ty).concat(fall3(ty)); wr[id] = ws.map(w => ({ w, v: 0 })); wr[id].forEach(o => probe.push([id, t, o])); }
  if (!await chunked(probe, ([id, t, o]) => { o.v = Engine.run(mxCfg(t.ids, t.ord, t.ids.map(k => k === id ? o.w : null)), { lite: 1 }).dps; o.v = fair([id], [o.w], o.v); }, v => tick(v * .3), job)) return null;
  for (const id in wr) { wr[id].sort((p, q) => q.v - p.v); suppSort(id, wr[id]); }
  const sigs = new Set(own.filter(id => mx.sig || SUPP.has(id)).map(id => SIG[id]).filter(w => w && mineSet.w[w] !== undefined)); /* 开了“专武给本人”：拥有的专武只给本人 */
  /* 同一名角色出场两次时用的是同一把武器（武器装在角色身上），所以武器按角色记：这把武器已经给了谁，就只有他能再用 */
  const pick = (ids, used) => { const by = used.by ||= new Map(), held = used.held ||= new Map();
    return ids.map(id => { if (by.has(id)) return by.get(id); const sg = SIG[id], mine = w => !held.has(w) || held.get(w) === id, take = w => { if (wStar(w) > 3) { held.set(w, id); used.add(w); } by.set(id, w); return w; };
      if (sg && sigs.has(sg) && mine(sg)) return take(sg);
      const l = wr[id]; if (!l) return take(fall3(CHARS[id].weapon)); const o = l.find(o => wStar(o.w) === 3 || (mine(o.w) && !sigs.has(o.w))) || l.find(o => wStar(o.w) === 3); return take(o.w); }); };
  /* 2. 每支候选队伍用各自最好的武器跑一遍，同时得到四种增幅回路的 DPS */
  const cand = [];
  if (!await chunked(pool, x => { const ws = pick(x.ids, new Set()), r = mxRun(mxCfg(x.ids, x.ord, ws)); if (r.warn.length) return; const b = mxBest(r); cand.push({ ...x, ws, r, b, est: r.mx[b] }); }, v => tick(.3 + v * .45), job)) return null;
  cand.sort((p, q) => q.est - p.est);
  const cap = {}; own.forEach(k => { cap[who(k)] = (cap[who(k)] || 0) + (MATRIX.vigor2.includes(k) ? 2 : 1); }); for (const k in cap) cap[k] = Math.min(cap[k], 2);
  const res = { own, noW, pool, wr, sigs, pick, cand, cap }; if (mxCands.size > 6) mxCands.clear(); mxCands.set(key, res); return res;
}
/* 最近算出来的几组分法（只记队伍和武器），角色或武器变动后拿来当搜索起点 */
const MXS_KEY = 'wuwa-mxs', mxSeen = () => { try { const v = JSON.parse(localStorage.getItem(MXS_KEY)); return Array.isArray(v) ? v.filter(q => Array.isArray(q?.t) && q.t.every(z => Array.isArray(z?.[0]) && Array.isArray(z?.[1]) && z[0].every(k => CHARS[k]) && z[1].every(w => WEAPONS[wBase(w)]))) : []; } catch { return []; } };
const mxSaw = S => { const t = S.map(x => [x.ids, x.ws]), k = JSON.stringify(t); try { localStorage.setItem(MXS_KEY, JSON.stringify([{ sig: mx.sig, t }, ...mxSeen().filter(q => JSON.stringify(q.t) !== k)].slice(0, 6))); } catch {} };
async function mxPlan(tick, FOD = mxFod.slice()) {
  const EF = .8; /* 分队统一按轮椅轴比，切换手法时队伍不变，只重排出场顺序 */
  const key = mxKeyNow(FOD); if (mxMemo.has(key)) return mxMemo.get(key);
  const job = ++mx.job, own = Object.keys(mineSet.c).filter(k => CHARS[k]), noW = !Object.keys(mineSet.w).length;
  const C = await mxCand(tick, FOD, job); if (!C) return null; const { pool, wr, sigs, pick, cap } = C, cand = C.cand.map(x => ({ ...x }));
  /* 3. 选出一组互不冲突的队伍（队伍数不限）。分法非常多，只从一个起点改容易卡在差的分法上，所以：
     从 30 个不同的起点各做一遍局部搜索，再对最好的那组反复拆掉几队重新拼，共记下十几组好的分法；随机数固定，同样的数据每次结果一样 */
  const evalT = (x, ws) => { const r = mxRun(mxCfg(x.ids, x.ord, ws)), b = mxBest(r); return { r, b, est: r.mx[b] }; };
  const spots = Object.keys(cap), at = Object.fromEntries(spots.map((k, i) => [k, i])), cap0 = Int8Array.from(spots, k => cap[k]), M = cand.length;
  const ix = cand.map(x => x.ids.map(k => at[who(k)])), va = Float64Array.from(cand, x => x.est), byV = Array.from(va.keys()).sort((p, q) => va[q] - va[p]), left0 = new Int8Array(cap0.length);
  let seed = 20261230; const rnd = () => ((seed = seed * 1103515245 + 12345 & 0x7fffffff) / 0x7fffffff), sum = T => { let v = 0; for (const i of T) v += va[i]; return v; };
  const fill = (base, ban, list) => { left0.set(cap0); let n = 0; for (const c of cap0) n += c; for (const i of base) for (const k of ix[i]) { left0[k]--; n--; } const out = base.slice();
    for (let q = 0; q < M && n >= 3; q++) { const i = list[q], [p, u, w] = ix[i]; if (left0[p] > 0 && left0[u] > 0 && left0[w] > 0 && !ban.includes(i) && !out.includes(i)) { out.push(i); left0[p]--; left0[u]--; left0[w]--; n -= 3; } } return out; };
  const local = S0 => { let S = S0, v = sum(S), go = true, loops = 0; while (go && loops++ < 60) { go = false;
      outer: for (let a = 0; a < S.length; a++) for (let b = a; b < S.length; b++) { const x = S[a], y = S[b], T = fill(S.filter(i => i !== x && i !== y), [x, y], byV), t = sum(T); if (t > v + 1) { S = T; v = t; go = true; break outer; } } }
    return { S, v }; };
  const noisy = z => { const w = Float64Array.from(va, v => v * (1 + z * (rnd() - .5))); return byV.slice().sort((p, q) => w[q] - w[p]); };
  const found = new Map(), note = o => { const k = o.S.slice().sort((p, q) => p - q).join(); if (!found.has(k)) found.set(k, o); return o; };
  let topS = note(local(fill([], [], byV)));
  for (let q = 0; q < 170; q++) { if (q % 4 === 0) { await new Promise(r => setTimeout(r)); if (job !== mx.job) return null; tick(.75 + .1 * q / 170); }
    const o = q < 30 ? local(fill([], [], noisy(.5))) : (() => { const K = topS.S.slice(), n = 2 + Math.floor(rnd() * 4), out = []; for (let i = 0; i < n && K.length; i++) out.push(K.splice(Math.floor(rnd() * K.length), 1)[0]); return local(fill(K, [], noisy(.6))); })();
    note(o); if (o.v > topS.v + 1) topS = o; }
  /* 4. 把最好的十几组都分好武器（强队先挑，武器被占了就换次一档的再算）、排好出场顺序，按整场积分挑出最好的一组 */
  const arms = new Map(), armOf = (x, ws) => { const k = x.ids.join() + '|' + ws.join(); if (!arms.has(k)) arms.set(k, evalT(x, ws)); return arms.get(k); };
  const spN = Math.min(MATRIX.special?.uses || 0, Math.floor(FOD.filter(k => fodOk(k) && own.includes(k)).length / (MATRIX.special?.cost || 3)));
  let S = null, topV = -1;
  for (const o of [...found.values()].sort((p, q) => q.v - p.v).slice(0, 12)) { await new Promise(r => setTimeout(r)); if (job !== mx.job) return null;
    const used = wUsed(), T = o.S.map(i => cand[i]).sort((p, q) => q.est - p.est).map(x => { const ws = pick(x.ids, used); return ws.join() === x.ws.join() ? { ...x } : { ...x, ws, ...armOf(x, ws) }; });
    const z = spN ? mxAssign({ teams: T, uses: Math.min(spN, T.length) }, EF) : bestOrder(T, EF), v = mxObjT(z.r); if (v > topV) { topV = v; S = T; } }
  /* 4b. 直接按整场预计总分继续找：反复拆掉 2～5 队、用剩下的角色重新拼，再把新队插进最合适的出场位置；开始时允许暂时变差一点，避免卡住。
     以前算出来的分法只要现在还能用，也拿来当起点，所以多拥有一名角色时总分不会反而变低 */
  const idx = new Map(cand.map((x, i) => [x.ids.join(), i])), okW = new Set(ownW()), GEN = Math.max(0, spN);
  const reseat = (x, w0) => { const i = idx.get(x.ids.join()); return i === undefined ? null : { ...cand[i], i, ws: w0, ...armOf(cand[i], w0) }; };
  const spOf = new WeakMap(), asSp = x => { let y = spOf.get(x); if (!y) spOf.set(x, y = { ...x, sp: true }); return y; }, gainSp = x => x.r.mx.sp - x.est;
  /* 支援给谁：先按现有最好的分法完整比一次，之后跟着那几名主C走；凑不出来时给加成最多的队 */
  let spWho = []; const spMark = T => { if (!GEN) return T; const g = T.filter(x => spWho.includes(x.ids[0])).slice(0, GEN); if (g.length < GEN) g.push(...T.filter(x => !g.includes(x)).sort((p, q) => gainSp(q) - gainSp(p)).slice(0, GEN - g.length)); return T.map(x => g.includes(x) ? asSp(x) : x); };
  const val = T => fastScore(spMark(T), EF);
  const insert = (T, L) => { let o = T.slice(), v = 0; for (const x of L.sort((p, q) => q.est - p.est)) { const O = spMark(o.concat(x)), y = O.pop(), P = fastPre(O, EF); let t = null; for (let a = 0; a <= o.length; a++) { const w = fastScore(O, EF, fastStep(y, EF, P[a]), a); if (!t || w > t.w) t = { a, w }; } o.splice(t.a, 0, x); v = t.w; } return { T: o, v: L.length ? v : val(o) }; };
  const settle = o => { const back = new Map(), M0 = spMark(o.T); M0.forEach((y, i) => back.set(y, o.T[i])); let T = M0, P = fastPre(T, EF), v = fastEnd(P[T.length]), go = true;
    while (go) { go = false; for (let a = 0; a < T.length; a++) for (let b = 0; b < T.length; b++) { if (a === b) continue; const n = T.slice(), [x] = n.splice(a, 1); n.splice(b, 0, x); const f = Math.min(a, b), w = fastScore(n, EF, P[f], f); if (w > v + .5) { T = n; v = w; P = fastPre(T, EF); go = true; } } }
    return { T: T.map(y => back.get(y)), v }; };
  const rearm = (K, L) => { const u = wUsed(); u.by = new Map(); u.held = new Map(); K.forEach(x => x.ids.forEach((id, q) => { const w = x.ws[q]; u.by.set(id, w); if (wStar(w) > 3) { u.held.set(w, id); u.add(w); } }));
    return L.map(i => cand[i]).sort((p, q) => q.est - p.est).map(x => { const ws = pick(x.ids, u); return { ...x, i: idx.get(x.ids.join()), ws, ...(ws.join() === x.ws.join() ? {} : armOf(x, ws)) }; }); };
  /* 只在“剩下的角色凑得出来”的候选里随机挑，比把几千支候选全排一遍快得多 */
  const rebuild = K => { left0.set(cap0); const has = new Set(); for (const x of K) { has.add(x.i); for (const k of ix[x.i]) left0[k]--; }
    let F = []; for (let q = 0; q < M; q++) { const [p, u, w] = ix[q]; if (left0[p] > 0 && left0[u] > 0 && left0[w] > 0 && !has.has(q)) F.push([q, va[q] * (1 + .6 * (rnd() - .5))]); }
    F.sort((p, q) => q[1] - p[1]); const L = []; for (const [q] of F) { const [p, u, w] = ix[q]; if (left0[p] > 0 && left0[u] > 0 && left0[w] > 0) { L.push(q); left0[p]--; left0[u]--; left0[w]--; } }
    return L; };
  if (GEN) spWho = mxAssign({ teams: S, uses: Math.min(GEN, S.length) }, EF).o.filter(x => x.sp).map(x => x.ids[0]);
  const old = [], starts = [S.map(x => ({ ...x, i: idx.get(x.ids.join()) }))];
  for (const q of mxSeen().filter(q => q.sig === mx.sig)) { const c = { ...cap }, held = new Map(), K = []; /* 旧分法里还能用的队伍留下，缺的重新拼 */
    for (const [ids, ws] of q.t) { const i = idx.get(ids.join()); if (i === undefined || ids.some(k => c[who(k)] < 1) || ws.some((w, a) => wStar(w) > 3 && (!okW.has(w) || held.has(w) && held.get(w) !== ids[a]))) continue; ids.forEach((k, a) => { c[who(k)]--; held.set(ws[a], k); }); K.push(reseat({ ids }, ws)); }
    if (K.length === q.t.length) old.push(K);
    if (K.length > 3) starts.push(K.concat(rearm(K, rebuild(K)))); }
  /* 模拟退火：开始时允许变差几千分，慢慢收紧；随机数固定，同样的数据每次结果一样 */
  const [CH, RUNS, TMP, NMAX] = [2, 3000, 2500, 4]; let bestS = null, tb = performance.now(); const elite = new Map();
  for (const o of [...found.values()].sort((p, q) => q.v - p.v).slice(0, 12)) starts.push(rearm([], o.S.slice()));
  const heads = starts.map(T => settle(insert([], T.slice()))).sort((p, q) => q.v - p.v); bestS = heads[0];
  for (let c = 0; c < CH; c++) { let now = bestS;
    for (let q = 0; q < RUNS; q++) { if (performance.now() - tb > 30) { await new Promise(r => setTimeout(r)); if (job !== mx.job) return null; tb = performance.now(); tick(.8 + .15 * (c + q / RUNS) / CH); }
      const heat = TMP * (1 - q / RUNS) ** 2 + 1, K = now.T.slice(), n = 1 + Math.floor(rnd() * NMAX); for (let z = 0; z < n && K.length; z++) K.splice(Math.floor(rnd() * K.length), 1);
      const I = rebuild(K), e0 = now.T.reduce((a, x) => a + x.est, 0); if (K.reduce((a, x) => a + x.est, 0) + I.reduce((a, i) => a + va[i], 0) < e0 * .95) continue;
      const L = rearm(K, I); let o = insert(K, L); if (o.v < now.v - heat * 3 - 1500) continue; if (o.v > now.v - heat) o = settle(o);
      if (o.v > now.v || rnd() < Math.exp((o.v - now.v) / heat)) now = o; if (o.v > bestS.v + .5) bestS = o; if (o.v > bestS.v - 3500) { const k = o.T.map(x => x.i).sort((p, q) => p - q).join(), h = elite.get(k); if (!h || o.v > h.v) elite.set(k, o); } } }
  { const E = [...elite.values()].sort((p, q) => q.v - p.v).slice(0, 45); let t = null; for (const o of E.concat(bestS)) { if (performance.now() - tb > 30) { await new Promise(r => setTimeout(r)); if (job !== mx.job) return null; tb = performance.now(); } const z = deepOrder(spMark(o.T), EF, 8000), v = mxObj(z.r); if (!t || v > t.v) t = { v, T: z.o.map(y => { const x = { ...y }; delete x.sp; return x; }) }; } bestS = t; }
  S = bestS.T;
  /* 5. 武器再调一遍：两队同类武器互换、或换上没人用的武器，只要所有队伍的伤害总和更高就换（不让强队先挑就占走对别人更有用的武器） */
  const keep = (x, ws, o) => { x.ws = ws; x.r = o.r; x.b = o.b; x.est = o.est; };
  if (!noW && !mx.sig) for (let pass = 0, better = true; better && pass < 4; pass++) { better = false;
    const slots = []; S.forEach((x, a) => x.ids.forEach((id, q) => slots.push([a, q])));
    const seen = new Set(), twice = new Set(); S.forEach(x => x.ids.forEach(id => (seen.has(id) ? twice : seen).add(id))); /* 出场两次的角色两队共用一把武器，不单独换 */
    for (let u = 0; u < slots.length; u++) for (let v = u + 1; v < slots.length; v++) {
      const [a, q] = slots[u], [b2, q2] = slots[v], X = S[a], Y = S[b2], w1 = X.ws[q], w2 = Y.ws[q2];
      if (SUPP.has(X.ids[q]) || SUPP.has(Y.ids[q2]) || sigs.has(w1) || sigs.has(w2) || twice.has(X.ids[q]) || twice.has(Y.ids[q2])) continue;
      if (!w1 || !w2 || w1 === w2 || WEAPONS[w1].type !== CHARS[Y.ids[q2]].weapon || WEAPONS[w2].type !== CHARS[X.ids[q]].weapon) continue;
      if (a === b2) { const ws = X.ws.slice(); ws[q] = w2; ws[q2] = w1; const o = evalT(X, ws); if (fair(X.ids, ws, o.est) > fair(X.ids, X.ws, X.est) + 1) { keep(X, ws, o); better = true; } continue; }
      const wx = X.ws.slice(), wy = Y.ws.slice(); wx[q] = w2; wy[q2] = w1; const ox = evalT(X, wx), oy = evalT(Y, wy);
      if (fair(X.ids, wx, ox.est) + fair(Y.ids, wy, oy.est) > fair(X.ids, X.ws, X.est) + fair(Y.ids, Y.ws, Y.est) + 1) { keep(X, wx, ox); keep(Y, wy, oy); better = true; } }
    const taken = wUsed(S.flatMap(x => x.ws).filter(w => w && wStar(w) > 3));
    for (const [a, q] of slots) { const X = S[a]; if (SUPP.has(X.ids[q]) || twice.has(X.ids[q])) continue; for (const o of wr[X.ids[q]] || []) { if (o.w === X.ws[q] || sigs.has(o.w) || taken.has(o.w) && wStar(o.w) > 3) continue; const ws = X.ws.slice(); ws[q] = o.w; const r2 = evalT(X, ws); if (fair(X.ids, ws, r2.est) > fair(X.ids, X.ws, X.est) + 1) { if (wStar(X.ws[q]) > 3) taken.delete(X.ws[q]); if (wStar(o.w) > 3) taken.add(o.w); keep(X, ws, r2); better = true; } } } }
  const SPX = MATRIX.special, F = FOD.filter(k => fodOk(k) && own.includes(k)), uses = SPX ? Math.min(SPX.uses, Math.floor(F.length / SPX.cost), S.length) : 0, fod = F.slice(0, uses * (SPX?.cost || 0)), drop = null, noUse = null;
  /* 6. 换人：任意两队之间互换一名角色（连同武器），换完后两队各自重新排站位（1 号位要能当主C、3 号位要能当生存），
     按整套出场顺序的最终积分比较，更高就换。只按 DPS 总和分队、或者只换同一位置的人，会漏掉
     “长离＋露帕＋莉莉、仇远＋布兰特＋洛瑟菈”换成“长离＋露帕＋布兰特、仇远＋洛瑟菈＋莉莉”这种明显更好的分法 */
  { const inPool = new Set(pool.map(x => x.ids.join())), memo = new Map(), canH = (m, y) => ROLES.heal.includes(y) || Y3(m).includes(y);
    const arr = ids => [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(p => p.map(i => ids[i])).filter(t => inPool.has(t.join()) && canH(t[0], t[2])); /* 换完只收候选里本来就有的组合（推荐里有的，或主C＋有配合的副C＋生存），不拼出丽贝卡当主C 这种队 */
    const best = (X, ids, wOf) => { let top = null;
      for (const t of arr(ids)) { const ws = t.map(k => wOf[k]), key = t.join() + '|' + ws.join(); let o = memo.get(key);
        if (!o) { o = evalT({ ...X, ids: t }, ws); o.ok = !o.r.warn.length && LEAD(t, o.r.by); memo.set(key, o); }
        if (o.ok && (!top || o.est > top.est)) top = { ...X, ids: t, ws, r: o.r, b: o.b, est: o.est }; }
      return top; };
    let t0 = performance.now(), steps = 0;
    const swaps = async () => { let ord = bestOrder(S, EF).o, cur = fastScore(ord, EF);
    for (let pass = 0, better = true; better && pass < 3; pass++) { better = false;
      for (let a = 0; a < S.length; a++) for (let b = a + 1; b < S.length; b++) for (let q = 0; q < 3; q++) for (let q2 = 0; q2 < 3; q2++) {
        if (performance.now() - t0 > 30) { await new Promise(r => setTimeout(r)); if (job !== mx.job) return false; t0 = performance.now(); tick(Math.min(.99, .75 + (++steps) * .002)); }
        const X = S[a], Y = S[b], kx = X.ids[q], ky = Y.ids[q2]; if (who(kx) === who(ky)) continue;
        const ix = X.ids.map(k => k === kx ? ky : k), iy = Y.ids.map(k => k === ky ? kx : k); if (!ok3(ix) || !ok3(iy)) continue;
        const wOf = {}; X.ids.forEach((k, i) => wOf[k] = X.ws[i]); Y.ids.forEach((k, i) => wOf[k] = Y.ws[i]);
        const X2 = best(X, ix, wOf); if (!X2) continue; const Y2 = best(Y, iy, wOf); if (!Y2) continue;
        if (X2.est + Y2.est < (X.est + Y.est) * .9) continue; /* 伤害明显变差的不用再排顺序比积分 */
        const o2 = ord.map(t => t === X ? X2 : t === Y ? Y2 : t), v = fastScore(o2, EF);
        if (v > cur + 1) { S[a] = X2; S[b] = Y2; ord = o2; cur = v; better = true; } }
      if (better) { ord = bestOrder(S, EF).o; cur = fastScore(ord, EF); } } return true; };
    if (!await swaps()) return null;
    /* 有算力支援时，先按整场总分分好给哪几队，再带着它换一轮人：支援给了谁，会反过来影响怎么分队最划算；变好才采用 */
    if (uses) { const plain = x => { const y = { ...x }; delete y.sp; return y; }, old = S, a0 = mxAssign({ teams: S, uses }, EF); S = a0.o.slice(); if (!await swaps()) return null; S = S.map(plain); if (mxObjT(mxAssign({ teams: S, uses }, EF).r) <= mxObjT(a0.r)) S = old; } }
  const left = { ...cap }; S.forEach(x => x.ids.forEach(k => left[who(k)]--)); const rest = own.filter(k => k === who(k) || !own.includes(who(k))).filter(k => left[who(k)] > 0 && (MATRIX.vigor2.includes(k) ? left[who(k)] >= 1 : true));
  /* 7. 特殊回路·算力支援：只用玩家自己选的支援角色（限定 5 星），每 3 名用一次、最多 2 次；玩家没选就不用。
     给哪几队由 mxOrder 决定：把每种给法都排一遍完整的出场顺序，取整场预计总分最高的 */
  /* 最后再和换人之前的那组比一次，取高的；记下来，下次当起点 */
  { const full = T => (uses ? mxAssign({ teams: T, uses }, EF, 1) : deepOrder(T, EF)), w = [S, bestS.T, ...old].map(full).reduce((p, q) => mxObj(q.r) > mxObj(p.r) ? q : p); S = w.o.map(x => { const y = { ...x }; delete y.sp; return y; }); mxSaw(S); }
  tick(1); if (job !== mx.job) return null; const res = { teams: S, noW, own: own.length, rest: rest.filter(k => !fod.includes(k)), fod, uses, drop, noUse, orders: {} }; { const me = '[' + JSON.stringify(mineSet); for (const k of [...mxMemo.keys()]) if (!k.startsWith(me)) mxMemo.delete(k); } if (mxMemo.size > 8) mxMemo.clear(); mxMemo.set(key, res); /* 角色或装备变过的旧结果不再直接用，切回来时带着新找到的分法重算 */ return res;
}
/* 现在看的是哪一份分队：选了支援角色的（默认），还是没选支援角色的 */
const mxCur = () => mx.view === 'none' && mxFod.length && mxMemo.get(mxKeyNow([])) || mx.res;
/* 算力支援给哪几队：每种给法都完整排一遍出场顺序，取整场预计总分最高的；玩家指定了“用算力支援”的队一定给，指定了别的增幅的队不给 */
function mxAssign(R, eff, deep) {
  const pf = x => mxPref[mxKeyT(x.ids)], pin = R.teams.filter(x => pf(x) === 'sp').slice(0, R.uses), free = R.teams.filter(x => !pin.includes(x) && !MXK.includes(pf(x)));
  let G = [pin]; for (let k = pin.length; k < R.uses; k++) { const N = []; for (const g of G) free.forEach((x, i) => { if (!g.includes(x) && g.every(y => free.indexOf(y) < i)) N.push([...g, x]); }); if (!N.length) break; G = N; }
  const all = G.map(g => bestOrder(R.teams.map(x => g.includes(x) ? { ...x, sp: true } : x), eff)).sort((p, q) => mxObj(q.r) - mxObj(p.r));
  return deep ? all.slice(0, 3).map(v => deepOrder(v.o, eff)).reduce((p, q) => mxObj(q.r) > mxObj(p.r) ? q : p) : all[0];
}
const mxOrder = (R = mxCur()) => { const k = mx.eff; return R.orders[k] ||= R.uses ? mxAssign(R, k, 1) : deepOrder(R.teams, k); };
/* ---- 任务配队：只求完成本期任务，不求高分。每条任务单独给一套，打完重置再打下一条 ----
   主力＝负责完成任务的队伍；垫刀＝先上场把 BOSS 推进到合适的位置。最后一支垫刀队把目标 BOSS 打到只剩 10% 就停手，剩下的留给主力收 */
const TK_LOW = .1, TK_LIM = 120, TK_NEAR = 132, /* 限时 120 秒；算出来超一成以内的标“差一点”，模型本身就有这么大误差 */ tkMemo = new Map(), tkKey = () => mxKeyNow() + '|' + mx.eff + '|' + JSON.stringify(mxPref);
const tkGo = s => s.R * 10 + s.p + 1 - s.hp / bossHp(s.R, s.p); /* 进度：越大打得越远 */
const tkBuffs = x => x.sp ? ['sp'] : MXK.includes(mxPref[mxKeyT(x.ids)]) ? [mxPref[mxKeyT(x.ids)]] : MXK;
const tkBest = (x, s, eff, val) => tkBuffs(x).map(b => ({ ...runTeam(x, s, eff, b), b, from: s })).reduce((p, q) => val(q) > val(p) ? q : p);
/* 从状态 s 起连杀 k 只要多少秒 */
function tkTime(x, s0, eff, k) { let top = null;
  for (const b of tkBuffs(x)) { let s = { ...s0 }, t = 0; const d = x.r.mx[b] * eff; for (let i = 0; i < k; i++) { t += s.hp / (d * vsBoss(x, s.p) * defX(s.R)) + (i < k - 1 ? SC.gap : 0); s = s.p === MIMIC ? { R: s.R + 1, p: 0 } : { R: s.R, p: s.p + 1 }; s.hp = bossHp(s.R, s.p); } if (!top || t < top.t) top = { t, b }; }
  return top; }
/* 按顺序打一遍；hold 表示这一队打到 hold 这只 BOSS 剩 10% 就停手 */
function tkRun(steps, eff) { let s = { R: 1, p: 0, hp: bossHp(1, 0) }; const segs = [];
  for (const q of steps) { const o = tkBest(q.x, s, eff, q.k ? z => z.kills * 1e9 + z.pts : q.pts ? z => z.pts : z => tkGo(z.s)); if (q.hold && tkGo(o.s) > tkGo(q.hold)) { o.s = { ...q.hold }; o.held = true; } segs.push(o); s = o.s; }
  return { segs, end: s, wv: segs.reduce((a, g) => a + g.kills, 0) }; }
const tkHit = (T, steps, r) => T.t === 'waves' ? r.wv >= T.w : T.t === 'carry' ? r.segs.filter(g => g.k2 >= T.k).length >= T.teams : T.t === 'pts' ? r.segs.some((g, i) => g.pts >= T.p && steps[i].x.ids.some(k => tkWho(T).includes(k))) : false;
const tkWho = T => T.who === 'boost' ? Object.keys(MATRIX.boost) : T.who;
async function tkPlan(tick) {
  const key = tkKey(); if (tkMemo.has(key)) return tkMemo.get(key);
  const job = ++mx.job, eff = mx.eff, FOD = mxFod.slice(), C = await mxCand(v => tick(v * .8), FOD, job); if (!C) return null;
  const spN = Math.min(MATRIX.special.uses, Math.floor(FOD.filter(k => C.own.includes(k)).length / MATRIX.special.cost)), memo = new Map(), nap = async v => { tick(v); await new Promise(z => setTimeout(z)); return job === mx.job; };
  /* 同一次挑战里武器不能共用：按先后顺序挑武器，和单独最好的不一样就重算 */
  const arm = (x, used) => { const ws = C.pick(x.ids, used); if (ws.join() === x.ws.join()) return x; const k = x.ids.join() + '|' + ws.join(); if (!memo.has(k)) { const q = mxRun(mxCfg(x.ids, x.ord, ws)), b = mxBest(q); memo.set(k, { ...x, ws, r: q, b, est: q.mx[b] }); } return { ...memo.get(k), ...(x.sp ? { sp: true } : {}) }; };
  const free = base => { const left = { ...C.cap }; base.forEach(x => x.ids.forEach(k => left[who(k)]--)); return left; }, fits = (x, left) => x.ids.every(k => left[who(k)] > 0);
  /* 在主力以外的角色里，按伤害从高到低凑出互不冲突的垫刀队 */
  const byT = C.cand.slice().sort((p, q) => q.est - p.est), spare = (base, n) => { const left = free(base), out = []; for (const x of byT) { if (out.length >= n) break; if (fits(x, left)) { out.push(x); x.ids.forEach(k => left[who(k)]--); } } return out; };
  const order = l => l.length < 2 ? l : bestOrder(l, eff, o => tkGo(o.end)).o;
  /* 最少要几支垫刀队才能推进到 to */
  const feed = (base, to, lim = 8) => { const all = spare(base, lim), used = wUsed(), B = base.map(x => arm(x, used)), F = all.map(x => arm(x, used));
    for (let m = 0; m <= F.length; m++) { const l = order(F.slice(0, m)), o = tkRun(l.map((x, i) => ({ x, ...(i === m - 1 ? { hold: to } : {}) })), eff); if (tkGo(o.end) >= tkGo(to) - 1e-9) return { B, L: l.map((x, i) => ({ x, ...(i === m - 1 ? { hold: to } : {}) })) }; }
    return null; };
  const at = (R, p, low = TK_LOW) => ({ R, p, hp: bossHp(R, p) * low }), sp = x => spN && x.r.mx.sp > x.est ? { ...x, sp: true } : x, out = []; /* 算力支援比这队自己的增幅回路强才用，不强制 */
  for (const [ti, T] of MATRIX.tasks.entries()) { if (!await nap(.8 + .2 * ti / MATRIX.tasks.length)) return null; let res = null;
    if (T.t === 'waves') { const used = wUsed(), F = spare([], 12).map((x, i) => arm(i < spN ? sp(x) : x, used)); let last = null;
      for (let m = 1; m <= F.length; m++) { const L = order(F.slice(0, m)).map(x => ({ x })), o = tkRun(L, eff); last = o; if (o.wv >= T.w) { res = { L }; break; } }
      if (!res) res = { no: 'waves', got: last ? last.wv : 0 }; }
    else if (T.t === 'sum') { const used = wUsed(), L = order(spare([], 16).map(x => arm(x, used))).map(x => ({ x })); res = { sum: tkRun(L, eff).wv }; }
    else if (T.t === 'pts') { const W = tkWho(T), H = C.cand.filter(x => x.ids.some(k => W.includes(k))).slice(0, 12); if (!H.length) res = { no: 'lack' }; let far = null;
      for (const h of H) { const F0 = spare([h], 8); for (let m = 0; m <= F0.length; m++) { if (res && !res.no && m >= res.L.length - 1) break; const used = wUsed(), c = arm(sp(h), used), L = order(F0.slice(0, m).map(x => arm(x, used))).map(x => ({ x })).concat({ x: c, lead: 1, pts: 1 }), o = tkRun(L, eff), v = o.segs[m].pts; if (!far || v > far.v) far = { v, L }; if (v >= T.p) { res = { L }; break; } } if (!await nap(.9)) return null; }
      if (!res) res = { no: 'pts', got: far?.v || 0, x: far?.L.at(-1).x }; }
    else if (T.t === 'carry') { let far = null, top = null; const N0 = C.cand.slice(0, 60);
      const cs = []; for (let p = 0; p < NB; p++) for (const c of N0) { const x = sp(c), q = tkTime(x, at(T.R, p), eff, T.k); if (!far || q.t < far.t) far = { t: q.t, x }; if (q.t <= TK_LIM) cs.push({ x, p, t: q.t }); }
      cs.sort((a, b) => a.p - b.p || a.t - b.t); const seen = {}, pickd = cs.filter(c => (seen[c.p] = (seen[c.p] || 0) + 1) <= (T.teams > 1 ? 8 : 6));
      for (const c of pickd) { if (!await nap(.85)) return null;
        const best = (L, slack) => { const v = L.length * 100 + slack; if (!top || v < top.v) top = { v, L }; };
        if (T.teams === 1) { const q = feed([c.x], at(T.R, c.p)); if (!q) continue; const L = [...q.L, { x: q.B[0], lead: 1, k: 1 }], o = tkRun(L, eff); if (o.segs.at(-1).k2 >= T.k) best(L, tkTime(q.B[0], at(T.R, c.p), eff, T.k).t > 112 ? 60 : c.t / 10); }
        else { const s1 = tkBest(c.x, at(T.R, c.p), eff, z => z.kills * 1e9 + z.pts); if (s1.k2 < T.k) continue; const left = free([c.x]);
          const nx = N0.filter(x => fits(x, left)).map(x => ({ x: spN > (c.x.sp ? 1 : 0) ? sp(x) : x })).map(q => ({ ...q, t: tkTime(q.x, s1.s, eff, T.k).t })).sort((a, b) => a.t - b.t).slice(0, 3);
          for (const c2 of nx) { if (c2.t <= TK_LIM) { const q = feed([c.x, c2.x], at(T.R, c.p)); if (!q) continue; const L = [...q.L, { x: q.B[0], lead: 1, k: 1 }, { x: q.B[1], lead: 1, k: 1 }], o = tkRun(L, eff); if (tkHit(T, L, o)) { best(L, c2.t / 10); break; } }
            else { /* 第二支主力差一点：中间再垫一队，把下一只 BOSS 磨到残血 */
              const all = spare([c.x, c2.x], 1); if (!all.length) continue; const to = at(s1.s.R, s1.s.p), q2 = tkTime(c2.x, to, eff, T.k); if (q2.t > TK_LIM) continue; const m = all[0], q = feed([c.x, c2.x, m], at(T.R, c.p)); if (!q) continue;
              const L = [...q.L, { x: q.B[0], lead: 1, k: 1 }, { x: q.B[2], hold: to }, { x: q.B[1], lead: 1, k: 1 }], o = tkRun(L, eff); if (tkHit(T, L, o)) { best(L, q2.t / 10); break; } } } } }
      res = top ? { L: top.L } : { no: far && far.t <= TK_LIM ? 'feed' : 'time', t: far?.t || 0, x: far?.x }; }
    if (res.L) { res.r = tkRun(res.L, eff); if (T.t === 'carry') res.slow = Math.max(...res.L.map((q, i) => q.lead ? tkTime(q.x, res.r.segs[i].from, eff, T.k).t : 0)); res.r.lead = res.L.length > 1 && res.L.some(q => q.lead); res.also = MATRIX.tasks.filter(U => U !== T && U.t !== 'sum' && tkHit(U, res.L, res.r)).map(U => U.id); }
    out.push({ T, ...res }); }
  /* 至少打几次：每次选还没完成的任务里、一次能带走最多的那套 */
  const todo = new Set(out.filter(q => q.L).map(q => q.T.id)), runs = [];
  while (todo.size) { const q = out.filter(z => z.L).map(z => ({ z, n: [z.T.id, ...z.also].filter(i => todo.has(i)) })).sort((a, b) => b.n.length - a.n.length || a.z.L.length - b.z.L.length)[0]; runs.push({ id: q.z.T.id, does: q.n }); q.n.forEach(i => todo.delete(i)); }
  const res = { out, runs, spN, fod: FOD }; if (tkMemo.size > 8) tkMemo.clear(); tkMemo.set(key, res); return res;
}
const bossAt = s => `第 ${s.R} 轮 ${MATRIX.bosses[s.p].n}`;
function mxDraw(st) {
  $('dtot').innerHTML = '';
  const effs = [.8, .9], EFN = { .8: '轮椅轴', .9: '进阶轴' }, lvs = [90, 100, 110, 120];
  const task = mx.tab === 'task';
  $('dt').textContent = '矩阵配队'; $('dtab').innerHTML = `<span class="seg" role="group" aria-label="配队目标"><button data-mxt="score" class="${task ? '' : 'on'}" aria-pressed="${!task}">最高分</button><button data-mxt="task" class="${task ? 'on' : ''}" aria-pressed="${task}">完成任务</button></span><span class="mxp"><span>${MATRIX.name}</span> · <span>${MATRIX.phase}</span></span><button id="mxq" class="tcq mxq" aria-expanded="${!!mx.q}" aria-label="本期矩阵说明">？</button><span class="br"></span><span class="mxe">输出手法</span>` + effs.map(e => `<button data-eff="${e}" class="${mx.eff === e ? 'on' : ''}" aria-pressed="${mx.eff === e}">${EFN[e]}</button>`).join('') + `<span class="mxe mxh2">${mx.eff === .8 ? '不合轴，照着循环一个个打' : '会合轴，衔接熟练'}</span><span class="br"></span><button id="mxfpb" class="${mxFod.length ? 'on' : ''}">选支援角色${mxFod.length ? `<span class="mxfav" title="${mxFod.map(k => CHARS[k].name).join(' ')}">${mxFod.map(face).join('')}</span>` : ''}</button><button data-msig="1" class="${mx.sig ? 'on' : ''}" aria-pressed="${mx.sig}" title="${mx.sig ? '每把专武只给它对应的角色用' : '专武优先给本人，明显更好时才借给别人'}">专武只给本角色</button>`;
  const n = Object.keys(mineSet.c).filter(k => CHARS[k]).length, rules = `<details class="mxr"><summary>计算方法</summary><h4>怎么算的</h4><ul><li>先从你拥有的角色里选出一组互不冲突的队伍，让所有队伍的伤害总和最大；能凑出几队就排几队</li><li>每队 2 分钟按时间线算：第一轮从没有增益的状态开打，后面接稳定循环，最后没打完的一轮只算已经打出的动作</li><li>有 2 点体力的角色上场两次时，两队都带同一把武器（按矩阵规则，这把武器跟着角色也能用两次），专武不会被第二次出场换掉</li><li>再按 BOSS 血量和积分表模拟整场：BOSS 按顺序出场，没打完的血量留给下一队；每队按出场时碰到的 BOSS 挑最划算的增幅回路</li><li>出场顺序先保证阶段奖励拿满（6 支队伍各击败 1 波、累计 9 波），再按总分最高来排</li><li>BOSS 等级：第一轮 ${MATRIX.lv[0]} 级、第二轮 ${MATRIX.lv[1]} 级、第三轮起 ${MATRIX.lv[2]} 级，按等级算防御；被抗属性按 ${SC.res}% 抗性算（其他属性 10%）；每打死一只 BOSS 按 ${SC.gap} 秒空档算；轮椅轴按理论循环伤害的 80% 算，进阶轴按 90% 算，可以在上面切换</li><li>飞廉之猩的谐度破坏易伤每次 +12.5%、最多 4 层，但一层要破一次，2 分钟里按平均约 2 层（+25%）算</li><li>越晚的轮次，每点伤害换的积分越多（第 1、2、3 轮倍率约 ×1.00、×1.15、×1.25），所以同一队排得越后，预计积分越高</li><li>谐度破坏强化：骇破·偏移、集谐·偏移、震谐·偏移都算“附加谐度·偏移”，能吃到全队 +25%；“附加震谐·偏移后自身 +30%”只算附加了震谐·偏移的那名角色（如爱弥斯、琳奈、安娜）；恒谐·偏移的 +20%／+30% 暂不计算，因为本站还没有恒谐队</li><li>特殊回路·算力支援（敌人受到伤害 +45%，代替通常回路）：只用你点“选支援角色”选出的限定 5 星角色（4 星、漂泊者和常驻 5 星不能当支援），每 3 名用一次、最多 2 次，交给整场积分提升最多的队伍；没有选支援角色就不用算力支援</li><li>海维夏受到的震谐伤害 +100%，按每队震谐响应伤害的占比加；天演溯心按同奏队叠满 2 层（+30%，全属性抗性 0）算；无常凶鹭的治疗后 +10% 按队里有奶妈就算满</li><li>BOSS 血量和积分系数是社区整理的暂定数据；同一类增益按相加算，增幅回路和强化共鸣者按相乘算，强化共鸣者给全队的加成按常驻算</li></ul></details>`;
  const offi = `<div class="mxl mxoff"><h3 tabindex="-1">本期矩阵说明</h3><p class="hint">整理自游戏内的本期说明，以游戏内为准。<a href="${/^zh/.test(window.LANG || 'zh-Hans') ? 'https://mc.kurogames.com/' : 'https://wutheringwaves.kurogames.com/'}" target="_blank" rel="noopener">鸣潮官方网站</a></p><h4>规则</h4><ul>${MATRIX.rules.map(r => `<li>${r}</li>`).join('')}<li>可以上场 2 次：${MATRIX.vigor2.map(k => CHARS[k].name).join('、')}</li></ul><h4>增幅回路（每队开打前四选一）</h4><ul>${MXK.map(k => `<li><b>${MATRIX.buffs[k].n}</b>：${MATRIX.buffs[k].d}</li>`).join('')}</ul><h4>本期强化共鸣者</h4><p>${Object.entries(MATRIX.boost).map(([k, b]) => `${CHARS[k].name}（最终伤害 +${Math.round(b.fin * 100)}%${b.t ? '，放共鸣解放后' + b.t : ''}）`).join('、')}</p><h4>BOSS（按出场顺序）</h4><ul>${MATRIX.bosses.map(b => `<li><b>${b.n}</b>${b.res ? `（抗${b.res}）` : ''}：${b.t}</li>`).join('')}</ul><div class="row"><button id="mxqb" class="on">返回</button></div></div>`;
  if (mx.q) { $('dn').textContent = ''; $('dg').innerHTML = offi; return; }
  if (mx.fp) { const own5 = Object.keys(mineSet.c).filter(fodOk), max = MATRIX.special.cost * MATRIX.special.uses;
    $('dn').innerHTML = `<span>选出拿来当算力支援的角色（只能选限定 5 星，4 星、漂泊者和常驻 5 星不能当支援）：选中的角色不会排进任何队伍，每 ${MATRIX.special.cost} 名可以用一次算力支援，最多 ${max} 名。不选就不用算力支援。</span> <span class="cnt">已选 ${mxFod.length} / ${max}</span>`;
    $('dg').innerHTML = `<div class="mxl"><div class="mxfp">${own5.map(k => { const on = mxFod.includes(k); return `<button class="mxfo${on ? ' on' : ''}" data-mxf="${k}" aria-pressed="${on}"${!on && mxFod.length >= max ? ' disabled' : ''}>${face(k)}<span class="wn">${CHARS[k].name}</span>${on ? `<small>第 ${mxFod.indexOf(k) + 1} 名</small>` : ''}</button>`; }).join('') || '<p class="hint">“我的阵容”里还没有点亮限定 5 星角色。</p>'}</div>
<p class="hint">${mxFod.length % MATRIX.special.cost ? `<span>还差 ${MATRIX.special.cost - mxFod.length % MATRIX.special.cost} 名才凑够一次算力支援，不足 3 名的部分只会闲置。</span>` : ''}</p><div class="row"><button id="mxfpd" class="on">完成，重新分队</button><button id="mxfpx">返回</button><button id="mxfpc"${mxFod.length ? '' : ' disabled'}>全部清空</button></div></div>`; return; }
  if (n < 3) { $('dn').innerHTML = '先在“我的阵容”里点亮你拥有的共鸣者（至少 3 名），最好也记录武器，这里才能按你的账号分队。'; $('dg').innerHTML = `<div class="mxl"><button id="mx2mine" class="main">去设置我的阵容</button>${rules}</div>`; return; }
  if (st === 'run') { $('dn').innerHTML = `正在用你的 ${n} 名共鸣者分队…<progress id="pg" max="1" value="0" aria-label="计算进度"></progress>`; $('dg').innerHTML = `<div class="mxl">${rules}</div>`; return; }
  if (task) { const P = tkMemo.get(tkKey()); $('dn').textContent = ''; if (P) return tkDraw(P); openTk(); return; }
  const R = mxCur(), none = !mxFod.length || R !== mx.res; if (!R.teams.length) { $('dn').textContent = ''; $('dg').innerHTML = `<div class="mxl"><p>你拥有的角色凑不出完整的三人队，再去“我的阵容”多点亮几名吧（需要主力输出、副C和辅助/治疗）。</p>${rules}</div>`; return; }
  const { o, r } = mxOrder(), got = SC.waves.filter(t => r.wv >= t).length + SC.teams.filter(t => r.kt >= t).length, all = SC.waves.length + SC.teams.length;
  $('dn').textContent = ''; const intro = `<p class="hint mxin">用你拥有的共鸣者分出 ${o.length} 支队伍，按下面的顺序出场。 <button id="mxh" class="twrb" aria-expanded="${!!mx.help}">说明</button>${R.noW ? '<br><b>你还没有记录武器</b>，现在全部按 3 星武器算；去“我的阵容”点亮武器后结果会更准。' : ''}</p>${mx.help ? `<ul class="mxhelp"><li>每队按你在“我的阵容”里记录的链数、武器和阶数算，并标出该选的增幅回路、大概打到哪只 BOSS。</li><li>奶妈和辅助（维里奈、守岸人、卜灵、莫宁、穗穗等）先带自己的专武，再带常用的回能武器：本站不模拟能量，按伤害挑会给她们换上不回能的攻击武器。</li><li>每把武器只给一队。角色没有合适的武器时，换成你拥有的同类武器里伤害最高的；都被占用了就用 3 星武器（按 5 阶算）。</li><li>${mx.sig ? '现在专武只给它对应的角色用。' : '武器按总分来分，专武优先给本人，只有给别人明显更好时才会借用（卡片上会标出）；完全不想借用，就打开上面的“专武只给本角色”。'}</li><li>点“在计算器里打开这队”后，主页显示的是不带矩阵增益的普通 DPS。</li></ul>` : ''}`;
  const R0 = mxFod.length ? mxMemo.get(mxKeyNow([])) : R, t0 = R0 && R0.teams.length ? mxOrder(R0).r.tot : 0, t1 = mxFod.length && mx.res.teams.length ? mxOrder(mx.res).r.tot : 0, df = t0 && t1 ? t1 - t0 : 0, sp3 = MATRIX.special.cost;
  $('dtot').innerHTML = `<h4 class="mxct">预计总分</h4><div class="mxcmp"><button data-mxv="none" class="${none ? 'on' : ''}" aria-pressed="${none}"${t0 ? '' : ' disabled'}><small>未选支援角色</small><b class="num">${t0 ? int(t0) : '计算中…'}</b></button><button data-mxv="fod" class="${none ? '' : 'on'}" aria-pressed="${!none}"><small>选择支援角色</small>${mxFod.length ? `<b class="num">${int(t1)}</b>${t0 ? `<i class="num ${df >= 0 ? 'ok' : 'no'}">${df >= 0 ? '+' : '−'}${int(Math.abs(df))}</i>` : ''}${mx.res.fod.length ? '' : `<em>已选 ${mxFod.length} 名，不够 ${sp3} 名，还用不上</em>`}` : `<em>还没选，点这里去选 ${sp3} 名</em>`}</button></div>`;
  const sum = `${oddNote()}${intro}<div class="mxs"><div><small>击败波次（满 ${MXW}）</small><b class="num ${r.wv >= MXW ? 'ok' : 'no'}">${r.wv} 波</b></div><div><small>击败过敌人的队伍（满 ${MXT}）</small><b class="num ${r.kt >= MXT ? 'ok' : 'no'}">${r.kt} 队</b></div><div><small>阶段奖励</small><b class="num ${got === all ? 'ok' : ''}">${got} / ${all}</b></div></div>
<p class="hint">${got === all ? '阶段奖励可以全部拿到。' : r.wv >= 4 && r.kt >= 4 ? '星声可以领满，材料和称号还差一点。' : '星声要击败 4 波，并且有 4 支队伍各击败 1 波，现在还不够；可以切到进阶轴看看，或多练几个角色。'}</p>`;
  const card = (x, i) => { const g = r.segs[i], pk = mxPref[mxKeyT(x.ids)], w = x.ws, c = mxCfg(x.ids, x.ord, w), to = g.s, toLeft = Math.round(to.hp / bossHp(to.R, to.p) * 100);
    return `<div class="mxt"><div class="mxh"><span class="mxn">${i + 1}</span><span class="tri">${x.ids.map(face).join('')}</span><span class="mxv"><b class="num">${int(g.pts)}</b><small>预计积分</small></span></div>
<div class="mxbuf mx-${g.b === 'sp' ? 'gen' : g.b}"><small>${x.sp ? '开打前在“特殊回路”里选这个' : pk && pk !== 'sp' ? '按你指定的增幅回路' : '开打前选这个增幅回路'}</small><b>${MATRIX.buffs[g.b].n}</b><span>${MATRIX.buffs[g.b].d}</span>${x.sp ? `<span><span>提供支援的角色：</span>${nmL(spFor(x))}</span>` : ''}<em class="num">选它后矩阵 DPS ${int(x.r.mx[g.b])}</em><div class="mxpick" role="group" aria-label="改选增幅回路"><small>实测别的更好？改选：</small>${[...MXK, 'sp'].map(k => `<button data-mxb="${mxKeyT(x.ids)}|${k}" class="${g.b === k ? 'on' : ''}" aria-pressed="${g.b === k}"><span>${MATRIX.buffs[k].n}</span> <span class="num">${int(x.r.mx[k])}</span>${k === 'sp' && !R.uses ? `<small>要先选 ${sp3} 名支援</small>` : ''}</button>`).join('')}${pk && (pk !== 'sp' || R.uses) ? `<button data-mxb="${mxKeyT(x.ids)}|" class="mxau">恢复自动</button>` : ''}</div></div>
<ul class="mxm">${x.ids.map((k, q) => { const gg = c.gear[q], bo = MATRIX.boost[k]; return `<li><b class="nm">${CHARS[k].name}${bo ? '<i class="up">本期强化</i>' : ''}</b><span class="mxw">${wimg(gg.weapon, 'mwi')}${gg.seq} 链 · ${esc(gg.weapon)} ${gg.rank} 阶${w[q] && wStar(w[q]) === 3 ? '（3 星）' : ''}${(() => { const o = Object.keys(SIG).find(k => SIG[k] === gg.weapon); return o && o !== k ? `<i class="sigo">（${CHARS[o].name}的专武）</i>` : ''; })()}</span><span class="mxw">${setImg(gg.set, 'sim')}<span>${gg.set}</span></span></li>`; }).join('')}</ul>

<p class="mxo">从${bossAt(g.from)}（剩 ${Math.round(g.from.hp / bossHp(g.from.R, g.from.p) * 100)}%）打到${bossAt(to)}（剩 ${toLeft}%）${g.kills ? `，打死 ${g.kills} 只` : ''}</p><button data-mx="${i}">在计算器里打开这队</button></div>`; };
  const SEP = /^zh/.test(window.LANG || 'zh-Hans') ? '、' : ', ', nmL = l => l.map(k => `<b>${CHARS[k].name}</b>`).join(SEP);
  const sps = o.filter(x => x.sp), spFor = x => R.fod.slice(sps.indexOf(x) * MATRIX.special.cost, (sps.indexOf(x) + 1) * MATRIX.special.cost);
  const noUseNote = R.noUse ? `<p class="hint mxwarn">${R.noUse.map(D => `<span>你指定拿来当支援的这支队伍拆了也凑不出 3 名支援角色（还在别的队伍里上场的角色不能当支援），所以没有拆，照常上场：</span>${nmL(D.ids)} <button data-mxd="${mxKeyT(D.ids)}">取消这个指定</button>`).join('')}</p>` : '';
  const spNote = R.fod.length || R.drop ? `<p class="hint">${R.fod.length ? `<span>特殊回路·算力支援：</span>${sps.map(x => `<span>第 ${o.indexOf(x) + 1} 队用</span> ${nmL(spFor(x))} <span>提供支援</span>`).join(/^zh/.test(window.LANG || 'zh-Hans') ? '；' : '; ')}<span>（这些角色的疲劳值会清空，之后不能再上场）。</span>` : '<span>拆出来的角色凑不够 3 名支援（还在别的队伍里上场的角色不能当支援），这次没有用上算力支援。</span>'}${R.drop ? R.drop.map(D => mxDrop.includes(mxKeyT(D.ids)) ? `<span>按你的指定，拆掉了这支队伍来当支援：</span>${nmL(D.ids)} <button data-mxd="${mxKeyT(D.ids)}">恢复这队</button>` : `<span>为了凑够支援角色、让整场积分更高，拆掉了这支队伍：</span>${nmL(D.ids)}`).join('') : ''}</p>` : '';
  const used = new Set(R.teams.flatMap(x => x.ids)), r0 = R.rest.filter(k => !used.has(k)), r1 = R.rest.filter(k => used.has(k)), rest = (r0.length ? `<p class="hint"><span>没排进三人队的角色：</span>${nmL(r0)}<span>。他们可以组成单人或双人队再补一点分，这里没有算。</span></p>` : '') + (r1.length ? `<p class="hint"><span>本期可以上场 2 次、这里只用了 1 次的角色：</span>${nmL(r1)}</p>` : '');
  const onField = new Set(o.flatMap(x => x.ids).concat(R.fod).map(who)), idle5 = Object.keys(mineSet.c).filter(k => CHARS[k] && !FOUR.includes(k) && !/^rover/.test(k) && !onField.has(who(k)));
  const five = `<p class="hint mx5">${idle5.length ? `<span>没上场的 5 星角色：</span>${idle5.map(k => `<b>${CHARS[k].name}</b>`).join(/^zh/.test(window.LANG || 'zh-Hans') ? '、' : ', ')}<span>（没排进任何队伍，也没当算力支援）</span>` : '你拥有的 5 星角色都已经上场或当了支援。'}</p>`;
  $('dg').innerHTML = `<div class="mxl">${sum}${noUseNote}${spNote}${o.map(card).join('')}${rest}${five}${rules}</div>`;
}
const tkSec = v => Math.ceil(v);
function tkDraw(P) {
  const nmL = l => l.map(k => `<b>${CHARS[k].name}</b>`).join(/^zh/.test(window.LANG || 'zh-Hans') ? '、' : ', '), byId = Object.fromEntries(MATRIX.tasks.map((T, i) => [T.id, i + 1]));
  const ref = i => `<a href="#tk-${i}" class="tkr" data-tkto="${i}">${byId[i]}</a>`, done = P.out.filter(q => q.L).length;
  const team = (q, i, R) => { const g = R.segs[i], x = q.x, c = mxCfg(x.ids, x.ord, x.ws), h = q.hold;
    return `<li class="tkt${q.lead ? ' lead' : ''}"><span class="tkn">${i + 1}</span><span class="tri">${x.ids.map(face).join('')}</span><div class="tkm"><b>${x.ids.map(k => CHARS[k].name).join(' ')}</b>${R.lead ? `<i class="tkb">${q.lead ? '主力' : '垫刀'}</i>` : ''}
<span class="tkw">${x.ids.map((k, a) => `<span>${wimg(c.gear[a].weapon, 'mwi')}${esc(c.gear[a].weapon)}</span>`).join('')}</span>
<span class="tkd"><span>增幅回路：</span><b class="mxc-${g.b === 'sp' ? 'gen' : g.b}">${MATRIX.buffs[g.b].n}</b></span><span class="tkd">从${bossAt(g.from)}（剩 ${Math.round(g.from.hp / bossHp(g.from.R, g.from.p) * 100)}%）打到${bossAt(g.s)}（剩 ${Math.round(g.s.hp / bossHp(g.s.R, g.s.p) * 100)}%）${g.kills ? `，打死 ${g.kills} 只` : ''}</span>
${g.held ? `<em class="tkh">把${MATRIX.bosses[h.p].n}打到剩 10% 左右就停手，等时间走完，留给下一队收</em>` : ''}</div>${q.lead ? `<span class="tkp"><b class="num">${int(g.pts)}</b><small>预计积分</small></span>` : ''}</li>`; };
  const tip = `<p class="hint">${mx.eff === .8 ? '会合轴的话，切到进阶轴再看；' : ''}${P.spN ? '' : '也可以选 3 名支援角色，用上算力支援（伤害 +45%）。'}</p>`;
  const why = q => q.no === 'lack' ? `<p>${q.T.lack}</p>` : q.no === 'waves' ? `<p>所有角色都上场，大约能击败 ${q.got} 波，还差 ${q.T.w - q.got} 波。</p>` : q.no === 'pts' ? `<p>最接近的一队大约能拿 ${int(q.got)} 分，还差 ${int(q.T.p - q.got)} 分。</p>${q.x ? `<p>${nmL(q.x.ids)}</p>` : ''}` : q.no === 'feed' ? '<p>有队伍能当主力，但剩下的角色凑不出足够的垫刀队把 BOSS 推进到第 2 轮。</p>' : q.x ? `<p><span>最接近的是</span> ${nmL(q.x.ids)}<span>，大约要 ${tkSec(q.t)} 秒，限时 120 秒。</span></p>${tip}` : '<p>你拥有的角色还凑不出能打的队伍。</p>';
  const card = q => { const T = q.T, ok = !!q.L, S = T.t === 'sum';
    return `<details class="tkc${ok ? ' ok' : S ? '' : ' no'}" id="tk-${T.id}"><summary><span class="mxn">${byId[T.id]}</span><div><h4>${T.n}</h4><p><i class="tkg">${T.g}</i><span class="num">封装数据 ×${T.pt}</span></p></div><b class="tks">${ok ? `<span>要 ${q.L.length} 支队伍</span>${q.slow > 112 ? ' · <span>时间很紧</span>' : ''}` : S ? '慢慢累积' : q.no === 'time' && q.t <= TK_NEAR ? '差一点' : '暂时做不到'}</b></summary>
${ok ? `${q.slow > 112 ? `<p class="hint">主力连杀大约要 ${tkSec(q.slow)} 秒，限时 120 秒，要打得很顺才够。</p>` : ''}<ol class="tkl">${q.L.map((z, i) => team(z, i, q.r)).join('')}</ol>${q.also.length ? `<p class="tka"><span>这一次还能顺便完成</span> ${q.also.map(ref).join(' ')}</p>` : ''}` : S ? `<p>你一次大约能击败 ${q.sum} 波。本周期共 ${MATRIX.phases} 个阶段，每个阶段击败 ${Math.ceil(T.w / MATRIX.phases)} 波就够，正常打就会完成。</p>` : why(q)}</details>`; };
  $('dg').innerHTML = `<div class="mxl">${oddNote()}<div class="tki"><b>${P.runs.length ? `能完成 ${done} 条，最少打 ${P.runs.length} 次` : '现在的角色还完成不了这些任务'}</b>${P.runs.length ? `<ol>${P.runs.map((z, i) => `<li><span>第 ${i + 1} 次</span> <span>照任务</span> ${ref(z.id)} <span>的队伍打，完成</span> ${z.does.map(ref).join(' ')}</li>`).join('')}</ol>` : ''}<p class="hint">每条任务都是单独的一套，只用你拥有的角色。打完一条后全部重置、恢复疲劳值，再打下一条。</p></div>${P.out.map(card).join('')}
<details class="mxr"><summary>怎么算的</summary><ul><li>任务内容是游戏里本期${MATRIX.phase}的原文；1 只 BOSS 算 1 波，“轮次 2 后”按第 2 轮起算</li><li>优先用最少的队伍完成；主力连杀按 120 秒算满，超过 112 秒的会标“时间很紧”；算出来超时一成以内的标“差一点”，手法好或者 BOSS 多吃点伤害就有机会</li><li>垫刀队负责把 BOSS 推进到第 2 轮，最后一队把目标 BOSS 打到残血就停手，主力进场先收掉这一只，再接着打</li><li>封装数据累计 ${MATRIX.data.join('、')} 时各领一次周期奖励，最后一档是武器投影；循环任务每个阶段重置，挑战任务整个周期只能完成一次</li><li>累积击败 50 波的任务，同一阶段重复挑战算不算，没有查到明确说法，这里按每个阶段打一次估</li></ul></details></div>`;
}
async function openTk() { const key = tkKey(); if (!tkMemo.has(key)) mxDraw('run'); const P = await tkPlan(v => { const p = $('pg'); if (p) p.value = v; }); if (P && $('dlg').open && dm.t === 'mx' && mx.tab === 'task' && !mx.fp && !mx.q && key === tkKey()) mxDraw(); }
async function openMx() {
  mx.q = false; mx.fp = false; openDlg({ t: 'mx' }); if (mx.tab === 'task') return; if (Object.keys(mineSet.c).filter(k => CHARS[k]).length < 3) return;
  const shown = () => $('dlg').open && dm.t === 'mx', key = mxKeyNow();
  if (!mxMemo.has(key)) mxDraw('run'); const r = await mxPlan(v => { const p = $('pg'); if (p) p.value = v; }); if (!r) return; mx.res = r; mx.key = key; mx.view = ''; if (shown()) mxDraw();
  if (mxFod.length && !mxMemo.has(mxKeyNow([]))) { const q = await mxPlan(() => {}, []); if (q && shown() && mx.key === key && !mx.fp && !mx.q) { const y = $('dlg').scrollTop; mxDraw(); $('dlg').scrollTop = y; } } /* 顺便在后台算一份不用支援的，用来对比总分 */
}
function mxUse(i) {
  const x = mxOrder().o[i], c = mxCfg(x.ids, x.ord, x.ws); $('dlg').close(); rv = null; ownMode = true;
  edit(() => { x.ids.forEach((id, q) => { const g = clone(c.gear[q]); delete g.eauto; book[id] = g; delete hold[id]; }); cfg = build(x.ids, x.ord); sel = best(); ei = gi = 0; }, 1); $('dps').scrollIntoView({ block: 'center' });
}
/* ---- 深塔配队：深境区左中右三座塔。中间深境之塔 4 层按每层环境逐段折算；左右两塔按第 4 层的环境单独模拟
   疲劳度：每名角色 10 点，三座塔共用；左右塔打满 4 层要 10 点，深境之塔每层 5 点 ---- */
let twS = { key: '', all: null, mine: null, job: 0 }; if (location.hostname === '127.0.0.1') window.__tw = twS;
const TWF = TOWER.floors, TWS = TOWER.sides, TW_K = 24;
/* 6 个单位：左塔（4 层一起，10 点）、深境之塔 1～4 层（各 5 点）、右塔（4 层一起，10 点） */
const TWU = [{ k: 'L', n: TWS[0].n, cost: 10, side: 0 }, ...TWF.map((F, f) => ({ k: 'M' + f, n: '深境之塔' + F.n, cost: 5, f })), { k: 'R', n: TWS[1].n, cost: 10, side: 1 }];
const twVal = (x, u) => u.side !== undefined ? x.sd[u.side] : x.tw[u.f];
const twEnv = c => { c.enemy = clone(cfg.enemy); c.enemy.lv = TOWER.lv; c.inc = cfg.inc; c.tw = TWF; delete c.mx; return c; };
const sideEnv = (c, S) => { c = clone(c); c.enemy.lv = S.lv; c.enemy.res = { ...S.res }; c.env = S.env; delete c.tw; return c; };
const twKeyNow = () => JSON.stringify([mineSet, cfg.inc, VERSION]);
/* 我的阵容：专武有就用；没有就用拥有的同类武器里星级、基础攻击最高的；都没有用 3 星。不同队伍可以共用武器 */
const twW = id => { const ty = CHARS[id].weapon, sig = SIG[id]; if (sig && mineSet.w[sig] !== undefined) return sig;
  const l = Object.keys(mineSet.w).filter(w => WEAPONS[w]?.type === ty).sort((p, q) => SUPP.has(id) ? suppScore(id, q) - suppScore(id, p) : wStar(q) - wStar(p) || WEAPONS[q].atk - WEAPONS[p].atk); return l[0] || fall3(ty); };
function twChunk(list, fn, tick, job) {
  let n = 0; return new Promise(ok => (function step() { if (job !== twS.job) return ok(false); const t0 = performance.now();
    while (n < list.length && performance.now() - t0 < 24) fn(list[n++]); tick(n / Math.max(1, list.length)); if (n < list.length) return setTimeout(step); ok(true); })());
}
const twTop = (rows, u, k, per = k) => { const n = {}; return uniq(rows.slice().sort((p, q) => twVal(q, u) - twVal(p, u)), x => x.ids.slice().sort().join()).filter(x => (n[x.ids[0]] = (n[x.ids[0]] || 0) + 1) <= per).slice(0, k); };
const twRun = c => { const r = Engine.run(twEnv(c), { lite: 1 }); if (r.warn.length) return null; return { tw: r.tw, dps: r.dps, ...(() => { const rs = TWS.map(S => Engine.run(sideEnv(c, S), { lite: 1 })); return { sd: rs.map(x => x.dps), sb: rs.map(x => x.by.map(v => v / x.len)) }; })() }; };
/* 6 个单位分配：每名角色疲劳度不超过 10；先尽量填满单位，再让“和本单位最强队伍相比”最差的那个单位尽量高，最后比总和 */
function twAssign(rows, cs = TWU.map(u => u.cost), used0 = {}) {
  const C = TWU.map(u => twTop(rows.filter(x => x.ids.every(k => (used0[who(k)] || 0) < 10)), u, TW_K, 3)), top = TWU.map((u, q) => C[q][0] ? twVal(C[q][0], u) : 1), used = { ...used0 }, pick = []; let best = null;
  const order = TWU.map((_, q) => q).sort((a, b) => cs[b] - cs[a]); let nodes = 0;
  (function go(n, filled, low, sum) {
    if (++nodes > 3e5) return; /* 搜索上限，防止卡住 */
    if (best && filled + (order.length - n) < best.filled) return;
    if (best && filled + (order.length - n) === best.filled && low <= best.low - 1e-9 && n < order.length) return;
    if (n === order.length) { if (!best || filled > best.filled || filled === best.filled && (low > best.low + 1e-9 || Math.abs(low - best.low) < 1e-9 && sum > best.sum)) best = { filled, low, sum, pick: pick.slice() }; return; }
    const q = order[n], u = TWU[q], uc = cs[q];
    for (const x of C[q]) { const ks = x.ids.map(who); if (ks.some(k => (used[k] || 0) + uc > 10)) continue; const v = twVal(x, u) / top[q];
      if (best && filled + 1 + (order.length - n - 1) === best.filled && Math.min(low, v) < best.low - 1e-9) continue;
      ks.forEach(k => used[k] = (used[k] || 0) + uc); pick[q] = x; go(n + 1, filled + 1, Math.min(low, v), sum + v); pick[q] = undefined; ks.forEach(k => used[k] -= uc); }
    go(n + 1, filled, low, sum); /* 这个单位留空 */
  })(0, 0, Infinity, 0);
  return best && best.filled ? best.pick : null;
}
/* 挑战记录复写：上期左右两塔第 1～2 层（24 枚印记以上）或第 1～3 层（30 枚以上）满印记时，这期自动复写，
   用的还是上期那几名角色，他们照样扣这几层的疲劳度。所以左右两塔这期只要打剩下的层 */
const TC_KEY = 'wuwa-tc', tcF = a => [0, 1, 2].map(i => Array.isArray(a?.[i]) ? a[i].filter(k => CHARS[k]).slice(0, 3) : []);
const twTc = (() => { try { const v = JSON.parse(localStorage.getItem(TC_KEY)); if (v && typeof v === 'object') return { n: [0, 2, 3].includes(v.n) ? v.n : 0, L: tcF(v.L), R: tcF(v.R) }; } catch {} return { n: 0, L: tcF(), R: tcF() }; })();
const saveTc = () => { try { localStorage.setItem(TC_KEY, JSON.stringify(twTc)); } catch {} };
const twLocked = () => { const u = {}; if (twTc.n) ['L', 'R'].forEach(s => twTc[s].slice(0, twTc.n).forEach((ids, f) => ids.forEach(k => { k = who(k); u[k] = (u[k] || 0) + f + 1; }))); return u; };
/* 没有复写时，给左右两塔第 1～3 层每层推荐 1 名角色单人打：只挑输出角色，优先 2.0 以前的角色、再优先这期完全没用到的；
   第 3 层最难，先给最强的。单人伤害没法直接模拟，按这名角色在你的队伍里打出的个人伤害估算（取最高那队） */
function twSolo(rows, plan, cs, used0) {
  const used = { ...used0 }; plan.forEach((x, q) => x && x.ids.forEach(k => { k = who(k); used[k] = (used[k] || 0) + cs[q]; }));
  const val = [{}, {}]; rows.forEach(x => x.sb && x.ids.forEach((id, i) => [0, 1].forEach(s => { if ((val[s][id] || 0) < x.sb[s][i]) val[s][id] = x.sb[s][i]; })));
  const pool = Object.keys(mineSet.c).filter(k => CHARS[k] && (ROLES.main.includes(k) || ROLES.sub.includes(k) && !ROLES.heal.includes(k)));
  const tier = k => (PRE2.includes(k) ? 0 : 4) + (ROLES.main.includes(k) ? 0 : 2) + (used[who(k)] ? 1 : 0), taken = new Set(), out = [[null, null, null], [null, null, null]];
  for (const [s, f] of [[0, 2], [1, 2], [0, 1], [1, 1], [0, 0], [1, 0]]) {
    const q = s ? TWU.length - 1 : 0; if (cs[q] !== 4) continue;
    let b = null; for (const k of pool) { if (taken.has(who(k)) || (used[who(k)] || 0) + f + 1 > 10 || !val[s][k]) continue;
      if (!b || tier(k) < tier(b) || tier(k) === tier(b) && val[s][k] > val[s][b]) b = k; }
    if (b) { taken.add(who(b)); used[who(b)] = (used[who(b)] || 0) + f + 1; out[s][f] = { id: b, v: val[s][b] }; } }
  return out.map((o, s) => cs[s ? TWU.length - 1 : 0] === 4 && o.every(Boolean) ? o : null);
}
function twMake() {
  const R = twS, pk = JSON.stringify(twTc); if (R.pk === pk) return; R.pk = pk; R.rec = null;
  if (!R.mine || !R.mine.length) { R.plan = null; R.cs = TWU.map(u => u.cost); return; }
  const base = twLocked(), side = twTc.n === 3 ? 4 : twTc.n === 2 ? 7 : 10, last = TWU.length - 1;
  let cs = TWU.map(u => u.side !== undefined ? side : u.cost);
  if (!twTc.n) { cs = TWU.map(u => u.side !== undefined ? 4 : u.cost);
    for (let t = 0; t < 3; t++) { const plan = twAssign(R.mine, cs, base); if (!plan) break; const rec = twSolo(R.mine, plan, cs, base);
      if ((cs[0] !== 4 || rec[0]) && (cs[last] !== 4 || rec[1])) { R.plan = plan; R.rec = rec; R.cs = cs; return; }
      cs = cs.slice(); if (cs[0] === 4 && !rec[0]) cs[0] = 10; if (cs[last] === 4 && !rec[1]) cs[last] = 10; }
    cs = TWU.map(u => u.cost); }
  R.plan = twAssign(R.mine, cs, base); R.cs = cs;
}
async function twPlan(tick) {
  const key = twKeyNow(); if (twS.key === key && twS.mine) return twS;
  const job = ++twS.job, all = [], mine = [], own = Object.keys(mineSet.c).filter(k => CHARS[k]);
  const poolA = [];
  const poolM = own.length >= 3 ? mxPool(own) : [], nA = poolA.length, nM = poolM.length, T = nA + nM;
  const okA = await twChunk(poolA, x => { const r = twRun(pure(x.ids, x.ord)); if (r) all.push({ ...x, ...r }); }, v => tick(v * nA / Math.max(1, T)), job); if (!okA) return null;
  const okM = await twChunk(poolM, x => { const ws = x.ids.map(twW), r = twRun(ownCfg(x.ids, x.ord, ws)); if (r) mine.push({ ...x, ws, ...r }); }, v => tick((nA + v * nM) / Math.max(1, T)), job); if (!okM) return null;
  Object.assign(twS, { key, all, mine, pk: '', own: own.length }); twMake(); tick(1); return twS;
}
const twAlt = (q, k) => twTop(twS.mine.filter(x => !twS.plan || x !== twS.plan[q]), TWU[q], k, 2);
function twDraw(st) {
  $('dt').textContent = '深塔配队'; $('dtab').innerHTML = `<span class="mxp">本期：${TOWER.name}（${TOWER.ver}，到 ${TOWER.end}）</span>`;
  const rules = `<details class="mxr"><summary>本期规则和计算方法</summary><h4>规则</h4><ul>${TOWER.rules.map(r => `<li>${r}</li>`).join('')}</ul><h4>怎么算的</h4><ul><li>每支队伍按默认轴算一轮 DPS。深境之塔按每层敌人的属性抗性和深境干扰逐段折算，所以同一支队伍在 4 层的伤害不一样；左右两塔按第 4 层的环境单独模拟</li><li>敌人基础抗性 20%，和敌人同属性的伤害按 60% 抗性算，再加上深境干扰的抗性增减；深境之塔敌人 100 级，左右塔第 4 层 90 级</li><li>深境之塔第 3、4 层“开战 60 秒后伤害逐渐提升”对所有队伍都一样，没有算进去；“全属性抗性 +15%”在队伍附加异常效应后 15 秒内、或附加谐度·偏移后 30 秒内按解除算；左塔“敌人有异常效应时伤害加深”同样按附加异常效应后 15 秒内算</li><li>没有各层敌人的血量数据，所以这里只比 DPS，不预测通关时间和星数</li><li>左右两塔前三层的推荐：每层派 1 名输出角色单人打，优先 2.0 以前实装的角色，再优先这期没用到的；第 3 层给最强的。没法直接模拟单人，按这名角色在你的队伍里的个人伤害估算</li><li>只用“我的阵容”里你拥有的共鸣者，按你记录的链数和武器算，有专武用专武，没有就用拥有的同类武器里星级、基础攻击最高的</li><li>4 队分配：先尽量让每座塔、每层都有队伍；再比较每个位置的队伍和这个位置最强队伍的差距，让差距最大的那个位置尽量好</li></ul></details>`;
  const own = Object.keys(mineSet.c).filter(k => CHARS[k]).length;
  if (own < 3) { twS.rules = false; $('dn').innerHTML = '先在“我的阵容”里点亮你拥有的共鸣者（至少 3 名），最好也记录武器，这里才能按你的账号分配三座塔的队伍。'; $('dg').innerHTML = `<div class="mxl"><button id="mx2mine" class="main">去设置我的阵容</button>${rules}</div>`; return; }
  if (st === 'run') { $('dn').innerHTML = `正在按三座塔的环境计算…<progress id="pg" max="1" value="0" aria-label="计算进度"></progress>`; $('dg').innerHTML = `<div class="mxl">${rules}</div>`; return; }
  twMake(); const R = twS, plan = R.plan, V = twS.view || 'M', F = twS.floor || 0;
  const team = (x, q, i, src) => `<div class="twr"><span class="tri">${x.ids.map(face).join('')}</span><span class="twn">${x.ids.map(k => CHARS[k].name).join('、')}</span><b class="num">${int(twVal(x, TWU[q]))}</b><button data-tw="${src}|${q}|${i}">打开</button></div>`;
  const foeOf = u => u.side !== undefined ? `${TWS[u.side].foe}，${TWS[u.side].el}属性` : TWF[u.f].foe + (TWF[u.f].foe.includes('属性') ? '' : '，' + TWF[u.f].el + '属性');
  $('dn').innerHTML = `<span class="twdn">点一座塔展开。三座塔共用疲劳度（每名角色 10 点），打满一般要 4 支队伍。</span>`;
  const sk = q => q ? 'R' : 'L', rng = c => c === 4 ? '第 4 层' : c === 7 ? '第 3～4 层' : '第 1～4 层';
  const mini = ids => `<span class="tri">${ids.map(face).join('')}</span><span class="twn">${ids.length ? ids.map(k => CHARS[k].name).join('、') : '还没选'}</span>`;
  const copy = q => { const s = sk(q), seg = [[0, '不复写'], [2, '1～2 层已锁定'], [3, '1～3 层已锁定']];
    return `<small class="twh">上期挑战记录复写 <button class="tcq" data-tcq="1" aria-label="复写是什么">？</button></small><div class="row twfs tcs">${seg.map(([n, t]) => `<button data-tcn="${n}" class="${twTc.n === n ? 'on' : ''}" aria-pressed="${twTc.n === n}">${t}</button>`).join('')}</div>
${twTc.n ? `<div class="tcc">${twTc[s].slice(0, twTc.n).map((ids, f) => `<button data-tcp="${s}|${f}"><small>第 ${f + 1} 层</small><span class="tri">${ids.length ? ids.map(face).join('') : '<em>＋</em>'}</span></button>`).join('')}</div>` : ''}`; };
  const pick = () => { const { s, f } = twS.tp, cur = twTc[s][f], own = Object.keys(mineSet.c).filter(k => CHARS[k]);
    return `<small class="twh"><span>${s === 'L' ? TWS[0].n : TWS[1].n}</span> <span>第 ${f + 1} 层：选上期打这层的角色（最多 3 名）</span></small><div class="tcg">${own.map(k => `<button data-tck="${k}" class="${cur.includes(k) ? 'on' : ''}" aria-pressed="${cur.includes(k)}">${face(k)}<small>${CHARS[k].name}</small></button>`).join('')}</div><div class="row"><button data-tcd="1" class="on">完成</button></div>`; };
  const body = q => { const u = TWU[q], E = u.side !== undefined ? TWS[u.side] : TWF[u.f], sd = u.side !== undefined;
    if (sd && twS.tp && twS.tp.s === sk(u.side)) return pick();
    const c = plan && R.cs ? R.cs[q] : u.cost, rc = sd && R.rec ? R.rec[u.side] : null;
    return `<p class="twe"><small>${sd ? '第 4 层敌人' : '敌人'}</small><b>${foeOf(u)}</b></p><p class="twj" title="${E.t}">${E.t}</p>
${sd ? copy(u.side) : ''}
<small class="twh">${sd ? `推荐阵容（${rng(c)}）` : '推荐阵容'}</small>${plan && plan[q] ? team(plan[q], q, q, 'p').replace('class="twr"', 'class="twr twbest"') : `<p class="hint">${plan ? '疲劳度不够，这里没排上队伍。' : '你拥有的角色还凑不出完整的三人队伍。'}</p>`}
${rc ? `<small class="twh">建议第 1～3 层各派 1 名角色单人打（优先 2.0 以前的角色）</small><div class="tcc tso">${rc.map((o, f) => `<div>${face(o.id)}<span class="tsi"><small>第 ${f + 1} 层</small>${PRE2.includes(o.id) ? '<small class="tpre">2.0 前</small>' : ''}<span class="twn">${CHARS[o.id].name}</span><small class="num">约 ${int(o.v)}</small></span></div>`).join('')}</div><p class="hint tch">单人伤害按这名角色在你的队伍里的个人伤害估算，实际会低一些；能否满印记请自己试。拿满后以后每期都会复写在这里。</p>` : sd && plan && !twTc.n ? '<p class="hint tch">你拥有的输出角色不够每层单人打，这里按同一队打满 4 层算。</p>' : ''}
<div class="${sd ? 'twa sm' : 'twa'}${rc ? ' rc' : ''}"><small class="twh" title="按这个位置的伤害排，没有考虑和其他塔共用的疲劳度">其他可选队伍（不算疲劳度）</small>${twAlt(q, rc ? 1 : sd ? 2 : 3).map((x, i) => team(x, q, i, 'a')).join('')}</div>`; };
  const towers = [['L', TWS[0].n, TWS[0].el + '属性'], ['M', '深境之塔（中）', '4 层'], ['R', TWS[1].n, TWS[1].el + '属性']];
  const panel = ([k, n, sub]) => k !== V ? `<button class="twp" data-twv="${k}" aria-expanded="false"><span class="twc"><b>${n}</b><small>${sub}</small></span></button>`
    : `<section class="twp on" aria-label="${n}"><h3>${n}</h3>${k === 'M' ? `<div class="row twfs">${TWF.map((f, q) => `<button data-twf="${q}" class="${q === F ? 'on' : ''}" aria-pressed="${q === F}">${f.n}</button>`).join('')}</div>${body(1 + F)}` : body(k === 'L' ? 0 : 5)}${k !== 'M' && !plan ? '<p class="hint">按第 4 层算，前 3 层通常可以用同一队顺手打完。</p>' : ''}</section>`;
  $('dtab').insertAdjacentHTML('beforeend', ` <button id="twrb" class="twrb" aria-pressed="${!!twS.rules}">${twS.rules ? '返回三座塔' : '规则和算法'}</button>`);
  const tqH = `<small class="twh">挑战记录复写是什么</small><ul class="tcx"><li>上期结算时有 24 枚以上印记，且左右两塔第 1～2 层满印记：这期自动复写这 2 层。</li><li>30 枚以上，且第 1～3 层满印记：自动复写这 3 层。</li><li>复写沿用上期的角色，照样扣疲劳度（第 1 层 1 点、第 2 层 2 点、第 3 层 3 点）；每期满足条件就一直复写。</li><li>所以前三层适合交给以后不太用的角色，之后每期只打左右第 4 层和深境之塔 4 层。</li><li>在上面选复写了几层，再点每层选当时用的角色。</li></ul><div class="row"><button data-tqd="1" class="on">返回</button></div>`;
  $('dg').innerHTML = twS.tq ? `<div class="mxl"><section class="twp on">${tqH}</section></div>` : twS.rules ? `<div class="mxl">${rules.replace('<details class="mxr">', '<details class="mxr" open>')}</div>` : `<div class="mxl"><div class="twx">${towers.map(panel).join('')}</div></div>`;
}
async function openTw() {
  openDlg({ t: 'tw' }); twS.rules = false; twS.tq = false; twS.tp = null; if (twS.key === twKeyNow() && twS.mine) return twDraw();
  twDraw('run'); const r = await twPlan(v => { const p = $('pg'); if (p) p.value = v; }); if (r && $('dlg').open && dm.t === 'tw') twDraw();
}
function twUse(src, q, i) {
  const u = TWU[q], x = src === 'p' ? twS.plan[q] : src === 'r' ? twS.rec[u.side] : twAlt(q, 4)[i]; src = 'p'; $('dlg').close(); rv = null; ownMode = true;
  if (src === 'p') { const c = ownCfg(x.ids, x.ord, x.ws); edit(() => { x.ids.forEach((id, k) => { const g = clone(c.gear[k]); delete g.eauto; book[id] = g; delete hold[id]; }); cfg = build(x.ids, x.ord); sel = best(); ei = gi = 0; }, 1); }
  else edit(() => { x.ids.forEach(id => delete book[id]); cfg = myCfg(x.ids, x.ord); backOwn(); sel = best(); ei = gi = 0; }, 1);
  $('note').textContent = `已换成${u.n}的队伍：按这里的环境 DPS 约 ${int(twVal(x, u))}；主页显示的是默认敌人设置下的 DPS。`; $('dps').scrollIntoView({ block: 'center' });
}
/* ---- 我的阵容·推荐配队：照“主流配队”的推荐逐队来；没有的角色换成自己拥有的、这队伤害最高的替补，武器同理 ---- */
let mr = { key: '', res: null, job: 0 }, mrRunning = '';
const ownCfg = (ids, ord, ws) => { const c = mxCfg(ids, ord, ws); c.enemy = clone(cfg.enemy); delete c.mx; return c; }; /* 和矩阵配队一样按你记录的链数、武器、配装算，但不带矩阵增益 */
const mrKeyNow = () => JSON.stringify([mineSet, cfg.enemy, cfg.inc, VERSION]);
function mrChunk(list, fn, tick, job) {
  let n = 0; return new Promise(ok => (function step() { if (job !== mr.job) return ok(false); const t0 = performance.now();
    while (n < list.length && performance.now() - t0 < 24) fn(list[n++]); tick(n / Math.max(1, list.length)); if (n < list.length) return setTimeout(step); ok(true); })());
}
/* 能不能当主力输出：主力输出角色都可以；高链主C要你的链数够 */
const canMain = k => ROLES.main.includes(k) || MAIN_AT[k] !== undefined && (mineSet.c[k] || 0) >= MAIN_AT[k];
async function mrPlan(tick) {
  const key = mrKeyNow(); if (mr.key === key && mr.res) return mr.res;
  const job = ++mr.job, own = Object.keys(mineSet.c).filter(k => CHARS[k]), S = new Set(own), noW = !Object.keys(mineSet.w).length;
  /* 候选队伍：0+1 推荐，再加上主力输出 6+1 推荐（有些角色要高链才当主C，比如仇远 3 链后） */
  const up = ([i, j, k, o, dps]) => ({ ids: [i, j, k].map(n => RECS.k[n]), ord: ORDS[o], dps }), seenC = new Set();
  const recs = typeof RECS !== 'undefined' && RECS.l ? RECS.l.map(up).concat(Object.values(RECS.h || {}).flat().map(x => ({ ...up(x), dps: 0 })), Object.values(RECS.x || {}).flat().map(x => ({ ...up(x), dps: 0 }))).filter(x => { const q = x.ids.join(); return !seenC.has(q) && seenC.add(q); }) : [];
  /* 1. 每名角色在推荐里自己最强的队伍中，试一遍你拥有的同类武器，排出先后 */
  const wr = {}, probe = [];
  for (const id of own) { const ty = CHARS[id].weapon, ws = ownW().filter(w => WEAPONS[w]?.type === ty).concat(fall3(ty)); wr[id] = ws.map(w => ({ w, v: 0 })); const t = recs.find(x => x.ids.includes(id)); if (t && ws.length > 1) wr[id].forEach(o => probe.push([id, t, o])); }
  if (!await mrChunk(probe, ([id, t, o]) => { o.v = Engine.run(ownCfg(t.ids, t.ord, t.ids.map(k => k === id ? o.w : null)), { lite: 1 }).dps; o.v = fair([id], [o.w], o.v); }, v => tick(v * .3), job)) return null;
  for (const id in wr) { wr[id].sort((p, q) => q.v - p.v); suppSort(id, wr[id]); }
  const pick = ids => { const used = wUsed(); return ids.map(id => { const l = wr[id] || [{ w: fall3(CHARS[id].weapon) }], o = l.find(o => wStar(o.w) === 3 || !used.has(o.w)) || l[l.length - 1]; used.add(o.w); return o.w; }); };
  /* 每支队伍再单独试一遍武器：同一个角色当主力和当副C时，最合适的武器可能不一样；差不多时专武留给本人 */
  const refine = (ids, ord, ws) => { const sc = (w, d) => fair(ids, w, d); let cur = Engine.run(ownCfg(ids, ord, ws), { lite: 1 }).dps;
    for (let pass = 0; pass < 2; pass++) { let better = false;
      ids.forEach((id, q) => { for (const o of wr[id] || []) { if (o.w === ws[q] || wStar(o.w) > 3 && ws.includes(o.w)) continue; const t = ws.slice(); t[q] = o.w; const d = Engine.run(ownCfg(ids, ord, t), { lite: 1 }).dps; if (sc(t, d) > sc(ws, cur) + .5) { ws = t; cur = d; better = true; } } });
      if (!better) break; }
    return { ws, dps: cur }; };
  /* 2. 推荐里和这名主力输出搭配过的角色，按位置记下来，替补优先从里面选 */
  const mate = {}; recs.forEach(x => { const m = mate[x.ids[0]] ||= [new Set(), new Set()]; m[0].add(x.ids[1]); m[1].add(x.ids[2]); });
  const any = id => !ROLES.main.includes(id) && !ROLES.sub.includes(id) && !ROLES.heal.includes(id), fit = [k => ROLES.sub.includes(k) || ROLES.heal.includes(k) || any(k), (k, m) => Y3(m).includes(k)];
  const per = {}, tried = {}, seen = new Set(), memo = new Map(), out = [];
  const one = (x, force) => { const m = x.ids[0]; if (!S.has(m) || !force && (tried[m] = (tried[m] || 0) + 1) > 10) return;
    const opts = [1, 2].map(q => { const k = x.ids[q]; if (S.has(k)) return [k]; const l = own.filter(c => mate[m]?.[q - 1].has(c)); return l.length ? l : own.filter(c => fit[q - 1](c, m)); });
    let best = null;
    for (const a of opts[0]) for (const b of opts[1]) { const ids = [m, a, b]; if (!ok3(ids)) continue;
      for (const ord of S.has(x.ids[1]) && S.has(x.ids[2]) ? [x.ord] : ordsOf(b)) { const mk = ids.join() + ORDS.indexOf(ord); let r = memo.get(mk);
        if (!r) { const ws = pick(ids), res = Engine.run(ownCfg(ids, ord, ws), { lite: 1 }); r = { ids, ord, ws, dps: res.warn.length ? 0 : res.dps }; memo.set(mk, r); }
        if (!best || r.dps > best.dps) best = r; } }
    if (!best?.dps) return; const sk = best.ids.join(); if (seen.has(sk)) return; seen.add(sk); per[m] = (per[m] || 0) + 1; out.push({ ...best, ...refine(best.ids, best.ord, best.ws), from: x.ids }); return true; };
  /* 每名主力输出先试 0+1 推荐前几队和 6+1 推荐，按你的链数和武器算完，只留最好的 2 队 */
  const firstL = recs.filter(x => x.dps), sixL = recs.filter(x => !x.dps);
  const tL = {}, tX = {};
  if (!await mrChunk(firstL.concat(sixL), x => { const m = x.ids[0], c = x.dps ? tL : tX; if (!S.has(m) || !canMain(m) || (c[m] = (c[m] || 0) + 1) > (x.dps ? 6 : 4)) return; one(x, 1); }, v => tick(.3 + v * .6), job)) return null;
  { const byM = {}; out.forEach(x => (byM[x.ids[0]] ||= []).push(x)); out.length = 0; seen.clear(); Object.values(byM).forEach(l => l.sort((p, q) => q.dps - p.dps).slice(0, 2).forEach(x => { out.push(x); seen.add(x.ids.join()); })); }
  /* 还没被任何队伍带上的角色（主力输出以外），从推荐里再找一支带上他的队伍 */
  const left = own.filter(k => !canMain(k) && !out.some(x => x.ids.includes(k)));
  if (!await mrChunk(left, k => { for (const x of recs) if (x.ids.indexOf(k) > 0 && S.has(x.ids[0]) && canMain(x.ids[0]) && one(x, 1) && out[out.length - 1].ids.includes(k)) return;
    /* 推荐里没有现成的队伍：用你拥有的主力输出 + 他 + 一名治疗（他自己能治疗就换成副C位）直接算 */
    const heal = ROLES.heal.includes(k) && !ROLES.sub.includes(k), mid = heal ? own.filter(c => c !== k && fit[0](c) && !canMain(c)) : [k], tail = heal ? [k] : own.filter(c => c !== k && ROLES.heal.includes(c)); let bb = null;
    for (const m of own.filter(canMain)) for (const a of mid) for (const y of tail) { const ids = [m, a, y]; if (!ok3(ids)) continue; for (const ord of ordsOf(y)) { const ws = pick(ids), r = Engine.run(ownCfg(ids, ord, ws), { lite: 1 }); if (!r.warn.length && (!bb || r.dps > bb.dps)) bb = { ids, ord, ws, dps: r.dps }; } }
    if (bb && !seen.has(bb.ids.join())) { seen.add(bb.ids.join()); out.push({ ...bb, ...refine(bb.ids, bb.ord, bb.ws), from: bb.ids }); } }, v => tick(.9 + v * .1), job)) return null;
  out.sort((p, q) => q.dps - p.dps); tick(1); if (job !== mr.job) return null; mr.key = key; mr.res = { teams: out, noW }; return mr.res;
}
function mrOpen() {
  const key = mrKeyNow(); if (mr.key === key && mr.res) return mrDraw(); mrDraw('run'); if (Object.keys(mineSet.c).filter(k => CHARS[k]).length < 3 || mrRunning === key) return; mrRunning = key;
  mrPlan(v => { const p = $('pg'); if (p) p.value = v; }).then(r => { if (mrRunning === key) mrRunning = ''; if (r && $('dlg').open && dm.t === 'mine' && dm.mm === 'r' && !dm.ge) mrDraw(); });
}
function mrDraw(st) {
  const own = Object.keys(mineSet.c).filter(k => CHARS[k]), n = own.length;
  if (n < 3) { $('dn').innerHTML = '先在“共鸣者”里点亮你拥有的角色（至少 3 名），最好也在“武器”里记录武器，这里才能按你的账号配队。'; $('dg').innerHTML = ''; return; }
  const R = mr.res, ok = st !== 'run' && R, f = dm.mfr || '';
  $('dn').innerHTML = (ok ? `和“主流配队”一样，只显示你拥有的角色。上面是主力输出：换成他站 1 号位、全队伤害最高的队伍；下面是其他角色：换成带上他的最强队伍。队友没有就换成你拥有的替补，武器只用你记录过的（没有就用 3 星武器，按 5 阶算），按你记录的链数和配装计算。数字是这支队伍的 DPS。${R.noW ? '<br><b>你还没有记录武器</b>，现在全部按 3 星武器算。' : ''}` : `正在按主流配队的推荐，用你的 ${n} 名共鸣者配队…<progress id="pg" max="1" value="0" aria-label="计算进度"></progress>`);
  const best = k => ok ? R.teams.reduce((b, x, q) => (canMain(k) ? x.ids[0] === k : x.ids.includes(k)) && (!b || x.dps > R.teams[b.q].dps) ? { q } : b, null) : null;
  const cell = k => { const b = best(k), x = b && R.teams[b.q]; return [k, x ? x.dps : 0, `<button data-mrc="${b ? b.q : ''}"${ok && !x ? ' disabled' : ''}${x ? ` title="${x.ids.map(i => CHARS[i].name).join('、')}"` : ''}>${face(k)}${CHARS[k].name}<small class="num">${!ok ? '计算中' : x ? int(x.dps) : '无可用队伍'}</small></button>`]; };
  const grp = l => { const r = l.filter(k => !f || CHARS[k].el === f).map(cell); if (ok) r.sort((p, q) => q[1] - p[1]); return r.map(x => x[2]).join(''); };
  const mainL = own.filter(canMain), rest = own.filter(k => !canMain(k)), a = grp(mainL), b = grp(rest);
  $('dg').innerHTML = (a ? '<h3>主力输出</h3>' + a : '') + (b ? '<h3>其他</h3>' + b : '') || '<p>你拥有的角色里暂时没有这个属性的。</p>';
}
function mrUse(i) {
  const x = mr.res.teams[i], c = ownCfg(x.ids, x.ord, x.ws); $('dlg').close(); rv = null; ownMode = true;
  edit(() => { x.ids.forEach((id, q) => { const g = clone(c.gear[q]); delete g.eauto; book[id] = g; delete hold[id]; }); cfg = build(x.ids, x.ord); sel = best(); ei = gi = 0; }, 1); $('dps').scrollIntoView({ block: 'center' });
}
/* ---- 查看角色：技能介绍、技能倍率、共鸣链、基础属性。数据来自库街区鸣潮WIKI，按角色拆成 info/*.json，点开时才加载 ---- */
const INFO = {};
function openView(id) {
  openDlg({ t: 'view', vid: id, vt: dm.t === 'view' && dm.vid === id ? dm.vt : 'base', vl: dm.vl || 10, wr: 0 });
  if (INFO[id]) return; const get = u => fetch(u).then(r => r.ok ? r.json() : Promise.reject(r.status));
  (LANG === 'zh-Hans' ? get(`info/${id}.json`) : get(`info-${LANG}/${id}.json`).catch(() => get(`info/${id}.json`))) /* 这个语言的资料缺了就退回中文资料 */.then(j => { INFO[id] = j; }, () => { INFO[id] = { err: 1 }; }).then(() => { if ($('dlg').open && dm.t === 'view' && dm.vid === id) viewDraw(); });
}
const vTpl = h => { const t = document.createElement('template'); t.innerHTML = h; return t.content; };
/* 技能数据表只显示选中的等级：第一列是名称，再加上这一级的数值 */
function lvOnly(h, lv) {
  const f = vTpl(h);
  f.querySelectorAll('table').forEach(tb => { const rows = [...tb.querySelectorAll('tr')]; if (!rows.length || !tb.classList.contains('lv') && rows[0].cells[0]?.textContent.trim() !== '等级') { const w = document.createElement('div'); w.className = 'vsc'; tb.replaceWith(w); w.append(tb); return; }
    rows.forEach((r, q) => { [...r.cells].forEach((c, k) => { if (k && k !== lv) c.remove(); }); if (!q) { r.cells[0].textContent = tr('技能数据'); if (r.cells[1]) r.cells[1].textContent = `Lv ${lv}`; r.className = 'vh'; } });
    tb.className = 'vlt'; });
  const d = document.createElement('div'); d.append(f); return d.innerHTML;
}
function viewDraw() {
  const id = dm.vid, c = CHARS[id], x = INFO[id], at = cfg.team.indexOf(id), seq = at >= 0 ? cfg.gear[at].seq : null;
  $('dt').innerHTML = `${esc(c.name)}${x?.sub ? ` <small class="vsub">${esc(x.sub)}</small>` : ''}`;
  if (!x) { $('dtab').innerHTML = ''; $('dn').textContent = '正在读取角色资料…'; $('dg').innerHTML = ''; return; }
  if (x.err) { $('dtab').innerHTML = ''; $('dn').textContent = '角色资料没能读取，请检查网络后再点一次“查看”。'; $('dg').innerHTML = ''; return; }
  const OFF = x.src === 'encore', NT = OFF ? ' translate="no"' : ''; /* 其他语言是游戏官方原文，不再经过翻译层 */
  const tabs = [['base', '基础信息'], ...x.skills.map(([n], q) => ['s' + q, n]), ['chain', '共鸣链'], ...(SIG[id] ? [['wpn', '专属武器']] : [])], vt = tabs.some(t => t[0] === dm.vt) ? dm.vt : 'base';
  $('dtab').innerHTML = tabs.map(([v, n]) => `<button data-vt="${v}" class="${vt === v ? 'on' : ''}" aria-pressed="${vt === v}"${OFF && v[0] === 's' ? NT : ''}>${esc(n)}</button>`).join('');
  $('dn').innerHTML = OFF ? SRC_ENCORE : `资料来自 <a href="https://wiki.kurobbs.com/mc/item/${encodeURIComponent(x.wid)}" target="_blank" rel="noopener">库街区鸣潮WIKI</a>（${esc(String(x.upd).slice(0, 10))} 更新），以游戏内为准。`;
  let body = '';
  if (vt === 'base') body = `<div class="vchips"${NT}>${x.info.map(t => `<span>${esc(t)}</span>`).join('')}</div><h4>90 级基础属性</h4><div class="vsc">${x.stats || `<table><tr><td>基础生命</td><td class="num">${int(c.hp)}</td></tr><tr><td>基础攻击</td><td class="num">${int(c.atk)}</td></tr><tr><td>基础防御</td><td class="num">${int(c.def)}</td></tr></table>`}</div>${x.style ? `<h4>战斗风格</h4><div class="vsty">${x.style}</div>` : ''}`;
  else if (vt === 'wpn') { body = wpnBody(SIG[id], dm.wr || (at >= 0 && cfg.gear[at].weapon === SIG[id] ? cfg.gear[at].rank : 1)); if (!WINFO) loadW().then(() => { if ($('dlg').open && dm.t === 'view' && dm.vt === 'wpn') viewDraw(); }); }
  else if (vt === 'chain') { const rows = [...vTpl(x.chain).querySelectorAll('tr')].filter(r => r.cells.length >= 2 && r.cells[0].textContent.trim() !== '名称');
    body = (seq !== null ? `<p class="vnow">当前队伍里是 <b>${seq} 链</b>${seq ? '，已解锁的共鸣链标亮了' : '，还没有解锁共鸣链'}。</p>` : '') + rows.map((r, q) => `<div class="vchn${seq !== null && q < seq ? ' on' : ''}"><div class="vcn"><span class="num">${q + 1} 链</span><b${NT}>${esc(r.cells[0].textContent.trim())}</b></div><div${NT}>${r.cells[1].innerHTML}</div></div>`).join(''); }
  else { const lv = Math.min(10, Math.max(1, dm.vl || 10)); body = `<label class="vlv">技能等级<select id="vlv" data-vl="1">${Array.from({ length: 10 }, (_, q) => `<option value="${q + 1}"${q + 1 === lv ? ' selected' : ''}>Lv ${q + 1}</option>`).join('')}</select></label>` + `<div${NT}>${lvOnly(x.skills[+vt.slice(1)][1], lv)}</div>`; }
  $('dg').innerHTML = `<div class="vw">${body}</div>`;
}
/* ---- 武器资料：数据来自库街区鸣潮WIKI，存在 weapons.json，第一次打开时加载 ---- */
let WINFO = null, wLoad = null;
const SRC_ENCORE = '资料来自 <a href="https://encore.moe" target="_blank" rel="noopener">encore.moe</a>（游戏官方文本），以游戏内为准。';
const loadW = () => wLoad ||= Promise.all(['weapons.json', LANG === 'zh-Hans' ? null : `weapons-${LANG}.json`].map(u => u && fetch(u).then(r => r.ok ? r.json() : Promise.reject(r.status))))
  .then(([j, o]) => { if (o) for (const k in j) if (o[k]) j[k] = { ...j[k], ...o[k], off: 1 }; WINFO = j; }, () => { WINFO = {}; wLoad = null; });
/* 被动里的 (12%/15%/18%/21%/24%) 只显示选中阶数的数值 */
const wst = t => { const q = t.split('：'); return q.length === 2 ? tr(q[0]) + (LANG.startsWith('zh') ? '：' : ': ') + q[1] : tr(t); };
const rankText = (h, r) => h.replace(/(\s*)(?:[（(]\s*)?<b>\s*[（(]?\s*([^<]+?)\s*[）)]?\s*<\/b>(?:\s*[）)])?(\s*)/g, (m, a, v, z) => { const p = v.split('/').map(x => x.trim()); return p.length === 5 ? `${a}<b class="rk" title="${esc(tr('1～5 阶'))}：${esc(p.join(' / '))}">${esc(p[r - 1])}</b>${z}` : m; });
function wpnBody(w, r) {
  r = Math.min(5, Math.max(1, r || 1));
  if (!WINFO) return '<p>正在读取武器资料…</p>';
  const x = WINFO[w], m = WEAPONS[w]; if (!x) return `<p>暂时没有${esc(w)}的资料。</p>`;
  const owner = Object.keys(SIG).find(k => SIG[k] === w), star = m?.star || 5;
  return `<div class="wvh">${wimg(w, 'wvi')}<div><b class="wvn">${esc(w)}</b><div class="vchips"><span>${'★'.repeat(star)}</span><span${x.off ? ' translate="no"' : ''}>${esc(x.type)}</span>${x.ver ? `<span>${esc(x.ver)} 实装</span>` : ''}${owner ? `<span>${esc(CHARS[owner].name)}的专武</span>` : ''}</div></div></div>
<h4>90 级属性</h4><div class="vchips" translate="no">${x.s90.map(t => `<span>${esc(wst(t))}</span>`).join('')}</div><p class="vnow" translate="no">${esc(tr('1 级'))}${LANG.startsWith('zh') ? '：' : ': '}${x.s1.map(t => esc(wst(t))).join(LANG.startsWith('zh') ? '，' : ', ')}</p>
<label class="vlv">谐振阶数<select id="wrk" data-wr="1">${[1, 2, 3, 4, 5].map(k => `<option value="${k}"${k === r ? ' selected' : ''}>${k} 阶</option>`).join('')}</select></label><div class="wvd"${x.off ? ' translate="no"' : ''}>${x.rn ? `<p><b>${esc(x.rn)}</b></p>` : ''}${rankText(x.desc, r)}</div>
<p class="vnow">${x.off ? SRC_ENCORE : `资料来自 <a href="https://wiki.kurobbs.com/mc/item/${encodeURIComponent(x.wid)}" target="_blank" rel="noopener">库街区鸣潮WIKI</a>（${esc(String(x.upd).slice(0, 10))} 更新），以游戏内为准。`}</p>`;
}
function openWpn(w, r) { openDlg({ t: 'wv', wn: w, wr: r || 1 }); if (!WINFO) loadW().then(() => { if ($('dlg').open && dm.t === 'wv') wpnDraw(); }); }
function wpnDraw() { $('dt').textContent = '武器资料'; $('dtab').innerHTML = ''; $('dn').textContent = ''; $('dg').innerHTML = `<div class="vw">${wpnBody(dm.wn, dm.wr)}</div>`; }
$('rec').onclick = openRec;
/* 页面内确认框：Claude 里的预览和一些内嵌环境会拦截浏览器自带的 confirm() */
const ask = msg => new Promise(res => { const d = $('ask'); $('askm').textContent = msg;
  const done = v => { d.onclose = null; $('asky').onclick = $('askn').onclick = null; if (d.open) d.close(); res(v); };
  $('asky').onclick = () => done(true); $('askn').onclick = () => done(false); d.onclose = () => done(false);
  d.onclick = e => { if (e.target === d) done(false); }; d.showModal(); $('asky').focus(); });
$('tw').onclick = () => openTw();
$('mx').onclick = async () => { if (await ask('当前矩阵配队功能仍在测试阶段，仅供参考。')) openMx(); };
$('mine').onclick = () => openDlg({ t: 'mine', ge: null });
$('dlg').addEventListener('change', e => { if (e.target.dataset.oci !== undefined) { ocrAdd(e.target.dataset.ocw || 'me', +e.target.dataset.oci, e.target.files); return; } const d = e.target.dataset;
  if (d.wr !== undefined && (dm.t === 'view' || dm.t === 'wv')) { dm.wr = +e.target.value; dlgDraw(); $('wrk')?.focus(); return; }
  if (d.vl !== undefined && dm.t === 'view') { dm.vl = +e.target.value; viewDraw(); $('vlv')?.focus(); return; }
  if (d.tx === 'me' && dm.gd) { dm.gd.tot = cleanTot(dm.gd.tot); dm.gd.tot[d.tk] = Math.min(99999, Math.max(0, +e.target.value || 0)); return; }
  if (d.mek && dm.gd) { dm.gd[d.mek] = e.target.value; return; }
  if (d.ownn) { const k = d.ownn, n = +e.target.value, l = (mineSet.wx[k] || []).slice(0, n - 1); while (l.length < n - 1) l.push(mineSet.w[k] || 1); if (l.length) mineSet.wx[k] = l; else delete mineSet.wx[k]; saveMine(); $('dn').innerHTML = mineNote();
    const cell = e.target.closest('.own'); cell.outerHTML = mineCell('w', k); $('dg').querySelector(`[data-ownn="${CSS.escape(k)}"]`)?.focus(); return; }
  if (d.ownx) { const l = mineSet.wx[d.ownx]; if (l) { l[+d.xi] = +e.target.value; saveMine(); } return; }
  if (!d.ownq) return; mineSet[d.ownq][d.k] = +e.target.value; saveMine(); });
$('dx').onclick = () => $('dlg').close();
/* 放大看截图：单独开一个最上层的窗口，点任意处或按 Esc 关掉，回到原来的窗口 */
function ocrZoom(i, src, back, w = 'me') { const f = src ? { url: src } : ocrGet(w).F[i]; if (!f) return; let z = $('ocrzd');
  if (!z) { z = document.createElement('dialog'); z.id = 'ocrzd'; z.className = 'ocrzoom'; z.innerHTML = '<img alt=""><button class="ocrzx" aria-label="关闭">×</button>'; document.body.appendChild(z); z.onclick = () => z.close(); z.addEventListener('close', () => document.querySelector(z.dataset.back)?.focus()); }
  z.dataset.back = back || `[data-ocz="${i}"][data-ocw="${w}"]`; z.setAttribute('aria-label', src ? '示例图' : `第 ${i + 1} 张截图`); z.querySelector('img').src = f.url; z.showModal(); z.querySelector('button').focus(); }
$('dlg').onclick = async e => { if (e.target === $('dlg')) return $('dlg').close(); const tj = e.target.closest('.twj'); if (tj) { tj.classList.toggle('op'); return; } const go = e.target.closest('[data-tkto]'); if (go) { e.preventDefault(); const t = $('tk-' + go.dataset.tkto); if (t) { t.open = true; t.scrollIntoView({ block: 'start', behavior: fx(1) ? 'smooth' : 'auto' }); t.querySelector('summary').focus({ preventScroll: true }); } return; } const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'mcopy') { const t = $('mexp'); t.select(); let ok = false; try { await navigator.clipboard.writeText(t.value); ok = true; } catch { try { ok = document.execCommand('copy'); } catch {} } $('mcopied').textContent = ok ? '已复制' : '请手动全选上面的代码复制'; return; }
  if (b.id === 'mimport') { let v; try { v = readCode($('mimp').value); } catch { $('mimpmsg').textContent = '代码不对，请确认是完整复制的阵容代码（WW1: 开头）'; return; }
    const n = Object.keys(v.c).length; if (!await ask(`导入 ${n} 名共鸣者、${Object.keys(v.w).length} 把武器，替换现在的阵容吗？`)) return; Object.assign(mineSet, v); typed = {}; saveMine(); dm.mm = 'c'; dlgDraw(); $('dn').textContent = `已导入 ${n} 名共鸣者。`; return; }
  if (b.id === 'mreset') { const kind = dm.mm === 'w' ? 'w' : 'c', n = Object.keys(mineSet[kind]).length, what = kind === 'c' ? '共鸣者' : '武器';
    if (!n) return; if (!await ask(`确定清空已记录的 ${n} ${kind === 'c' ? '名共鸣者（连同填写的配装）' : '把武器'}吗？清空后无法恢复。`)) return; mineSet[kind] = {}; if (kind === 'c') { mineSet.e = {}; typed = {}; } saveMine(); dlgDraw(); return; }
  if (b.id === 'mx2mine') { openDlg({ t: 'mine', ge: null }); return; }
  if (b.dataset.ocz !== undefined) { ocrZoom(+b.dataset.ocz, null, null, 'me'); return; }
  if (b.dataset.ocex) { ocrZoom(-1, b.dataset.ocex, `[data-ocex="${b.dataset.ocex}"]`); return; }
  if (b.dataset.ocgo === 'me') { meOcr(dm.ocrF.map(f => f.file)); return; }
  if (b.dataset.ocdel !== undefined) { ocrDel('me', +b.dataset.ocdel); return; }
  if (b.dataset.fix) { const k = b.dataset.fix; openDlg({ t: 'mine', mm: 'c', mfc: '', ge: null }); $('dg').querySelector(`[data-meg="${k}"]`)?.click(); return; }
  if (b.dataset.meg) { dm.ocr = null; (dm.ocrF || []).forEach(f => URL.revokeObjectURL(f.url)); dm.ocrF = []; dm.ge = b.dataset.meg; dm.gd = meGear(dm.ge) || meBase(dm.ge); dm.gd.tot = totOf(dm.ge, dm.gd); dm.gd.smode = 'tot'; /* 以前按主副词条填的，打开时换算成总加成 */ dm.back = $('dlg').scrollTop; dlgDraw(); $('dlg').scrollTop = 0; $('me-back')?.focus(); return; }
  if (b.id === 'me-back' || b.id === 'me-save' || b.id === 'me-clear') { const id = dm.ge;
    if (b.id === 'me-save') { const g = dm.gd, e = { s: {} }; MEK.forEach(k => { if (g[k] !== undefined) e[k] = g[k]; }); if (g.smode === 'tot') e.tot = cleanTot(g.tot); SK.forEach(k => { e.s[k] = Math.min(999, Math.max(0, +g.s[k] || 0)); }); mineSet.e[id] = e; delete typed[id]; if (dm.ocr?.w && WEAPONS[dm.ocr.w]) mineSet.w[dm.ocr.w] = Math.max(mineSet.w[dm.ocr.w] || 0, dm.ocr.rank || 1); saveMine(); }
    if (b.id === 'me-clear') { if (!await ask(`清除${CHARS[id].name}记录的配装吗？`)) return; delete mineSet.e[id]; delete typed[id]; saveMine(); }
    dm.ge = null; dm.mm = 'c'; dlgDraw(); $('dlg').scrollTop = dm.back || 0; $('dg').querySelector(`[data-meg="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); return; }
  if (b.id === 'twrb' && dm.t === 'tw') { twS.rules = !twS.rules; twDraw(); $('twrb')?.focus(); return; }
  if (dm.t === 'tw' && (b.dataset.tcq || b.dataset.tqd)) { twS.tq = !!b.dataset.tcq; twS.tp = null; twDraw(); $('dg').querySelector(twS.tq ? '[data-tqd]' : '[data-tcq]')?.focus(); return; }
  if (dm.t === 'tw' && b.dataset.tcn !== undefined) { twTc.n = +b.dataset.tcn; saveTc(); twS.tp = null; twDraw(); $('dg').querySelector('[data-tcn].on')?.focus(); return; }
  if (dm.t === 'tw' && b.dataset.tcp) { const [s, f] = b.dataset.tcp.split('|'); twS.tp = { s, f: +f }; twDraw(); $('dg').querySelector('[data-tck]')?.focus(); return; }
  if (dm.t === 'tw' && b.dataset.tck) { const { s, f } = twS.tp, a = twTc[s][f], k = b.dataset.tck, i = a.indexOf(k); if (i >= 0) a.splice(i, 1); else if (a.length < 3) a.push(k); else return; saveTc(); twDraw(); $('dg').querySelector(`[data-tck="${CSS.escape(k)}"]`)?.focus(); return; }
  if (dm.t === 'tw' && b.dataset.tcd) { const s = twS.tp.s, f = twS.tp.f; twS.tp = null; twDraw(); $('dg').querySelector(`[data-tcp="${s}|${f}"]`)?.focus(); return; }
  if (b.dataset.twv && dm.t === 'tw') { twS.tp = null; twS.tq = false; twS.view = b.dataset.twv; twDraw(); $('dg').querySelector('.twp.on h3')?.focus?.(); return; }
  if (b.dataset.twf && dm.t === 'tw') { twS.floor = +b.dataset.twf; twDraw(); $('dg').querySelector('[data-twf].on')?.focus(); return; }
  if (b.dataset.tw && dm.t === 'tw') { const [src, f, i] = b.dataset.tw.split('|'); return twUse(src, +f, +i); }
  if (b.dataset.mx !== undefined && dm.t === 'mx') return mxUse(+b.dataset.mx);
  if (b.dataset.mr !== undefined && dm.t === 'mine') return mrUse(+b.dataset.mr);
  if (b.dataset.mrc && dm.t === 'mine') return mrUse(+b.dataset.mrc);
  if (b.dataset.vt && dm.t === 'view') { dm.vt = b.dataset.vt; dm.wr = 0; viewDraw(); $('dtab').querySelector('[data-vt].on')?.focus(); $('dlg').scrollTop = 0; return; }
  if (dm.t === 'mx' && b.id === 'mxfpb') { mx.fp = true; mx.fp0 = mxFod.slice(); mx.q = false; mxDraw(); $('dg').scrollTop = 0; $('dg').querySelector('[data-mxf]')?.focus({ preventScroll: true }); return; }
  if (dm.t === 'mx' && b.dataset.mxf) { const k = b.dataset.mxf, i = mxFod.indexOf(k); if (i >= 0) mxFod.splice(i, 1); else if (mxFod.length < MATRIX.special.cost * MATRIX.special.uses) mxFod.push(k); try { localStorage.setItem(MXF_KEY, JSON.stringify(mxFod)); } catch {} const y = $('dg').scrollTop; mxDraw(); $('dg').scrollTop = y; $('dg').querySelector(`[data-mxf="${k}"]`)?.focus({ preventScroll: true }); return; }
  if (dm.t === 'mx' && b.id === 'mxfpc') { mxFod.length = 0; try { localStorage.setItem(MXF_KEY, '[]'); } catch {} mxDraw(); return; }
  if (dm.t === 'mx' && b.id === 'mxfpx') { if (mx.fp0) { mxFod.splice(0, mxFod.length, ...mx.fp0); try { localStorage.setItem(MXF_KEY, JSON.stringify(mxFod)); } catch {} } openMx(); return; } /* 返回＝不改选择，回到分队结果 */
  if (dm.t === 'mx' && b.id === 'mxfpd') { mx.fp = false; mx.res = null; mx.key = ''; openMx(); return; }
  if (dm.t === 'mx' && (b.id === 'mxq' || b.id === 'mxqb')) { mx.q = b.id === 'mxq' ? !mx.q : false; mxDraw(); (mx.q ? $('dg').querySelector('.mxoff h3') : $('mxq'))?.focus({ preventScroll: true }); $('dg').scrollTop = 0; return; }
  if (dm.t === 'mx' && b.id === 'mxh') { mx.help = !mx.help; mxDraw(); $('mxh')?.focus(); return; }
  if (b.dataset.mxt && dm.t === 'mx') { mx.tab = b.dataset.mxt; mx.q = false; mx.fp = false; $('dlg').scrollTop = 0; if (mx.tab === 'task') mxDraw(); else openMx(); $('dtab').querySelector('[data-mxt].on')?.focus({ preventScroll: true }); return; }
  if (b.dataset.mxv && dm.t === 'mx') { const v = b.dataset.mxv; if (v === 'fod' && !mxFod.length) { $('mxfpb').click(); return; } mx.view = v; const y = $('dlg').scrollTop; mxDraw(); $('dlg').scrollTop = y; $('dtot').querySelector(`[data-mxv="${v}"]`)?.focus({ preventScroll: true }); return; } /* 两份分队都算好了，点一下直接换 */
  if (b.dataset.mxb !== undefined && dm.t === 'mx') { const [key, k] = b.dataset.mxb.split('|');
    if (k === 'sp') { if (mxFod.length < MATRIX.special.cost) { $('mxfpb').click(); return; } mx.view = ''; /* 指定的队伍超过能用的次数时，取消最早指定的那队 */
      const inn = mx.res.teams.map(x => mxKeyT(x.ids)), P = Object.keys(mxPref).filter(q => mxPref[q] === 'sp' && q !== key && inn.includes(q)); while (P.length >= mx.res.uses) delete mxPref[P.shift()]; }
    if (k) { delete mxPref[key]; mxPref[key] = k; } else delete mxPref[key]; try { localStorage.setItem(MXP_KEY, JSON.stringify(mxPref)); } catch {} mxMemo.forEach(q => { q.orders = {}; }); const y = $('dg').scrollTop; mxDraw(); $('dg').scrollTop = y; $('dg').querySelector(`[data-mxb="${key}|${k || MXK.find(q => q === mxPref[key]) || ''}"]`)?.focus(); return; }
  if (b.dataset.msig && dm.t === 'mx') { mx.sig = !mx.sig; openMx().then(() => $('dtab').querySelector('[data-msig]')?.focus()); return; }
  if (b.dataset.mlv && dm.t === 'mx') { mx.lv = +b.dataset.mlv; openMx().then(() => $('dtab').querySelector('[data-mlv].on')?.focus()); return; }
  if (b.dataset.eff && dm.t === 'mx') { mx.eff = +b.dataset.eff; mxDraw(); $('dtab').querySelector('[data-eff].on')?.focus(); return; }
  if (b.dataset.mv) { dm.mm = b.dataset.mv; dlgDraw(); $('dtab').querySelector('.on')?.focus(); return; }
  if (b.dataset.mf !== undefined && dm.t === 'mine') { dm[dm.mm === 'w' ? 'mfw' : dm.mm === 'r' ? 'mfr' : 'mfc'] = b.dataset.mf; dlgDraw(); $('dlg').scrollTop = 0; $('dtab').querySelector('[data-mf].on')?.focus(); return; }
  if (b.dataset.own) { const kind = b.dataset.own, k = b.dataset.k, box = mineSet[kind]; if (box[k] !== undefined) { delete box[k]; if (kind === 'w') delete mineSet.wx[k]; } else box[k] = kind === 'c' ? 0 : 1; saveMine();
    const cell = b.closest('.own'); cell.outerHTML = mineCell(kind, k); $('dg').querySelector(`[data-cell="${kind}:${CSS.escape(k)}"] button`)?.focus(); $('dn').innerHTML = mineNote(); return; }
  if (b.dataset.f !== undefined) { dm.rel = b.dataset.f; dlgDraw(); $('dtab').querySelector('[data-f].on')?.focus(); }
  else if (b.dataset.v !== undefined) { dm[dm.t === 'pick' ? 'el' : 'mode'] = b.dataset.v; dlgDraw(); if (dm.t === 'rec') recProg(); $('dtab').querySelector('.on')?.focus(); }
  else if (b.dataset.q) { const i = dm.i; $('dlg').close(); edit(() => { cfg.gear[i].seq = +b.dataset.q; remember(i, 'w'); reseq(i); const s = $(`g${i}-seq`); if (s) s.value = b.dataset.q; }); $('sq' + i)?.focus(); retune(i); }
  else if (b.dataset.c) { if (dm.t === 'rec') return choose(b.dataset.c); const ids = cfg.team.slice(), k = b.dataset.c, at = ids.findIndex(x => who(x) === who(k)); $('dlg').close(); if (ids[dm.i] === k) return; if (at >= 0 && at !== dm.i) ids[at] = ids[dm.i]; ids[dm.i] = k;
    if (rv) rv.hold = 0; edit(() => { const was = cfg; cfg = myCfg(ids, undefined, 'own'); backOwn(); ids.forEach((id, i) => { const k = was.team.indexOf(id); if (k >= 0 && !book[id] && !hold[id]) { cfg.gear[i] = clone(was.gear[k]); reseq(i); } }); sel = best(); ei = gi = dm.i; }, 1); $('cards').querySelectorAll('.go')[dm.i].focus(); } };
$('recs').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'rown') { ownMode = !ownMode; try { localStorage.setItem(OWN_KEY, ownMode ? '1' : '0'); } catch {} drawRecs(); $('rown')?.focus(); return; } if (b.id === 'rx') { rv = null; drawRecs(); } else { const m = b.dataset.r === 'm', k = +b.dataset.r; { const x = m ? rv.ms : rv.list[k]; edit(() => { if (!(ownMode && ownAny())) x.ids.forEach(id => { delete book[id]; delete hold[id]; }); cfg = barCfg(x); backOwn(); if (HYP.includes(rv.mode) && !(ownMode && ownAny()) && !book[x.ids[0]]) { remember(0); book[x.ids[0]].syn = 1; } sel = best(); ei = gi = 0; }, 1); } (m ? $('recs').querySelector('[data-r="m"]') : $('recs').querySelectorAll('[data-r]:not([data-r="m"])')[k])?.focus(); } };
let artFor = null;
$('cards').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.wv !== undefined) openWpn(cfg.gear[+d.wv].weapon, cfg.gear[+d.wv].rank || 1); else if (d.view !== undefined) openView(cfg.team[+d.view]); else if (d.seq) openDlg({ t: 'seq', i: +d.seq }); else if (d.pick) openDlg({ t: 'pick', i: +d.pick, el: '' }); else if (d.gear) { ei = +d.gear; openFold('gear'); drawTeam(); drawPan(); $('gear').scrollIntoView({ behavior: 'smooth' }); $('etab').querySelector('.on').focus({ preventScroll: true }); }
  };
$('cards').addEventListener('change', e => { const d = e.target.dataset, i = +(d.w ?? d.r); if (!(i >= 0)) return; edit(() => { if (d.w !== undefined) cfg.gear[i].weapon = e.target.value; else cfg.gear[i].rank = +e.target.value; remember(i, 'w'); const s = $(`g${i}-${d.w !== undefined ? 'weapon' : 'rank'}`); if (s) s.value = e.target.value; }); retune(i); });
$('note').addEventListener('click', e => { if (e.target.id === 'unswap') { $('undo').click(); rv = null; drawRecs(); $('note').textContent = '已换回原来的队友。'; } });
$('etab').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'gdef') { const id = cfg.team[ei]; edit(() => {
    const og = ownGear(ei); if (hold[id]) { cfg.gear[ei] = clone(hold[id]); book[id] = hold[id]; delete hold[id]; } else if (og) { cfg.gear[ei] = clone(og); book[id] = clone(og); }
    else { const e = !book[id] && userEcho(id), h = clone(cfg.gear[ei]); hold[id] = e ? putEcho(h, e) : h; delete book[id]; cfg.gear[ei] = Engine.team(cfg.team).gear[ei]; } reseq(ei); }, 1); $('gdef')?.focus(); } else { ei = +b.dataset.e; drawTeam(); drawPan(); $('etab').querySelector('.on').focus(); } };
$('team').addEventListener('change', e => { if (e.target.dataset.oci !== undefined) { ocrAdd('gm', +e.target.dataset.oci, e.target.files); return; } const d = e.target.dataset;
  if (d.tx === 'main') { const i = ei; edit(() => { const g = cfg.gear[i]; g.tot = totOf(cfg.team[i], g); g.smode = 'tot'; g.eauto = false; delete g.epin; g.tot[d.tk] = Math.min(99999, Math.max(0, +e.target.value || 0)); remember(i); noteEcho(i, 1); }); return; }
  if (d.k) { edit(() => { const g = cfg.gear[d.i]; g[d.k] = d.k === 'rank' || d.k === 'seq' ? +e.target.value : e.target.value; if (d.k === 'lay') { if (g.lay === '44111' && !g.c4b) g.c4b = g.c4 === 'cr' ? 'cd' : 'cr'; if (g.smode !== 'tot') { delete g.eauto; g.epin = g.lay; const p = plans[d.i]?.id === cfg.team[d.i] && plans[d.i].list.find(x => x.lay === g.lay); if (p) Object.assign(g, strip(p)); } /* 默认声骸：换成这个布局里最好的主词条 */ } { const w = ['weapon', 'rank', 'seq'].includes(d.k); remember(+d.i, w ? 'w' : ''); if (!w) noteEcho(+d.i); } if (d.k === 'seq') reseq(+d.i); }); if (['weapon', 'rank', 'seq'].includes(d.k)) retune(+d.i); } });
$('team').addEventListener('click', e => { const b = e.target.closest('[data-pl]'); if (!b) return; const p = plans[ei]?.list.find(x => x.lay === b.dataset.pl); if (!p) return;
  edit(() => { const g = cfg.gear[ei]; Object.assign(g, strip(p)); delete g.eauto; g.epin = p.lay; remember(ei); }, 1); $('plans').querySelector(`[data-pl="${p.lay}"]`)?.focus(); });
$('team').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !$('team').contains(b)) return;
  if (b.dataset.ocgo === 'gm') { gmOcr(); return; } if (b.dataset.ocw === 'gm' && b.dataset.ocdel !== undefined) { ocrDel('gm', +b.dataset.ocdel); return; }
  if (b.dataset.ocw === 'gm' && b.dataset.ocz !== undefined) { ocrZoom(+b.dataset.ocz, null, null, 'gm'); return; } if (b.dataset.ocex) ocrZoom(-1, b.dataset.ocex, `#team [data-ocex="${b.dataset.ocex}"]`); });
$('foe').addEventListener('change', e => { const v = +e.target.value || 0, id = e.target.id; edit(() => { if (id === 'elv') cfg.enemy.lv = Math.min(120, Math.max(1, v)); else if (id === 'inc') cfg.inc = e.target.value; else if (id === 'minlen') { if (v > 0) cfg.minLen = Math.min(120, v); else delete cfg.minLen; } else cfg.enemy.res[Object.keys(cfg.enemy.res)[+id.slice(3)]] = Math.min(100, Math.max(-100, v)); }); });
const best = () => { const h = Engine.run(cfg).hits.filter(h => h.step >= 0).sort((a, b) => b.v - a.v)[0]; return h ? h.step : 0; };
const pick = i => { sel = i; drawSteps(); drawZone(); };
$('axm').onclick = e => { const b = e.target.closest('[data-ax]'); if (!b) return; axMode = b.dataset.ax; try { localStorage.setItem('wuwa-ax', axMode); } catch {} drawSteps(); $('axm').querySelector('.on')?.focus(); };
$('steps').onclick = e => { const b = e.target.closest('[data-step]'); if (b) { pick(+b.dataset.step); $('steps').querySelector('.sel')?.focus(); } };
$('pal').onclick = e => { const b = e.target.closest('[data-add]'); if (b) edit(() => { const s = +b.dataset.add, a = b.dataset.a; cfg.steps.splice(cfg.steps.length ? ++sel : 0, 0, { s, a, t: CHARS[cfg.team[s]].acts[a].t }); }); };
const move = k => edit(() => { const [x] = cfg.steps.splice(sel, 1); sel += k; cfg.steps.splice(sel, 0, x); });
$('left').onclick = () => move(-1); $('right').onclick = () => move(1);
$('dup').onclick = () => edit(() => { cfg.steps.splice(sel + 1, 0, { ...cfg.steps[sel] }); sel++; });
$('del').onclick = () => edit(() => { cfg.steps.splice(sel, 1); });
$('tsec').onchange = e => edit(() => { cfg.steps[sel].t = Math.min(20, Math.max(0, +e.target.value || 0)); });
$('undo').onclick = () => { redo.push(snap()); ({ cfg, book, hold, typed } = undo.pop()); sel = Math.min(sel, cfg.steps.length - 1); if (sel < 0) sel = 0; all(); };
$('redo').onclick = () => { undo.push(snap()); ({ cfg, book, hold, typed } = redo.pop()); sel = Math.max(0, Math.min(sel, cfg.steps.length - 1)); all(); };
$('reset').onclick = () => edit(() => { cfg.steps = Engine.team(cfg.team, cfg.ord, cfg.gear.map(g => g.seq)).steps; });
$('ord').onchange = e => edit(() => { cfg.ord = ORDS[+e.target.value].slice(); cfg.steps = Engine.team(cfg.team, cfg.ord, cfg.gear.map(g => g.seq)).steps; sel = best(); }, 1);
$('base').onclick = () => { base = { dps: R.dps, ids: cfg.team.slice() }; calc(); };
$('gtab').onclick = e => { if (e.target.dataset.g) { gi = +e.target.dataset.g; drawGains(); } };
$('copy').onclick = async () => { const s = JSON.stringify(cfg); $('code').value = s; try { await navigator.clipboard.writeText(s); $('msg').textContent = '已复制'; } catch { $('code').select(); $('msg').textContent = '请手动复制上面的代码'; } };
$('load').onclick = () => { let x = null; try { x = check(fixN($('code').value)); } catch {} if (x) { edit(() => { cfg = x; sel = best(); cfg.team.forEach((_, i) => remember(i)); }, 1); $('msg').textContent = '已载入'; } else $('msg').textContent = '这段代码无法识别，请检查是否复制完整'; };

function start(s) {
  let x = s && s.cfg ? s : null; if (!x) try { x = fixN(localStorage.getItem(KEY)); } catch {}
  let old = null; if (x?.cfg && x.cfg.v === 2) $('news').hidden = false; if (x?.cfg && x.cfg.v !== 2 && x.cfg.v !== 3) { old = x; x = null; } if (!x && !old) try { old = fixN(localStorage.getItem(OLD)); } catch {}
  if (!x && old?.cfg) { const o = check(old.cfg); if (o) { o.steps = Engine.team(o.team).steps; x = { cfg: o, base: null }; $('news').hidden = false; } } /* 旧版保留练度，循环轴换成新默认轴 */
  const read = (src, to) => { if (src && typeof src === 'object') for (const k in src) if (Object.hasOwn(CHARS, k)) { const o = check({ v: 3, team: [k, ...Object.keys(CHARS).filter(q => who(q) !== who(k)).slice(0, 2)], gear: [src[k]] }); if (o) { to[k] = o.gear[0]; if (src[k]?.syn) to[k].syn = 1; } } };
  read(x?.book, book); read(x?.hold, hold); read(x?.typed, typed); for (const k in typed) typed[k] = echoPart(typed[k]);
  if (!x?.typed) for (const k in book) if (book[k].smode === 'tot' && !mineSet.e[k]) typed[k] = echoPart(book[k]); /* 旧存档里填过的声骸 */
  cfg = check(x?.cfg) || myCfg(DEFAULT_TEAM);
  if (x && !x.book) Engine.team(cfg.team).gear.forEach((g, i) => { if (JSON.stringify(g) !== JSON.stringify(cfg.gear[i])) remember(i); }); /* 旧存档里改过的配装 */
  prune(); cfg.team.forEach((id, i) => { if (!hold[id]) return; const q = cfg.gear[i].seq; cfg.gear[i] = clone(hold[id]); book[id] = hold[id]; delete hold[id]; if (cfg.gear[i].seq !== q) reseq(i); }); /* 刷新后用回玩家自己的配装 */ base = Number.isFinite(x?.base) ? { dps: x.base, ids: null } : x?.base?.dps > 0 && (!x.base.ids || x.base.ids.every(k => Object.hasOwn(CHARS, k))) ? x.base : null;
  foldInit(); sel = best(); all(); fxStart();
}
/* 开场：标题、DPS 面板、推荐栏、角色卡依次出现，DPS 从 0 滚到结果 */
function intro() {
  const h = document.documentElement; h.classList.remove('intro'); void h.offsetWidth;
  if (!fx(1)) { h.classList.add('ready'); return; }
  h.classList.add('intro', 'ready'); introRun = true; const nums = () => [$('dps'), ...cfg.team.map((_, i) => $('cd' + i))], to = () => [R.dps, ...cfg.team.map((_, i) => R.len ? R.by[i] / R.len : 0)];
  const t0 = performance.now() + 250, d = 1100; nums().forEach(el => { el.textContent = '0'; });
  (function step(t) { const k = Math.max(0, Math.min(1, (t - t0) / d)), e = 1 - Math.pow(1 - k, 4), v = to(), n = nums(); n.forEach((el, i) => { el.textContent = int(v[i] * e); }); if (k < 1) return requestAnimationFrame(step); introRun = false; n.forEach((el, i) => { el._v = v[i]; el.textContent = int(v[i]); }); })(performance.now());
  clearTimeout(intro.t); intro.t = setTimeout(() => h.classList.remove('intro'), 1800);
}
/* 往下滚动时区块渐显 */
let revealIO = null;
function reveal() {
  const secs = [...document.querySelectorAll('body > section.band')]; revealIO?.disconnect();
  if (!fx(7) || !('IntersectionObserver' in window)) { secs.forEach(x => x.classList.remove('rv', 'in')); return; }
  revealIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  secs.forEach(x => { if (x.getBoundingClientRect().top > innerHeight) { x.classList.add('rv'); x.classList.remove('in'); revealIO.observe(x); } });
}
/* ---- 角色配装往下的区块默认折叠，点标题条展开；展开状态记在浏览器里 ---- */
const FOLD_TIP = { '循环·轮椅轴': '分“无变奏起手”和“有变奏循环”两种看法；点选动作后可以调整', 伤害构成: '各动作的伤害占比，以及每多一条副词条能涨多少', 增益覆盖: '每个增益加了什么、加多少、持续多久，以及一轮里覆盖了多长时间', 计算规则与限制: '计算方法、已知偏差，以及敌人等级和抗性设置' };
const FOLD_KEY = 'wuwa-fold', foldOpen = (() => { try { return JSON.parse(localStorage.getItem(FOLD_KEY)) || {}; } catch { return {}; } })();
function setFold(sec, open) { sec.classList.toggle('open', open); const b = sec.querySelector(':scope > .fold-h'); b.setAttribute('aria-expanded', String(open)); b.querySelector('i').textContent = open ? '收起' : '展开'; foldOpen[sec.dataset.fold] = open ? 1 : 0; try { localStorage.setItem(FOLD_KEY, JSON.stringify(foldOpen)); } catch {} }
function foldInit() {
  document.querySelectorAll('body > section.band').forEach((sec, n) => {
    if (sec.id === 'gear') return; /* 角色配装一直展开 */
    const hs = [...sec.querySelectorAll(':scope > h2, :scope > .two > div > h2')].map(h => h.textContent.trim()), key = sec.id || 's' + n; if (!hs.length) return;
    const tip = FOLD_TIP[hs[0]] || '';
    sec.dataset.fold = key; sec.classList.add('fold'); const b = document.createElement('button'); b.className = 'fold-h'; b.type = 'button';
    b.innerHTML = `<span class="ft"><b>${esc(hs.join(' · '))}</b>${tip ? `<small>${esc(tip)}</small>` : ''}</span><i>展开</i>`; b.onclick = () => setFold(sec, !sec.classList.contains('open')); sec.prepend(b); setFold(sec, !!foldOpen[key]);
  });
}
const openFold = id => { const sec = $(id); if (sec?.classList.contains('fold') && !sec.classList.contains('open')) setFold(sec, true); };
function fxStart() { fxClass(); intro(); reveal(); }
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ cfg, base, book, hold, typed }));
hot?.ready ? hot.ready(start) : start(hot?.data);
}
/* 合鸣套装下拉框的开合、选择和键盘操作；在捕获阶段处理，不和窗口里其他按钮的点击混在一起 */
{ const close = (box, back) => { box.querySelector('.ssl').hidden = true; const b = box.querySelector('.ssb'); b.setAttribute('aria-expanded', 'false'); if (back) b.focus(); };
  const all = ex => document.querySelectorAll('.ss').forEach(x => { if (x !== ex && !x.querySelector('.ssl').hidden) close(x); });
  const openS = box => { all(box); const l = box.querySelector('.ssl'), b = box.querySelector('.ssb'); l.hidden = false; b.setAttribute('aria-expanded', 'true'); const r = b.getBoundingClientRect(), D = box.closest('dialog')?.getBoundingClientRect(), lo = Math.min(innerHeight, D ? D.bottom : innerHeight), hi = Math.max(0, D ? D.top : 0), up = lo - r.bottom < 280 && r.top - hi > lo - r.bottom; l.style.maxHeight = Math.max(160, Math.min(320, (up ? r.top - hi : lo - r.bottom) - 16)) + 'px'; l.classList.toggle('up', up); l.style.left = '0'; const x = l.getBoundingClientRect().right - (document.documentElement.clientWidth - 8); if (x > 0) l.style.left = -x + 'px'; const c = l.querySelector('[aria-selected="true"]') || l.querySelector('[data-ssv]'); l.scrollTop = c.offsetTop - l.clientHeight / 2 + 20; c.focus({ preventScroll: true }); };
  const choose = (box, o) => { const q = box.querySelector('select'), b = box.querySelector('.ssb'), v = o.dataset.ssv; box.querySelectorAll('[data-ssv]').forEach(x => x.setAttribute('aria-selected', String(x === o))); b.replaceChildren(...[...o.children].slice(0, 2).map(x => x.cloneNode(true))); close(box, 1); if (q.value !== v) { q.value = v; q.dispatchEvent(new Event('change', { bubbles: true })); } };
  document.addEventListener('click', e => { const box = e.target.closest?.('.ss'); if (!box) return all(); const b = e.target.closest('button'); e.stopPropagation(); if (!b) return; if (b.classList.contains('ssb')) box.querySelector('.ssl').hidden ? openS(box) : close(box); else choose(box, b); }, true);
  document.addEventListener('keydown', e => { const box = e.target.closest?.('.ss'); if (!box) return; const l = box.querySelector('.ssl'), O = [...l.querySelectorAll('[data-ssv]')], i = O.indexOf(document.activeElement);
    if (l.hidden) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openS(box); } return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(box, 1); } else if (e.key === 'Tab') close(box);
    else { const n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: O.length - 1 }[e.key]; if (n !== undefined) { e.preventDefault(); O[Math.max(0, Math.min(O.length - 1, n))].focus(); } } }, true); }
