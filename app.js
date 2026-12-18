/* 页面逻辑：读配置 → Engine.run → 画结果 */
{
const $ = id => document.getElementById(id), KEY = 'wuwa-team-v2', OLD = 'wuwa-team-v1', clone = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const pct = (x, d = 1) => (x * 100).toFixed(d) + '%', int = x => Math.round(x).toLocaleString('en-US');
const TY = { basic: '普攻', heavy: '重击', skill: '共鸣技能', lib: '共鸣解放' };
const SPOT = ['主力输出', '副C／辅助', '生存／辅助'], fit = [k => ROLES.main.includes(k), k => ROLES.sub.includes(k) || ROLES.heal.includes(k), k => ROLES.heal.includes(k)], ORDS = [[2, 1, 0], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [0, 1, 2]];
let cfg, sel = 0, gi = 0, base = null, undo = [], redo = [], R, book = {}, ei = 0, rv = null;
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
    for (const k of ['cr', 'cd', 'atk', 'fatk', 'hp', 'er', 'ty']) g.s[k] = n(y.s?.[k], g.s[k] || 0, 0, 999); });
  if (Array.isArray(x.steps)) out.steps = x.steps.slice(0, 120).filter(s => s && [0, 1, 2].includes(s.s) && Object.hasOwn(CHARS[x.team[s.s]].acts, s.a)).map(s => ({ s: s.s, a: s.a, t: n(s.t, 1, 0, 20) }));
  out.enemy.lv = Math.round(n(x.enemy?.lv, 90, 1, 120)); for (const k in out.enemy.res) out.enemy.res[k] = n(x.enemy?.res?.[k], 10, -100, 100);
  out.inc = x.inc === 'full' ? 'full' : 'auto'; return out;
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ cfg, base, book })); } catch {} };
/* 只记住当前队伍里角色的改动：被换下的角色再上场时回到默认（0 链、1 阶） */
const prune = () => { for (const k in book) if (!cfg.team.includes(k)) delete book[k]; };
function edit(fn, full) { planRuns = 0; undo.push({ cfg: clone(cfg), book: clone(book) }); if (undo.length > 80) undo.shift(); redo = []; fn(); prune(); sel = Math.max(0, Math.min(sel, cfg.steps.length - 1)); full ? all() : calc(); }

const opts = (o, v, f = k => k) => Object.keys(o).map(k => `<option value="${k}"${k === v ? ' selected' : ''}>${f(k)}</option>`).join('');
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
  return `<svg viewBox="${W ? '0 62 300 186' : '0 0 300 360'}" preserveAspectRatio="${W ? 'xMidYMid meet' : 'xMidYMid slice'}"${W ? ' style="overflow:visible"' : ''} aria-hidden="true"><circle cx="205" cy="105" r="74" fill="${e}" opacity=".55"/>${w}<text x="150" y="205" text-anchor="middle" font-size="150" font-weight="700" font-family="Songti SC,STSong,Noto Serif SC,SimSun,serif" fill="currentColor">${c.mark1 || c.name[0]}</text></svg>`; };
wide.addEventListener?.('change', () => { if (R) { drawCards(); cardNums(); } });
const face = id => `<span class="av" style="--e:${EL[CHARS[id].el]}">${src(id) ? `<img src="${esc(src(id))}" alt="">` : (CHARS[id].mark1 || CHARS[id].name[0])}</span>`;
const role = id => [ROLES.main.includes(id) && '主力输出', ROLES.sub.includes(id) && '副C', ROLES.heal.includes(id) && '生存'].filter(Boolean).join('／') || '任意位置';

/* ---- 角色卡 ---- */
const fxGlow = () => { const e = EL[CHARS[cfg.team[0]].el]; document.querySelector('header').style.setProperty('--g1', e); };
/* ---- 动效：开场、数字滚动、换角色淡入、弹窗、光晕变色、悬停扫光、滚动渐显；系统开了“减少动态效果”时全部关闭 ---- */
const FX = { 1: '开场展开动画', 2: '数字滚动和占比条过渡', 3: '换角色时立绘淡入', 4: '弹窗动画', 5: '顶部光晕随 1 号位属性变色', 6: '立绘悬停扫光', 7: '往下滚动时区块渐显' };
const fxOn = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }; /* 七项动效全部启用 */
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
    <div><div class="num cd" id="cd${i}"></div><div style="font-size:14px;color:var(--soft)">DPS 贡献</div></div><div class="sh num"><span id="cs${i}"></span><i id="cb${i}"></i></div><div class="wp"><label for="cw${i}">武器<select id="cw${i}" data-w="${i}" title="按${c.name}的伤害从高到低排"></select></label><label for="cr${i}">阶数<select id="cr${i}" data-r="${i}">${[1, 2, 3, 4, 5].map(k => `<option value="${k}">${k} 阶</option>`).join('')}</select></label></div><div class="gr" id="cg${i}"></div>
    <div class="row"><button class="go" data-pick="${i}">换角色</button><button data-gear="${i}">配装</button></div></div></article>`; }).join('');
  cfg.team.forEach((id, i) => { if (fx(3) && lastIds.length && lastIds[i] !== id) $('cards').children[i]?.classList.add('swap'); }); lastIds = cfg.team.slice();
}
function pics() { drawCards(); cardNums(); drawRecs(); if ($('dlg').open) dlgDraw(); }
function cardNums() { const T = R.total || 1; cfg.team.forEach((id, i) => { const g = cfg.gear[i], sh = R.by[i] / T; tween($('cd' + i), R.len ? R.by[i] / R.len : 0); $('cs' + i).textContent = '占队伍 ' + pct(sh); $('cb' + i).style.setProperty('--w', pct(sh));
  $('sq' + i).textContent = g.seq + ' 链'; $('sq' + i).setAttribute('aria-label', `${CHARS[id].name}共鸣链，当前 ${g.seq} 链，点击更改`); $('cr' + i).value = g.rank; drawWs(i);
  $('cg' + i).innerHTML = `${g.set}，${g.echo}<br>声骸 ${g.lay || '43311'}，暴击 ${pct(R.panel[i].cr, 0)}，暴伤 ${pct(R.panel[i].cd, 0)}`; }); }

const reseq = i => { if (CHARS[cfg.team[i]].comboSeq) cfg.steps = Engine.team(cfg.team, cfg.ord, cfg.gear.map(g => g.seq)).steps; };
/* ---- 改了链数、武器或阶数：保留这名角色（不是主力输出时连主力输出一起保留），给其余位置找更匹配的队友 ---- */
let tuneT = 0;
function retune(i) {
  clearTimeout(tuneT); tuneT = setTimeout(async () => {
    const id = cfg.team[i], snap = JSON.stringify([cfg.team, cfg.gear]), S = ROLES.sub, H = ROLES.heal, todo = [], ok = ids => ids.includes(id) && new Set(ids.map(who)).size === 3;
    /* 只保留改了配置的这名角色，另外两个位置都重新挑：主力输出站 1 号位、全队伤害最高，按队伍总 DPS 选 */
    for (const m of ROLES.main) for (const x of S) for (const y of H) { const ids = [m, x, y]; if (!ok(ids)) continue; todo.push([ids, ORDS[0]]); if (S.includes(y)) todo.push([ids, ORDS[1]]); }
    const cur = Engine.run(build(cfg.team, cfg.ord), { lite: 1 }).dps;
    $('note').textContent = `正在按${CHARS[id].name}的新配置找更匹配的队友…`;
    const l = await crunch(todo, null, r => r.by[0] >= Math.max(...r.by), 'tune'); if (!l || JSON.stringify([cfg.team, cfg.gear]) !== snap) return;
    const list = uniq(l, x => x.ids.slice().sort().join()), top = list[0];
    if (!top || top.dps <= cur * 1.003) { $('note').textContent = `${CHARS[id].name}现在的队友已经是最匹配的。`; return; }
    const out = cfg.team.filter(k => !top.ids.includes(k)), inn = top.ids.filter(k => !cfg.team.includes(k));
    if (rv) rv.hold = 1; /* 推荐配队栏保持原样 */
    edit(() => { cfg = build(top.ids, top.ord); sel = best(); ei = gi = cfg.team.indexOf(id); }, 1);
    $('note').innerHTML = `${CHARS[id].name}换了配置，${out.length ? `已把${out.map(k => CHARS[k].name).join('、')}换成更匹配的${inn.map(k => CHARS[k].name).join('、')}` : '已调整站位'}，队伍 DPS ${int(cur)} → ${int(top.dps)}。<button id="unswap">换回去</button>`;
  }, 350);
}

/* ---- 武器下拉框：逐把换上模拟，按这名角色自己的伤害从高到低排 ---- */
const wsort = [null, null, null]; let wjob = 0;
const wlabel = (id, w) => `${w}${SIG[id] === w ? '（专武）' : WEAPONS[w].star ? `（${WEAPONS[w].star} 星）` : ''}`;
function drawWs(i) {
  const id = cfg.team[i], g = cfg.gear[i], q = wsort[i]?.id === id ? wsort[i].l : Object.keys(WEAPONS).filter(w => WEAPONS[w].type === CHARS[id].weapon).sort((p, r) => (SIG[id] === r) - (SIG[id] === p)).map(w => [w, 0]);
  const html = q.map(([w, v]) => `<option value="${w}"${w === g.weapon ? ' selected' : ''}>${wlabel(id, w)}${v ? ' ' + int(v) : ''}</option>`).join('');
  for (const el of [$('cw' + i), ei === i ? $(`g${i}-weapon`) : null]) if (el && document.activeElement !== el && el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; } else if (el) el.value = g.weapon;
}
function sortWs() { /* 停手 0.2 秒后在后台算，不挡操作 */
  const job = ++wjob, todo = cfg.team.flatMap((id, i) => Object.keys(WEAPONS).filter(w => WEAPONS[w].type === CHARS[id].weapon).map(w => [i, w])), out = [[], [], []], snap = clone(cfg); let n = 0;
  setTimeout(function step() { if (job !== wjob) return; const t0 = performance.now();
    while (n < todo.length && performance.now() - t0 < 12) { const [i, w] = todo[n++], c = { ...snap, gear: snap.gear.map((g, k) => k === i ? { ...g, weapon: w } : g) }, r = Engine.run(c, { lite: 1 }); out[i].push([w, r.len ? r.by[i] / r.len : 0]); }
    if (n < todo.length) return setTimeout(step); out.forEach((l, i) => { wsort[i] = { id: snap.team[i], l: l.sort((p, q) => q[1] - p[1]) }; drawWs(i); }); }, 200);
}

/* ---- 配装：记住每名角色改过的配装 ---- */
const remember = i => { book[cfg.team[i]] = clone(cfg.gear[i]); };
const build = (ids, ord) => { const c = Engine.team(ids, ord, ids.map(id => book[id]?.seq)); ids.forEach((id, i) => { if (book[id]) c.gear[i] = clone(book[id]); }); if (cfg) { c.enemy = clone(cfg.enemy); c.inc = cfg.inc; } return c; };
function drawTeam() {
  $('etab').innerHTML = cfg.team.map((id, i) => `<button data-e="${i}" class="${i === ei ? 'on' : ''}" aria-pressed="${i === ei}">${CHARS[id].name}</button>`).join('') + '<button id="gdef">恢复默认配装</button>';
  const i = ei, id = cfg.team[i], c = CHARS[id], g = cfg.gear[i], L = (k, n, h) => `<label for="g${i}-${k}">${n}${h}</label>`;
  const S = (k, n, o, f) => L(k, n, `<select id="g${i}-${k}" data-i="${i}" data-k="${k}">${opts(o, String(g[k]), f)}</select>`);
  const N = (k, n) => L('s' + k, n, `<input id="g${i}-s${k}" data-i="${i}" data-s="${k}" type="number" min="0" step="0.1" inputmode="decimal" value="${+g.s[k] || 0}">`);
  const ws = Object.fromEntries(Object.entries(WEAPONS).filter(([, w]) => w.type === c.weapon)), f4 = g.lay === '44111';
  $('team').innerHTML = `<div class="plans" id="plans" aria-live="polite"></div><div class="ch c${i}"><div><h3>武器与套装</h3><div class="g2">${S('weapon', '武器', ws)}${S('rank', '谐振阶数', { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, k => k + ' 阶')}${S('seq', '共鸣链', { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 }, k => k + ' 链')}${S('set', '合鸣套装', SETS, k => k + (SETS[k].one ? '（1 件＋4 件同属性）' : SETS[k].pair ? '（3 件＋2 件同属性）' : ''))}${S('echo', '首位声骸', ECHOES)}</div></div>
    <div><h3>声骸主词条</h3><div class="g2">${S('lay', '声骸布局', { 43311: 1, 44111: 1 }, k => k === '43311' ? '43311（4-3-3-1-1）' : '44111（4-4-1-1-1）')}${S('c4', '4 费', MAIN.c4, k => MAIN.c4[k][0])}${f4 ? S('c4b', '第二个 4 费', MAIN.c4, k => MAIN.c4[k][0]) : S('c3a', '3 费', MAIN.c3, k => MAIN.c3[k][0]) + S('c3b', '3 费', MAIN.c3, k => MAIN.c3[k][0])}${S('c1', f4 ? '三个 1 费' : '两个 1 费', MAIN.c1, k => f4 ? MAIN.c1[k][0].replace(/×2$/, '×3') : MAIN.c1[k][0])}</div><div class="pan num" id="pan"></div></div>
    <div><h3>副词条合计</h3><div class="g2">${N('cr', '暴击 %')}${N('cd', '暴伤 %')}${N('atk', '攻击 %')}${N('fatk', '固定攻击')}${N('hp', '生命 %')}${N('er', '共鸣效率 %')}${N('ty', '类型伤害 %')}${S('sty', '伤害类型', TY, k => TY[k])}</div><div class="ideal" id="ideal"></div></div></div>`;
  drawPlans(); drawIdeal();
}
const drawPan = () => { const p = R.panel[ei], c = CHARS[cfg.team[ei]], r = (n, v) => `<span>${n}<b>${v}</b></span>`; $('pan').innerHTML = r('攻击', int(p.atk)) + r('生命', int(p.hp)) + r('暴击', pct(p.cr)) + r('暴伤', pct(p.cd)) + r('共鸣效率', pct(p.er)) + r(c.el + '加成', pct((p.m['el:' + c.el] || 0) + (p.m.all || 0))); };

/* ---- 理想副词条：同样条数的有效副词条，按队伍 DPS 最大化重新分配（data.js 里的 IDEAL） ---- */
const SK = ['cr', 'cd', 'atk', 'fatk', 'hp', 'er', 'ty'], SN = { cr: '暴击', cd: '暴伤', atk: '攻击', fatk: '固定攻击', hp: '生命', er: '共效', ty: '类型伤害' };
const idealS = s => ({ ...s, ...Object.fromEntries(SK.map(k => [k, 0])), ...CHARS[cfg.team[ei]].ideal });
function drawIdeal() {
  const el = $('ideal'); if (!el) return; const c = CHARS[cfg.team[ei]], g = cfg.gear[ei];
  if (!c.ideal) { el.innerHTML = '<p class="hint">这名角色主要靠增益帮队友，副词条怎么分对队伍 DPS 几乎没影响，按需堆共鸣效率和治疗即可。</p>'; return; }
  const same = SK.every(k => (+g.s[k] || 0) === (c.ideal[k] || 0)), now = R?.dps || 0;
  const up = same || !now ? 0 : Engine.run({ ...cfg, gear: cfg.gear.map((x, i) => i === ei ? { ...x, s: idealS(x.s) } : x) }, { lite: 1 }).dps / Engine.run(cfg, { lite: 1 }).dps - 1;
  el.innerHTML = `<p class="hint"><b>理想分配</b>（同样约 17 条有效副词条，按队伍 DPS 最大化）：${SK.filter(k => c.ideal[k]).map(k => `${SN[k]} ${c.ideal[k]}${k === 'fatk' ? '' : '%'}`).join('，')}</p>` +
    (same ? '<p class="hint">现在用的就是理想分配。</p>' : `<button id="useIdeal">用理想分配${up > 0.0005 ? `（队伍 DPS ${up >= 0 ? '+' : ''}${(up * 100).toFixed(1)}%）` : ''}</button>`);
}

/* ---- 声骸方案：每名角色比较 43311 和 44111，各取主词条最优的一套，按队伍 DPS 排。差距超过 10% 只显示高的那套 ---- */
let plans = [null, null, null], planKey = '', planJob = 0, planT = 0, planRuns = 0;
const gkey = () => JSON.stringify([cfg.team, cfg.ord, cfg.gear, cfg.steps, cfg.enemy, cfg.inc]);
const MAINK = ['lay', 'c4', 'c4b', 'c3a', 'c3b', 'c1'], strip = p => Object.fromEntries(MAINK.filter(k => p[k] !== undefined).map(k => [k, p[k]]));
const same = (g, p) => (g.lay || '43311') === p.lay && g.c4 === p.c4 && g.c1 === p.c1 && (p.lay === '44111' ? (g.c4b || g.c4) === p.c4b : g.c3a === p.c3a && g.c3b === p.c3b || g.c3a === p.c3b && g.c3b === p.c3a);
function schedPlans() { clearTimeout(planT); if (gkey() === planKey) return drawPlans(); planT = setTimeout(runPlans, 300); }
async function runPlans() {
  const job = ++planJob, key0 = gkey(), snap = clone(cfg), out = [null, null, null], idle = () => new Promise(ok => setTimeout(ok)); let t0 = performance.now();
  for (let i = 0; i < 3; i++) { const { out: lays, ers } = Engine.layouts(snap.team[i]), best = {};
    for (const L in lays) for (const p of lays[L]) {
      if (performance.now() - t0 > 14) { await idle(); if (job !== planJob) return; t0 = performance.now(); }
      const c = { ...snap, gear: snap.gear.map((g, k) => k === i ? { ...g, ...p } : g) }, r = Engine.run(c, { lite: 1 });
      if (!r.warn.length && (!best[L] || r.dps > best[L].dps)) best[L] = { ...p, dps: r.dps, own: r.len ? r.by[i] / r.len : 0 }; }
    const g = snap.gear[i], list = Object.values(best).sort((p, q) => q.dps - p.dps), ok = g.epin ? list.filter(p => p.lay === g.epin) : ers ? list.filter(p => p.lay === '43311') : list;
    out[i] = { id: snap.team[i], list, ers, rec: ok[0]?.lay }; if (g.eauto !== false && ok[0]) Object.assign(g, strip(ok[0])); }
  if (job !== planJob || gkey() !== key0) return; plans = out;
  if (JSON.stringify(snap.gear) !== JSON.stringify(cfg.gear) && planRuns++ < 3) { cfg.gear = snap.gear; cfg.team.forEach((k, i) => { if (book[k]) book[k] = clone(cfg.gear[i]); }); calc(); drawTeam(); drawPan(); }
  else { planKey = gkey(); drawPlans(); }
}
function drawPlans() {
  const el = $('plans'); if (!el) return; const P = plans[ei], id = cfg.team[ei], g = cfg.gear[ei], c = CHARS[id];
  if (!P || P.id !== id) { el.innerHTML = `<h3>声骸方案</h3><p class="hint">正在比较${c.name}的 43311 和 44111…</p>`; return; }
  const [a, b] = P.list, show = b && a.dps / b.dps - 1 <= .1 ? [a, b] : [a];
  el.innerHTML = `<h3>声骸方案</h3><p class="hint">${g.eauto === false ? '你手动改过主词条，不再自动调整。点一套方案会换上并恢复自动。' : `按${c.name}现在的队友、链数和武器算好，已自动换上${g.epin ? '你选的布局里' : P.ers ? '保留 3 费共鸣效率的 43311 里' : ''}最高的一套；换队、改链数或武器后会重新算。`}</p><div class="pl">` +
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
  for (const m of M) for (const x of S) for (const y of H) if (new Set([m, x, y].map(who)).size === 3 && (!std || mine.has(m) || mine.has(x) || mine.has(y))) { todo.push([[m, x, y], ORDS[0]]); if (ROLES.sub.includes(y)) todo.push([[m, x, y], ORDS[1]]); }
  return new Promise(ok => { let n = 0; (function step() { if (job !== recJob) return ok(null); const t0 = performance.now();
    while (n < todo.length && performance.now() - t0 < 24) { const [ids, ord] = todo[n++], r = Engine.run(pure(ids, ord), { lite: 1 }); if (r.warn.length || r.by[0] < Math.max(...r.by)) continue; /* 主力输出 得是队里伤害最高的 */ const k = ids[0] + '|' + [ids[1], ids[2]].sort(), o = best.get(k); if (!o || r.dps > o.dps) best.set(k, { ids, ord, dps: r.dps }); }
    tick?.(n / todo.length); if (n < todo.length) return setTimeout(step); recList = keep.concat([...best.values()]).sort((p, q) => q.dps - p.dps); recKey = key; try { localStorage.setItem('wuwa-rec', JSON.stringify({ k: VERSION + key, l: recList })); } catch {} ok(recList); })(); });
}
const topOf = (id, mode) => recList.filter(x => mode === 'main' ? x.ids[0] === id : x.ids.indexOf(id) > 0);
/* ---- 推荐配队三种：0+1（不指定主力输出，按总 DPS）、副C变主力输出、主力输出 6+1。敌人是默认设置时直接用 recs.js，改过敌人就现算 ---- */
const MS = [...new Set(ROLES.main.concat(ROLES.sub))], HL = ROLES.heal, ok3 = ids => new Set(ids.map(who)).size === 3, ordsOf = y => ROLES.sub.includes(y) ? [ORDS[0], ORDS[1]] : [ORDS[0]];
const topIdx = r => r.by.indexOf(Math.max(...r.by)), MODE = { all: '配队推荐', sub: '副C变主力输出推荐配队', six: '主力输出 6+1 配队推荐', tune: '调整配置后更匹配的队伍' };
const stdRecs = () => typeof RECS !== 'undefined' && RECS.v === VERSION && RECS.x && JSON.stringify([cfg.enemy, cfg.inc]) === RECS.env;
const pure = (ids, ord) => { const c = Engine.team(ids, ord); c.enemy = clone(cfg.enemy); c.inc = cfg.inc; return c; }; /* 全员 0 链、1 阶、默认配装 */
const makeSix = (ids, ord) => { const c = Engine.team(ids, ord, [6, 0, 0]), g = c.gear[0]; g.seq = 6; g.rank = 1; if (SIG[ids[0]]) g.weapon = SIG[ids[0]]; c.enemy = clone(cfg.enemy); c.inc = cfg.inc; return c; };
const uniq = (l, f) => { const seen = new Set(); return l.filter(x => { const q = f(x); return !seen.has(q) && seen.add(q); }); };
const unpack = ([i, j, k, o, dps, t]) => ({ ids: [i, j, k].map(n => RECS.k[n]), ord: ORDS[o], dps, t });
const of01 = k => topOf(k, ROLES.main.includes(k) ? 'main' : 'sub'); /* 主力输出：他站 1 号位的队伍；其他角色：他当队友的队伍 */
const list01 = (k, tick) => search(tick).then(l => l && of01(k).slice(0, 4));
function listSix(k, tick) {
  if (stdRecs()) return Promise.resolve((RECS.x[k] || []).map(x => ({ ...unpack(x), t: 0 })));
  const todo = []; for (const x of MS) for (const y of HL) if (x !== k && ok3([k, x, y])) for (const o of ordsOf(y)) todo.push([[k, x, y], o]);
  return crunch(todo, tick, r => topIdx(r) === 0, 'rec', makeSix).then(l => l && uniq(l, x => x.ids.slice(1).sort().join()).slice(0, 4));
}
/* 副C当主力输出：默认配装的结果在 recs.js 里；改过配装时现算 */
const asMainStd = k => !Object.keys(book).length && typeof RECS !== 'undefined' && RECS.v === VERSION && RECS.s && JSON.stringify([cfg.enemy, cfg.inc]) === RECS.env;
const fromRecs = l => (l || []).map(([i, j, k, o, dps]) => ({ ids: [i, j, k].map(n => RECS.k[n]), ord: ORDS[o], dps }));
function asMain(k, tick) {
  if (asMainStd(k)) return Promise.resolve(fromRecs(RECS.s[k]));
  const S = ROLES.sub.concat(ROLES.heal.filter(h => !ROLES.sub.includes(h))), todo = [];
  for (const x of S) for (const y of ROLES.heal) if (new Set([k, x, y].map(who)).size === 3) { todo.push([[k, x, y], ORDS[0]]); if (ROLES.sub.includes(y)) todo.push([[k, x, y], ORDS[1]]); }
  return crunch(todo, tick, () => true).then(l => l && l.sort((p, q) => q.top - p.top || q.dps - p.dps).slice(0, 4)); /* 先选这名角色伤害最高的队伍 */
}
/* 分块逐队模拟，不卡页面；keep 决定一队算不算数 */
const crunchJob = {};
function crunch(todo, tick, keep, lane = 'a', make = build) {
  const job = crunchJob[lane] = (crunchJob[lane] || 0) + 1, best = new Map(); let n = 0;
  return new Promise(ok => (function step() { if (job !== crunchJob[lane]) return ok(null); const t0 = performance.now();
    while (n < todo.length && performance.now() - t0 < 24) { const [ids, ord] = todo[n++], r = Engine.run(make(ids, ord), { lite: 1 }); if (r.warn.length || !keep(r, ids)) continue; const key = ids.join(), o = best.get(key); if (!o || r.dps > o.dps) best.set(key, { ids, ord, dps: r.dps, top: r.by[0] >= Math.max(...r.by), t: topIdx(r) }); }
    tick?.(n / todo.length); if (n < todo.length) return setTimeout(step); ok([...best.values()].sort((p, q) => q.dps - p.dps)); })());
}
/* 推荐配队常驻：默认显示 1 号位角色的 0+1 推荐；玩家点过的推荐、自动换人给的备选会保留到队伍变了为止 */
let recFor = '';
function autoRecs() {
  if (rv && (rv.hold || cfg.team.includes(rv.id))) return; const k = cfg.team[0], key = k + keyOf(); if (recFor === key) return; recFor = key; rv = null;
  list01(k).then(l => { if (cfg.team[0] !== k || !l?.length || rv) return; rv = { id: k, mode: 'all', list: l }; drawRecs(); });
}
const RNOTE = { all: '主力输出站 1 号位、全队伤害最高；按你现在的链数和武器算，没改过的角色按 0 链、1 阶', sub: '这名角色站 1 号位，优先选他自己伤害最高的队伍', six: n => `${n} 6 链、专武 1 阶，队友 0+1，只收${n}伤害最高的队伍`, tune: '按你现在的配装算' };
function drawRecs() {
  autoRecs(); if (!rv) { $('recs').innerHTML = `<p><span>正在计算 <b>${CHARS[cfg.team[0]].name}</b> 的推荐配队…</span></p>`; return; }
  /* 推荐栏跟着玩家当前的配置算：改过链数、武器的角色按改过的算，其余按 0 链、1 阶；算完按 DPS 重新排序 */
  const l = rv.list, now = cfg.team.join(), live = true, nm = CHARS[rv.id].name;
  l.forEach(x => { if (x.ids.join() === now && R) { x.show = R.dps; x.t = topIdx(R); } else { const r = Engine.run(barCfg(x), { lite: 1 }); x.show = r.dps; x.t = topIdx(r); } });
  l.sort((p, q) => q.show - p.show);
  const note = typeof RNOTE[rv.mode] === 'function' ? RNOTE[rv.mode](nm) : RNOTE[rv.mode];
  $('recs').innerHTML = `<p><span><b>${nm}</b> 的${MODE[rv.mode]}</span><small class="rn">${note}；换上后会自动优化声骸主词条</small></p><div class="row">${l.map((x, i) => `<button data-r="${i}" class="${x.ids.join() === now ? 'on' : ''}"><span class="tri">${x.ids.map(face).join('')}</span><span class="num" style="text-align:left;line-height:1.3">${x.ids.map(k => CHARS[k].name).join(' ')}<br><b>${int(x.show)}</b>${x.t >= 0 && x.ids[x.t] !== rv.id ? `<small class="mc">实际主力输出：${CHARS[x.ids[x.t]].name}</small>` : ''}</span></button>`).join('')}</div>`;
}
const barCfg = x => { if (rv?.mode !== 'six' || book[x.ids[0]]) return build(x.ids, x.ord); const c = makeSix(x.ids, x.ord); x.ids.forEach((id, i) => { if (book[id]) c.gear[i] = clone(book[id]); }); return c; };
/* all：三人全回到 0+1；six：主力 6 链＋专武 1 阶（记住），队友 0+1；其他：用玩家记住的配装 */
function load(x, mode) {
  edit(() => { if (mode === 'all' || mode === 'six') { x.ids.forEach(id => delete book[id]); cfg = (mode === 'six' ? makeSix : pure)(x.ids, x.ord); if (mode === 'six') remember(0); } else cfg = build(x.ids, x.ord); sel = best(); ei = gi = 0; }, 1);
}
const useTeam = x => load(x, 'keep');

/* ---- 弹窗：选角色 / 推荐配队 ---- */
let dm = { t: 'pick', i: 0, el: '', mode: 'all' };
function dlgDraw() {
  const tab = (v, n, on) => `<button data-v="${v}" class="${on ? 'on' : ''}" aria-pressed="${on}">${n}</button>`;
  if (dm.t === 'pick') {
    $('dt').textContent = `选择 ${dm.i + 1} 号位角色（${SPOT[dm.i]}）`; $('dtab').innerHTML = tab('', '全部', !dm.el) + Object.keys(EL).map(e => tab(e, e, dm.el === e)).join(''); $('dn').textContent = '适合这个位置的角色排在前面，其他角色也可以选。选已在队里的角色会交换位置，漂泊者一队只能带一种形态。';
    const l = Object.keys(CHARS).filter(k => !dm.el || CHARS[k].el === dm.el), ok = k => fit[dm.i](k) || role(k) === '任意位置', cell = k => { const at = cfg.team.indexOf(k), twin = at < 0 && cfg.team.findIndex(x => who(x) === who(k)); return `<button data-c="${k}" aria-current="${at === dm.i}">${face(k)}${CHARS[k].name}<small>${at >= 0 ? '已在 ' + (at + 1) + ' 号位' : twin !== false && twin >= 0 ? '替换 ' + (twin + 1) + ' 号位形态' : role(k)}</small></button>`; };
    $('dg').innerHTML = [['适合这个位置', l.filter(ok)], ['其他角色', l.filter(k => !ok(k))]].map(([n, g]) => g.length ? `<h3>${n}</h3>` + g.map(cell).join('') : '').join('') || '<p>暂时没有这个属性的角色。</p>';
  } else if (dm.t === 'seq') {
    const i = dm.i, id = cfg.team[i], now = cfg.gear[i].seq, at = k => Engine.run({ ...cfg, gear: cfg.gear.map((g, q) => q === i ? { ...g, seq: k } : g) }, { lite: 1 }).dps;
    $('dt').textContent = `${CHARS[id].name}的共鸣链`; $('dtab').innerHTML = ''; $('dn').textContent = '选你拥有的链数，前面各链的效果会一起算上。右边是换成这个链数后的队伍 DPS。';
    $('dg').innerHTML = '<div class="sqs">' + [0, 1, 2, 3, 4, 5, 6].map(k => { const q = k && CHAINS[id][k - 1]; return `<button data-q="${k}" aria-current="${k === now}"><b>${k} 链</b><span>${k ? q[0] + (q[1] || SEQX[id]?.includes(k) ? '' : '<small>不影响伤害，或没有模拟</small>') : '没有共鸣链'}</span><i class="num">${int(at(k))}</i></button>`; }).join('') + '</div>';
  } else {
    if (dm.mode !== 'six') dm.mode = 'all'; const f = dm.rel || '', ftab = (v, n) => `<button data-f="${v}" class="${f === v ? 'on' : ''}" aria-pressed="${f === v}">${n}</button>`;
    $('dt').textContent = '推荐配队'; $('dtab').innerHTML = tab('all', '配队推荐', dm.mode === 'all') + tab('six', '主力输出6+1 DPS配队推荐', dm.mode === 'six') + '<span class="br"></span>' + ftab('', '全部属性') + Object.keys(EL).map(e => ftab(e, e)).join('');
    const ok = dm.mode === 'all' ? recKey === keyRec() && recList.length : stdRecs(), val = k => !ok ? 0 : dm.mode === 'all' ? of01(k)[0]?.dps : RECS.x[k]?.[0]?.[4];
    const sel = l => { const r = l.filter(k => !f || CHARS[k].el === f).map(k => [k, val(k)]); if (ok) r.sort((p, q) => (q[1] || 0) - (p[1] || 0)); return r; };
    const groups = dm.mode === 'all' ? [['主力输出', ROLES.main], ['其他', Object.keys(CHARS).filter(k => !ROLES.main.includes(k))]] : [['', ROLES.main]];
    $('dn').innerHTML = { all: '全员按 0 链、1 阶默认配装算，选中后三人都恢复默认。上面是主力输出：换成他站 1 号位、全队伤害最高的最强队伍。下面是其他角色：换成带上他的最强队伍。', six: '这名角色 6 链、专武 1 阶，队友 0 链 1 阶，选中后队友恢复默认。点头像，主页会换成他当主力输出（全队伤害最高）时总 DPS 最高的队伍。' }[dm.mode] + (ok ? '数字是最高队伍 DPS。' : dm.mode === 'all' ? '<progress id="pg" max="1" value="0" aria-label="计算进度"></progress>' : '你改过敌人设置，点头像后现算。');
    const cell = ([k, v]) => `<button data-c="${k}"${ok && !v ? ' disabled' : ''}>${face(k)}${CHARS[k].name}<small class="num">${ok ? v ? int(v) : '无可用队伍' : dm.mode === 'all' ? '计算中' : '点击计算'}</small></button>`;
    $('dg').innerHTML = groups.map(([n, l]) => { const r = sel(l); return r.length ? (n ? `<h3>${n}</h3>` : '') + r.map(cell).join('') : ''; }).join('') || '<p>暂时没有这个属性的角色。</p>';
  }
}
/* 效果写在 engine.js 里的链 */
const SEQX = { iuno: [2], chisa: [4], mornye: [1, 2], sigrika: [3], jingran: [3], suisui: [2], lily: [1, 2], buling: [6] };
const openDlg = o => { Object.assign(dm, o); dlgDraw(); if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; };
const recProg = () => { if (dm.mode === 'all' && !(recKey === keyRec() && recList.length)) search(v => { const p = $('pg'); if (p) p.value = v; }).then(l => l && $('dlg').open && dm.t === 'rec' && dlgDraw()); };
function openRec() { openDlg({ t: 'rec' }); recProg(); }
async function choose(k) {
  const mode = dm.mode, tick = v => { const p = $('pg'); if (p) p.value = v; };
  if (mode !== 'all' && !(mode === 'sub' ? asMainStd() : stdRecs())) $('dn').innerHTML = '<progress id="pg" max="1" value="0" aria-label="计算进度"></progress>';
  const l = await (mode === 'six' ? listSix(k, tick) : list01(k, tick)); if (!l?.length) return;
  rv = { id: k, mode, list: l }; $('dlg').close(); load(l[0], mode); $('dps').scrollIntoView({ block: 'center' });
}
function drawPal() {
  $('pal').innerHTML = cfg.team.map((id, i) => `<div class="pal c${i}"><b>${CHARS[id].name}</b><div class="row">${Object.entries(CHARS[id].acts).map(([k, a]) => `<button data-add="${i}" data-a="${k}">${a.echo ? '声骸' : a.n}</button>`).join('')}</div></div>`).join('');
}
const nm = x => { const a = CHARS[cfg.team[x.s]].acts[x.a]; return a.echo ? cfg.gear[x.s].echo : a.n; };
function drawSteps() {
  const bad = new Set(R.warn.map(w => w.i));
  $('steps').innerHTML = cfg.steps.map((x, i) => `<li><button class="c${x.s}${x.a === 'wait' ? ' idle' : ''}${i === sel ? ' sel' : ''}${bad.has(i) ? ' bad' : ''}" data-step="${i}" aria-pressed="${i === sel}">${nm(x)}<small class="num">${x.t}s${CHARS[cfg.team[x.s]].acts[x.a].est ? ' 估' : ''}</small></button></li>`).join('');
  $('warn').innerHTML = R.warn.map(w => `<li><b>第 ${w.i + 1} 步 ${nm(cfg.steps[w.i])}：</b>${w.msg}</li>`).join('');
  const x = cfg.steps[sel]; $('tool').hidden = !x; $('tool').style.display = x ? '' : 'none';
  if (x) { $('tname').textContent = `第 ${sel + 1} 步 ${nm(x)}`; if (document.activeElement !== $('tsec')) $('tsec').value = x.t; $('left').disabled = !sel; $('right').disabled = sel === cfg.steps.length - 1; }
  $('undo').disabled = !undo.length; $('redo').disabled = !redo.length;
}
function drawZone() {
  const x = cfg.steps[sel]; if (!x) { $('zone').textContent = '循环轴是空的，先从下面添加动作。'; return; }
  const more = R.hits.filter(h => h.step === -2 - sel), h = R.hits.find(h => h.step === sel), z = h && h.z, I = (n, v) => `<span><span>${n}</span> ${v}</span>`, A = CHARS[cfg.team[x.s]].acts[x.a], ce = A.ce ? I('协奏', '+' + A.ce) : '';
  $('zone').innerHTML = `<b>${CHARS[cfg.team[x.s]].name} · ${nm(x)}</b>` + (z ? `<div class="row num">${I('期望伤害', int(h.v))}${I('基础', int(z.base))}${I('倍率', z.mult.toFixed(0) + '%')}${I('加成', '×' + z.bonus.toFixed(2))}${I('加深', '×' + z.deep.toFixed(2))}${I('暴击', '×' + z.crit.toFixed(2))}${I('抗性', '×' + z.res.toFixed(2))}${I('防御', '×' + z.df.toFixed(2))}${more.map(m => I(m.n, '+' + int(m.v))).join('')}${ce}</div>` : `<div class="row num">${x.a === 'wait' ? '等冷却或手法损耗的时间，打得越紧凑可以调得越短。' : '这个动作没有直接伤害，提供增益或协同攻击。'}${ce}</div>`);
}
function drawWave() {
  const svg = $('wave'), W = svg.clientWidth, H = svg.clientHeight; if (!W || !R.len) { svg.innerHTML = ''; return; }
  const X = t => t / R.len * W, MINW = 5, mid = (H - 26) / 2, st = cfg.steps, d = {}, tick = [];
  R.hits.forEach(h => { if (h.step === -1) tick.push(h); else { const k = h.step >= 0 ? h.step : -2 - h.step; (d[k] ||= { v: 0 }).v += h.v; } });
  let t = 0; const seg = st.map((x, i) => { const a = t; t += x.t; return { i, s: x.s, a, b: t, r: d[i] ? d[i].v / Math.max(.4, x.t) : 0 }; });
  const top = Math.max(1, ...seg.map(s => s.r), ...tick.map(h => h.v)), Y = v => Math.sqrt(v / top) * (mid - 18), col = i => `var(--s${i})`; let o = '', last = -99;
  for (const s of seg) { const real = X(s.b) - X(s.a); if (real < .5 && !s.r) continue; const w = Math.max(real, s.r ? MINW : 0), x0 = Math.min(X(s.a), W - w), n = Math.max(1, Math.floor(w / 6)), y = Math.max(1.5, Y(s.r));
    o += `<g class="s" data-step="${s.i}"><rect x="${x0}" y="0" width="${w}" height="${H - 26}" fill="#fff" fill-opacity="${s.i === sel ? .16 : 0}"/>`;
    for (let k = 0; k < n; k++) { const e = y * (n < 3 ? 1 : .72 + .28 * Math.sin(Math.PI * (k + .5) / n)); o += `<rect x="${(x0 + k * w / n + 1).toFixed(1)}" y="${(mid - e).toFixed(1)}" width="${Math.max(1.5, w / n - 2).toFixed(1)}" height="${(2 * e).toFixed(1)}" rx="1.5" fill="${col(s.s)}"/>`; }
    o += '</g>'; }
  for (const h of tick) { const y = Y(h.v), x = X(Math.min(R.len, Math.max(0, h.at))); o += `<circle cx="${x.toFixed(1)}" cy="${(mid - y - 5).toFixed(1)}" r="2.4" fill="${col(h.i)}" stroke="#0b3a3d"/>`; }
  seg.map(s => s).sort((a, b) => b.r - a.r).slice(0, W < 600 ? 1 : 3).forEach((s, k, arr) => { const x = X((s.a + s.b) / 2); if (s.r && !arr.slice(0, k).some(q => Math.abs(X((q.a + q.b) / 2) - x) < 130)) o += `<text x="${Math.min(W - 4, Math.max(4, x))}" y="13" text-anchor="${x > W - 70 ? 'end' : x < 70 ? 'start' : 'middle'}" style="fill:#fff">${nm(st[s.i])} ${int(d[s.i].v / 1e4 * 10) / 10}万</text>`; });
  const gap = R.len > 40 ? 10 : 5; for (let k = 0; k <= R.len; k += gap) { const x = X(k); if (x < W - 24 || k === 0) o += `<text x="${x + (k ? 0 : 1)}" y="${H - 6}" text-anchor="${k ? 'middle' : 'start'}">${k}s</text>`; }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = o;
}
function calc() {
  R = Engine.run(cfg); const T = R.total || 1;
  tween($('dps'), R.dps); fxGlow(); $('meta').textContent = `一轮 ${R.len.toFixed(1)} 秒，共 ${int(R.total / 1e4)} 万伤害` + (R.inc.length ? `，惊龙破空消耗 ${R.inc.join('、')} 点韶光` : '');
  /* 占比：上面一行图例（色点、名字、百分比），下面一条细长渐变条；条用固定的三段，换数据时只改宽度，能平滑过渡 */
  if (!$('share').querySelector('.bar')) $('share').innerHTML = `<div class="lg">${[0, 1, 2].map(i => `<span class="c${i}"><i></i><b></b><em class="num"></em></span>`).join('')}</div><div class="bar">${[0, 1, 2].map(i => `<div class="c${i}"></div>`).join('')}</div>`;
  const lg = $('share').querySelectorAll('.lg span'), seg = $('share').querySelectorAll('.bar div');
  cfg.team.forEach((id, i) => { const v = R.by[i] / T; lg[i].querySelector('b').textContent = CHARS[id].name; lg[i].querySelector('em').textContent = pct(v); seg[i].style.flexGrow = Math.max(v, .012); seg[i].title = `${CHARS[id].name} ${pct(v)}`; });
  const tri = ids => `<span class="tri">${ids ? ids.map(face).join('') : '<span class="av nil"></span>'.repeat(3)}</span>`, d = base?.dps ? R.dps / base.dps - 1 : null;
  $('cmp').innerHTML = `<div class="vs"><span class="lb">对比基准</span>${tri(base?.ids)}<span class="nm2">${base?.ids ? base.ids.map(k => CHARS[k].name).join(' ') : '还没设置'}</span><b class="num">${int(base?.dps || 0)}</b></div>
    <div class="vs"><span class="lb">当前队伍</span>${tri(cfg.team)}<span class="nm2">${cfg.team.map(k => CHARS[k].name).join(' ')}</span><b class="num">${int(R.dps)}</b>${d === null ? '' : `<i class="num ${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '+' : ''}${pct(d)}</i>`}</div>`;
  $('acts').innerHTML = R.acts.filter(a => a.v / T > .001).map(a => `<div class="bar c${a.i}"><span>${a.n}${a.c > 1 ? ' ×' + a.c : ''}</span><i style="width:${a.v / R.acts[0].v * 100}%"></i><b>${pct(a.v / T)}</b></div>`).join('');
  const row = l => { const cov = l.seg.reduce((s, [a, b]) => s + b - a, 0) / R.len; return `<div class="ln ${l.target === 'team' ? 'all' : 'c' + l.target}"><span>${l.n}</span><div class="tr">${l.seg.map(([a, b]) => `<i style="left:${a / R.len * 100}%;width:${(b - a) / R.len * 100}%"></i>`).join('')}</div><b>${pct(Math.min(1, cov), 0)}</b></div>`; };
  $('lanes').innerHTML = ['team', 0, 1, 2].map(k => { const l = R.lanes.filter(l => l.target === k); return l.length ? `<h3>${k === 'team' ? '全队' : CHARS[cfg.team[k]].name}</h3>` + l.map(row).join('') : ''; }).join('');
  cardNums(); drawPan();
  drawSteps(); drawZone(); drawWave(); drawGains(); drawRecs(); save(); sortWs(); schedPlans(); drawIdeal();
}
function drawGains() {
  $('gtab').innerHTML = cfg.team.map((id, i) => `<button data-g="${i}" class="${i === gi ? 'on' : ''}" aria-pressed="${i === gi}">${CHARS[id].name}</button>`).join('');
  const g = Engine.gains(cfg, gi), m = Math.max(1e-9, ...g.map(x => x.g));
  $('gains').innerHTML = g.map(x => `<div class="bar g c${gi}"><span>${x.n} +${x.v}${x.k === 'fatk' ? '' : '%'}</span><i style="width:${Math.max(0, x.g / m * 100)}%"></i><b>${pct(x.g, 2)}</b></div>`).join('');
}
function drawFoe() {
  const N = (id, n, v) => `<label for="${id}">${n}<input id="${id}" type="number" value="${v}" inputmode="numeric"></label>`;
  $('foe').innerHTML = N('elv', '敌人等级', cfg.enemy.lv) + Object.keys(cfg.enemy.res).map((k, i) => N('res' + i, k + '抗性 %', cfg.enemy.res[k])).join('') + `<label for="inc">今汐韶光<select id="inc"><option value="auto">按循环模拟</option><option value="full"${cfg.inc === 'full' ? ' selected' : ''}>固定 50 点</option></select></label>`;
}
const drawOrd = () => { $('ord').innerHTML = ORDS.map((o, i) => `<option value="${i}"${o.join() === cfg.ord.join() ? ' selected' : ''}>${o.map(s => CHARS[cfg.team[s]].name).join(' → ')}</option>`).join(''); };
function all() { drawOrd(); drawCards(); drawTeam(); drawPal(); drawFoe(); calc(); }

$('rec').onclick = openRec;
$('dx').onclick = () => $('dlg').close();
$('dlg').onclick = e => { if (e.target === $('dlg')) return $('dlg').close(); const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.f !== undefined) { dm.rel = b.dataset.f; dlgDraw(); $('dtab').querySelector('[data-f].on')?.focus(); }
  else if (b.dataset.v !== undefined) { dm[dm.t === 'pick' ? 'el' : 'mode'] = b.dataset.v; dlgDraw(); if (dm.t === 'rec') recProg(); $('dtab').querySelector('.on')?.focus(); }
  else if (b.dataset.q) { const i = dm.i; $('dlg').close(); edit(() => { cfg.gear[i].seq = +b.dataset.q; remember(i); reseq(i); const s = $(`g${i}-seq`); if (s) s.value = b.dataset.q; }); $('sq' + i)?.focus(); retune(i); }
  else if (b.dataset.c) { if (dm.t === 'rec') return choose(b.dataset.c); const ids = cfg.team.slice(), k = b.dataset.c, at = ids.findIndex(x => who(x) === who(k)); $('dlg').close(); if (ids[dm.i] === k) return; if (at >= 0 && at !== dm.i) ids[at] = ids[dm.i]; ids[dm.i] = k;
    if (rv) rv.hold = 0; edit(() => { cfg = build(ids); sel = best(); ei = gi = dm.i; }, 1); $('cards').querySelectorAll('.go')[dm.i].focus(); } };
$('recs').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'rx') { rv = null; drawRecs(); } else { const k = +b.dataset.r; { const x = rv.list[k]; edit(() => { cfg = barCfg(x); if (rv.mode === 'six' && !book[x.ids[0]]) remember(0); sel = best(); ei = gi = 0; }, 1); } $('recs').querySelectorAll('[data-r]')[k].focus(); } };
let artFor = null;
$('cards').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.seq) openDlg({ t: 'seq', i: +d.seq }); else if (d.pick) openDlg({ t: 'pick', i: +d.pick, el: '' }); else if (d.gear) { ei = +d.gear; drawTeam(); drawPan(); $('gear').scrollIntoView(); $('etab').querySelector('.on').focus({ preventScroll: true }); }
  };
$('cards').addEventListener('change', e => { const d = e.target.dataset, i = +(d.w ?? d.r); if (!(i >= 0)) return; edit(() => { if (d.w !== undefined) cfg.gear[i].weapon = e.target.value; else cfg.gear[i].rank = +e.target.value; remember(i); const s = $(`g${i}-${d.w !== undefined ? 'weapon' : 'rank'}`); if (s) s.value = e.target.value; }); retune(i); });
$('note').addEventListener('click', e => { if (e.target.id === 'unswap') { $('undo').click(); rv = null; drawRecs(); $('note').textContent = '已换回原来的队友。'; } });
$('etab').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'gdef') { delete book[cfg.team[ei]]; edit(() => { cfg.gear[ei] = Engine.team(cfg.team).gear[ei]; }, 1); } else { ei = +b.dataset.e; drawTeam(); drawPan(); $('etab').querySelector('.on').focus(); } };
$('team').addEventListener('change', e => { const d = e.target.dataset;
  if (d.k) { edit(() => { const g = cfg.gear[d.i]; g[d.k] = d.k === 'rank' || d.k === 'seq' ? +e.target.value : e.target.value; if (MAINK.includes(d.k)) { g.eauto = false; delete g.epin; if (g.lay === '44111' && !g.c4b) g.c4b = g.c4 === 'cr' ? 'cd' : 'cr'; } remember(d.i); if (d.k === 'seq') reseq(+d.i); }, d.k === 'lay'); if (['weapon', 'rank', 'seq'].includes(d.k)) retune(+d.i); }
  else if (d.s) edit(() => { cfg.gear[d.i].s[d.s] = Math.min(999, Math.max(0, +e.target.value || 0)); remember(d.i); }); });
$('team').addEventListener('click', e => { const b = e.target.closest('[data-pl]'); if (!b) return; const p = plans[ei]?.list.find(x => x.lay === b.dataset.pl); if (!p) return;
  edit(() => { const g = cfg.gear[ei]; Object.assign(g, strip(p)); delete g.eauto; g.epin = p.lay; remember(ei); }, 1); $('plans').querySelector(`[data-pl="${p.lay}"]`)?.focus(); });
$('team').addEventListener('click', e => { if (e.target.id !== 'useIdeal') return; edit(() => { cfg.gear[ei].s = idealS(cfg.gear[ei].s); remember(ei); }, 1); });
$('foe').addEventListener('change', e => { const v = +e.target.value || 0, id = e.target.id; edit(() => { if (id === 'elv') cfg.enemy.lv = Math.min(120, Math.max(1, v)); else if (id === 'inc') cfg.inc = e.target.value; else cfg.enemy.res[Object.keys(cfg.enemy.res)[+id.slice(3)]] = Math.min(100, Math.max(-100, v)); }); });
const best = () => { const h = Engine.run(cfg).hits.filter(h => h.step >= 0).sort((a, b) => b.v - a.v)[0]; return h ? h.step : 0; };
const pick = i => { sel = i; drawSteps(); drawZone(); drawWave(); };
$('steps').onclick = e => { const b = e.target.closest('[data-step]'); if (b) { pick(+b.dataset.step); $('steps').querySelector('.sel')?.focus(); } };
$('wave').onclick = e => { const g = e.target.closest('[data-step]'); if (g) pick(+g.dataset.step); };
$('pal').onclick = e => { const b = e.target.closest('[data-add]'); if (b) edit(() => { const s = +b.dataset.add, a = b.dataset.a; cfg.steps.splice(cfg.steps.length ? ++sel : 0, 0, { s, a, t: CHARS[cfg.team[s]].acts[a].t }); }); };
const move = k => edit(() => { const [x] = cfg.steps.splice(sel, 1); sel += k; cfg.steps.splice(sel, 0, x); });
$('left').onclick = () => move(-1); $('right').onclick = () => move(1);
$('dup').onclick = () => edit(() => { cfg.steps.splice(sel + 1, 0, { ...cfg.steps[sel] }); sel++; });
$('del').onclick = () => edit(() => { cfg.steps.splice(sel, 1); });
$('tsec').onchange = e => edit(() => { cfg.steps[sel].t = Math.min(20, Math.max(0, +e.target.value || 0)); });
$('undo').onclick = () => { redo.push({ cfg: clone(cfg), book: clone(book) }); ({ cfg, book } = undo.pop()); sel = Math.min(sel, cfg.steps.length - 1); if (sel < 0) sel = 0; all(); };
$('redo').onclick = () => { undo.push({ cfg: clone(cfg), book: clone(book) }); ({ cfg, book } = redo.pop()); sel = Math.max(0, Math.min(sel, cfg.steps.length - 1)); all(); };
$('reset').onclick = () => edit(() => { cfg.steps = Engine.team(cfg.team, cfg.ord, cfg.gear.map(g => g.seq)).steps; });
$('ord').onchange = e => edit(() => { cfg.ord = ORDS[+e.target.value].slice(); cfg.steps = Engine.team(cfg.team, cfg.ord, cfg.gear.map(g => g.seq)).steps; sel = best(); }, 1);
$('base').onclick = () => { base = { dps: R.dps, ids: cfg.team.slice() }; calc(); };
$('gtab').onclick = e => { if (e.target.dataset.g) { gi = +e.target.dataset.g; drawGains(); } };
$('copy').onclick = async () => { const s = JSON.stringify(cfg); $('code').value = s; try { await navigator.clipboard.writeText(s); $('msg').textContent = '已复制'; } catch { $('code').select(); $('msg').textContent = '请手动复制上面的代码'; } };
$('load').onclick = () => { let x = null; try { x = check(JSON.parse($('code').value)); } catch {} if (x) { edit(() => { cfg = x; sel = best(); cfg.team.forEach((_, i) => remember(i)); }, 1); $('msg').textContent = '已载入'; } else $('msg').textContent = '这段代码无法识别，请检查是否复制完整'; };
const ro = new ResizeObserver(() => R && drawWave()); ro.observe($('wave'));

function start(s) {
  let x = s && s.cfg ? s : null; if (!x) try { x = JSON.parse(localStorage.getItem(KEY)); } catch {}
  let old = null; if (x?.cfg && x.cfg.v === 2) $('news').hidden = false; if (x?.cfg && x.cfg.v !== 2 && x.cfg.v !== 3) { old = x; x = null; } if (!x && !old) try { old = JSON.parse(localStorage.getItem(OLD)); } catch {}
  if (!x && old?.cfg) { const o = check(old.cfg); if (o) { o.steps = Engine.team(o.team).steps; x = { cfg: o, base: null }; $('news').hidden = false; } } /* 旧版保留练度，循环轴换成新默认轴 */
  if (x?.book && typeof x.book === 'object') for (const k in x.book) if (Object.hasOwn(CHARS, k)) { const o = check({ v: 3, team: [k, ...Object.keys(CHARS).filter(q => who(q) !== who(k)).slice(0, 2)], gear: [x.book[k]] }); if (o) book[k] = o.gear[0]; }
  cfg = check(x?.cfg) || Engine.team(DEFAULT_TEAM);
  if (x && !x.book) Engine.team(cfg.team).gear.forEach((g, i) => { if (JSON.stringify(g) !== JSON.stringify(cfg.gear[i])) remember(i); }); /* 旧存档里改过的配装 */
  prune(); base = Number.isFinite(x?.base) ? { dps: x.base, ids: null } : x?.base?.dps > 0 && (!x.base.ids || x.base.ids.every(k => Object.hasOwn(CHARS, k))) ? x.base : null;
  sel = best(); all(); fxStart();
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
function fxStart() { fxClass(); intro(); reveal(); }
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ cfg, base, book }));
hot?.ready ? hot.ready(start) : start(hot?.data);
}
