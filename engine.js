/* 计算引擎：只算数，不碰页面。输入 cfg，输出结果对象。 */
const Engine = (() => {
  const D = typeof module !== 'undefined' ? { ...require('./data.js'), CHAINS: require('./chains.js'), ENERGY: require('./energy.js') } : { CHARS, WEAPONS, SETS, ECHOES, MAIN, CHAINS, ENERGY: typeof ENERGY !== 'undefined' ? ENERGY : null, SKN: typeof SKN !== 'undefined' ? SKN : null };
  const sum = m => Array.isArray(m) ? m.reduce((a, b) => a + b, 0) : (m || 0);
  const add = (a, b, k = 1) => { for (const x in b) a[x] = (a[x] || 0) + b[x] * k; return a; };
  const EPS = 1e-6;

  /* 抗性乘区：负抗性收益减半，80% 以上换公式 */
  const resMult = r => r < 0 ? 1 - r / 2 : r < .8 ? 1 - r : 1 / (1 + 5 * r);
  /* 防御乘区：社区通用公式 */
  const defMult = (lv, elv, ign, dr) => { const a = 800 + 8 * lv; return a / (a + (792 + 8 * elv) * (1 - Math.min(1, ign || 0)) * (1 - Math.min(1, dr || 0))); };

  /* 把前 n 条共鸣链合进角色数据，写法见 chains.js */
  const memo = new Map(), mulM = (m, k) => Array.isArray(m) ? m.map(v => v * k) : m * k;
  function resolve(id, n) {
    const base = D.CHARS[id]; if (!(n > 0) || !D.CHAINS[id]) return base;
    const key = id + n; if (memo.has(key)) return memo.get(key);
    const c = { ...base, passive: { ...base.passive }, acts: {} }, SUF = { '+': 'also', '~': 'tick', '!': 'react' };
    for (const k in base.acts) { const a = base.acts[k], o = c.acts[k] = { ...a, mods: { ...(a.mods || {}) }, buff: (a.buff || []).slice() }; if (a.also) o.also = a.also.map(h => ({ ...h })); if (a.tick) o.tick = { ...a.tick }; if (a.react) o.react = { ...a.react }; if (a.chafe) o.chafe = { ...a.chafe, ...(a.chafe.buff ? { buff: a.chafe.buff.slice() } : {}) }; }
    const each = (o, fn) => { for (const ks in o || {}) for (const k of ks.split(',')) if (k === 'cast') { for (const q in c.acts) if (c.acts[q].tag?.includes('cast')) fn(c.acts[q], o[ks], '', null); } else { const [p, f] = k.split('.'), s = SUF[p.slice(-1)], a = c.acts[s ? p.slice(0, -1) : p]; fn(s ? a[s] : a, o[ks], f, s); } };
    for (const [, fx] of D.CHAINS[id].slice(0, n)) { if (!fx) continue;
      add(c.passive, fx.p || {}); Object.assign(c, fx.c || {});
      each(fx.set, (t, v) => { for (const h of Array.isArray(t) ? t : [t]) Object.assign(h, v); });
      each(fx.x, (t, v, f, s) => { if (f) t[f] = mulM(t[f], v); else if (s === 'also') t.forEach(h => { h.m = mulM(h.m, v); }); else if (s === 'react') t.on = Object.fromEntries(Object.entries(t.on).map(([q, m]) => [q, m * v])); else t.m = mulM(t.m, v); });
      each(fx.md, (t, v, f, s) => { for (const h of s === 'also' ? t : [t]) h.mods = add({ ...(h.mods || {}) }, v); });
      each(fx.ce, (t, v) => { t.ce = (t.ce || 0) + v; });
      each(fx.b, (t, v) => { t.buff = (t.buff || []).concat(v); if (t.chafe?.buff) t.chafe.buff = t.chafe.buff.concat(v); });
      each(fx.a, (t, v) => { const { of, k, ...h } = v; if (of) h.m = sum(base.acts[of].m) * k; t.also = (t.also || []).concat(h); });
    }
    memo.set(key, c); return c;
  }

  /* 有达妮娅、且没有陆·赫斯和清宵时按聚爆模态；爱弥斯跟着达妮娅进聚爆 */
  const fusionTeam = ids => ids.includes('denia') && !ids.includes('luuk') && !ids.includes('qingxiao');

  /* 静态面板：角色 + 武器 + 声骸，不含战斗内增益 */
  function panel(id, g) {
    const c = resolve(id, g.seq), w = D.WEAPONS[g.weapon], rk = 1 + .25 * ((g.rank || 1) - 1), M = D.MAIN, s = g.s, m = {};
    add(m, c.node); add(m, c.passive); add(m, w.sub); add(m, w.mods, rk); add(m, D.SETS[g.set].mods); if (D.SETS[g.set].pair) add(m, { ['el:' + c.el]: .1 * D.SETS[g.set].pair }); add(m, D.SETS[g.set].only?.[id] || {}); add(m, D.ECHOES[g.echo].mods || {}); add(m, D.ECHOES[g.echo].extra?.[id] || {});
    if (g.smode === 'tot' && g.tot) { /* 直接填游戏里“声骸属性总览”的总加成：已包含主词条、副词条和固定数值 */
      /* 游戏里的攻击、生命是数值（百分比已按角色＋武器的基础值换算进去）；四种伤害加成分开列 */
      const t = g.tot; add(m, { cr: (t.cr || 0) / 100, cd: (t.cd || 0) / 100, er: (t.er || 0) / 100, ['el:' + c.el]: (t.el || 0) / 100, 'ty:basic': (t.basic || 0) / 100, 'ty:heavy': (t.heavy || 0) / 100, 'ty:skill': (t.skill || 0) / 100, 'ty:lib': (t.lib || 0) / 100, heal: (t.heal || 0) / 100 });
      m.cr += .05; m.cd += 1.5; m.er = (m.er || 0) + 1; return { m, bAtk: c.atk + w.atk, fAtk: t.atkv || 0, bHp: c.hp, fHp: t.hpv || 0, bDef: c.def, fDef: t.defv || 0 }; }
    const four = g.lay === '44111'; /* 44111：两个 4 费、三个 1 费；43311：一个 4 费、两个 3 费、两个 1 费 */
    for (const [p, x] of four ? [[M.c4[g.c4][1], 1], [M.c4[g.c4b || g.c4][1], 1], [M.c1[g.c1][1], 1.5]] : [[M.c4[g.c4][1], 1], [M.c3[g.c3a][1], 1], [M.c3[g.c3b][1], 1], [M.c1[g.c1][1], 1]])
      for (const k in p) add(m, { [k === 'EL' ? 'el:' + c.el : k]: p[k] * x });
    add(m, { cr: (s.cr || 0) / 100, cd: (s.cd || 0) / 100, atk: (s.atk || 0) / 100, hp: (s.hp || 0) / 100, er: (s.er || 0) / 100, ['ty:' + g.sty]: (s.ty || 0) / 100 });
    m.cr += .05; m.cd += 1.5; m.er = (m.er || 0) + 1;
    return { m, bAtk: c.atk + w.atk, fAtk: (four ? 300 : M.flat.atk) + (s.fatk || 0), bHp: c.hp, fHp: four ? 6840 : M.flat.hp, bDef: c.def };
  }
  const stat = (p, m, k) => k === 'hp' ? p.bHp * (1 + (m.hp || 0)) + p.fHp : k === 'def' ? p.bDef * (1 + (m.def || 0)) + (p.fDef || 0) : p.bAtk * (1 + (m.atk || 0)) + p.fAtk + (m.fatk || 0);

  /* 异常效应：等级系数 × 层数倍率，不吃攻击、加成和暴击 */
  const ST = { fz: { el: '衍射', cap: 10, mv: n => n <= 0 ? 0 : n <= 10 ? 3000 + 2439 * (n - 1) : 24951 + 8317 * (Math.min(13, n) - 10) }, er: { el: '气动', cap: 3, mv: n => n <= 0 ? 0 : n === 1 ? 4500 : 11250 * (Math.min(12, n) - 1) }, fb: { el: '热熔', cap: 10, mv: n => n <= 0 ? 0 : n <= 10 ? 8400 + 6829.2 * (n - 1) : 69863 + 23287.7 * (Math.min(13, n) - 10) }, fl: { el: '导电', cap: 10, mv: n => n <= 0 ? 0 : n <= 10 ? 5000 + 4065 * (n - 1) : 41585 + 13862 * (Math.min(16, n) - 10) } }, LV90 = 3674, TUNE90 = 716.22, BOSS = 14, CHAFE = { 10: 20377, 13: 40753 };

  function run0(cfg, opt = {}) {
    /* 配装里有网站认不出的套装、武器或声骸（旧版本存的、识图读错的）时换回默认，免得整个计算报错 */
    cfg.gear.forEach((g, i) => { const d = D.CHARS[cfg.team[i]]?.gear || {}; if (!D.SETS[g.set]) g.set = d.set; if (!D.WEAPONS[g.weapon]) g.weapon = d.weapon; if (g.echo && !D.ECHOES[g.echo]) g.echo = d.echo; });
    const LOOPS = opt.open ? 1 : 3, team = cfg.team, CH = {}, SQ = {}; team.forEach((id, i) => { SQ[id] = cfg.gear[i].seq || 0; CH[id] = resolve(id, SQ[id]); }); const P = team.map((id, i) => panel(id, cfg.gear[i])); const ENV = cfg.env || null; if (ENV?.mods) P.forEach(p => add(p.m, ENV.mods)); /* 逆境深塔左右塔的深境干扰 */
    const enemy = cfg.enemy, steps = cfg.steps.filter(x => CH[team[x.s]] && CH[team[x.s]].acts[x.a]);
    const buffs = new Map(), effects = [], warn = new Map(), log = [], hits = [], open = new Map();
    const flame = [0, 0, 0], con = [0, 0, 0], uni = { on: 0, next: -1 }, st = { fz: { n: 0, next: 0, o: 0 }, er: { n: 0, next: 0, o: 0, until: 0 }, fl: { n: 0, next: 0, o: 0, rage: 0, heart: 0, who: new Set() }, fb: { n: 0, o: 0, trail: 0, who: new Set() } }, aem = team.indexOf('aemeath'), leifa = { until: -1, n: 0 }, hsin = team.includes('suoming') ? -1 : team.indexOf('hsin'), zani = team.indexOf('zani'), blaze = { v: 0, ember: 0, max: 100 }, hunt = { until: -1, n: 0, o: -1 }, fus = SQ.lupa >= 3 ? 3 : team.filter(x => CH[x].el === '热熔').length, cam = [0, 1, 2].map(() => ({ pis: 0, bud: 0, on: 0, used: 0 })), feather = [0, 1, 2].map(() => ({ n: 0, clear: 0 })), cds = {}, snare = { o: -1, until: -1, next: 0 };
    const tally = team.map(() => ({ names: new Set(), n: 0 })), chord = team.map(() => new Set());
    const after = team.map((id, i) => ({ n: CH[id].stackStart || 0 }));
    const fbm = fusionTeam(team), fbOwn = id => fbm && (id === 'aemeath' || id === 'denia'); /* 聚爆模态：爱弥斯、达妮娅的偏移改成附加聚爆效应 */
    const tuners = team.filter(id => CH[id].tune && !CH[id].hack && !fbOwn(id)), shifters = team.some(id => CH[id].shifts && !fbOwn(id)), hiyuki = team.includes('hiyuki');
    const strain = ['luuk', 'qingxiao', 'denia'].some(k => team.includes(k)) && !team.includes('aemeath') && !fbm; /* 集谐队；其余按震谐 */
    const shiftK = i => ['anna', 'aemeath'].includes(team[i]) || !strain ? 'zx' : 'jx'; /* 这名角色附加的是震谐（含恒谐）还是集谐·偏移；有些武器只认其中一种 */
    const hack = !strain && !team.includes('aemeath') && team.some(k => CH[k].hack), uniOn = [-1, -1, -1]; /* 骇破队 */
    /* 终焉矩阵：cfg.mx 给出本期强化共鸣者；一次模拟同时算出四种增幅回路的伤害 */
    const coT = [-1e9, -1e9, -1e9]; /* 最近一次协同攻击的时间（高天共奏之曲） */
    /* 逆境深塔：cfg.tw 是各层的环境；一次模拟同时算出每层的伤害（抗性、深境干扰按命中逐段折算） */
    const TW = cfg.tw || null, twT = TW ? TW.map(() => 0) : null, twIn = [-1e9, -1e9, -1e9], twHv = [-1e9, -1e9, -1e9];
    const MX = cfg.mx || null, mxT = { gen: 0, neg: 0, base: 0, tune: 0, sp: 0, none: 0 }, mxEl = {}, mxSt = { v: 0 }, mxAt = { neg: -1e9, sh: -1e9, shift: -1e9, rup: [-1e9, -1e9, -1e9], zs: [-1e9, -1e9, -1e9] }, mxF = { rup: 0, tz: 0, zx: 0 };
    const hv = { n: 0, until: -1 }, xuan = team.indexOf('xuanling'), vow = { next: 0, wind: 0 }, lock = { n: 1 }, LOCK = SQ.qingxiao >= 2 ? 25 : 15, wce = {}, jing = team.indexOf('jingran'), ghost = { n: 25, on: 0, focus: 1 }, mist = { on: 0, o: -1 };
    const tn = { trail: 0, free: 0, strain: 0 }, film = { n: 0, o: -1 }, rust = new Set(SQ.hiyuki >= 3 ? ['*'] : []), words = new Set(), sun = team.map(() => ({ names: new Set(), v: 0, gift: 0 }));
    const inc = { v: 0, last: {}, fast: -1 }, incAt = [], hasJ = team.includes('jinhsi');
    let t = 0, cur = -1, pending = [], reacts = [], waiting = [], domain = null, start = 0, lastOutro = -1, rec = false;
    const len = steps.reduce((a, x) => a + x.t, 0);
    const W = (i, msg) => { if (rec) warn.set(i + msg, { i, msg }); };

    function closeLane(k, at) { const o = open.get(k); if (o) { o.b = Math.min(o.b, at); open.delete(k); } }
    function put(b, owner, target, rk) {
      const key = b.id + '|' + owner + '|' + target, old = buffs.get(key), live = old && old.until > t + EPS;
      const st = Math.min(b.max || 1, (live ? old.st : 0) + (b.add || 1) * (b.n2 || 1));
      buffs.set(key, { b, owner, target, until: t + b.d, st, rk, ext: 0, t0: live ? old.t0 : t });
      if (b.hide || !Object.keys(b.mods).length) return;
      const o = open.get(key);
      const info = q => { if (!q.st || st >= q.st) Object.assign(q, { st, src: b, rk: rk || 1 }); }; if (o && live) { o.b = t + b.d; info(o); } else { const n = { n: b.n, owner, target, a: t, b: t + b.d }; info(n); log.push(n); open.set(key, n); }
    }
    function give(b, owner, rk = 1) {
      if (b.w && cfg.gear[owner].weapon !== b.w) return;
      if (b.byEr) { const [k, over, per, cap] = b.byEr; b = { ...b, mods: { [k]: Math.max(0, Math.min(cap, (mods(owner, t).er - over) * per)), ...(b.plus || {}) } }; }
      if (b.afterMax) { const o = buffs.get(b.afterMax + '|' + owner + '|' + owner); if (!o || o.until <= t + EPS || o.st < (o.b.max || 1)) return; }
      if (b.unless) { const o = buffs.get(b.unless + '|' + owner + '|' + owner); if (o && o.until > t + EPS) return; }
      if (b.after) { const o = buffs.get(b.after + '|' + owner + '|' + owner); if (!o || o.until <= t + EPS) return; }
      if (b.all) { if (b.all.some(id => { const o = buffs.get(id + '|' + owner + '|' + owner); return !o || o.until <= t + EPS; })) return; if (b.eat) b.all.forEach(id => buffs.delete(id + '|' + owner + '|' + owner)); } /* 几个效果同时持有才生效；eat：生效后清掉 */
      if (b.need) { const k = b.need + '|' + owner + '|' + owner, o = buffs.get(k); if (!o || o.until <= t + EPS || o.st < (o.b.max || 1)) return; buffs.delete(k); closeLane(k, t); }
      if (b.clear) b.clear.forEach(id => [owner, 'team'].forEach(tg => { const k = id + '|' + owner + '|' + tg; if (buffs.has(k)) { buffs.delete(k); closeLane(k, t); } })); /* 获得这个效果时移除另一个效果 */
      if (b.to === 'next') pending.push({ b, owner, rk }); else put(b, owner, b.to === 'team' ? 'team' : owner, rk);
    }
    function mods(i, at) {
      const m = { ...P[i].m };
      for (const x of buffs.values()) {
        if (x.until <= at + EPS || (x.target !== 'team' && x.target !== i) || (x.b.notSelf && x.owner === i)) continue;
        if (x.b.cond === 'on' && cur !== i || x.b.cond === 'off' && cur === i) continue;
        add(m, x.b.mods, x.st * x.rk); if (x.b.ramp) add(m, { [x.b.ramp[0]]: Math.min(x.b.ramp[2], x.b.ramp[1] * Math.max(0, at - x.t0)) });
      }
      /* 能响应同奏的角色：莉莉·斑白眠梦每层同奏增益加攻击（按游戏文本）；茜染怀想之花再加 15% 攻击 */
      if (CH[team[i]].resp && (m['fin@tz'] || m['atk@tz'] || m['atk@uni'])) { let n = 0; for (const x of buffs.values()) if (x.b.id === 'tongzou' && x.target === i && x.until > at + EPS) n = Math.max(n, x.st); m.fin = (m.fin || 0) + (m['fin@tz'] || 0) * Math.min(4, n); m.atk = (m.atk || 0) + (m['atk@tz'] || 0) * Math.min(4, n) + (m['atk@uni'] || 0); }
      if (MX?.boost) for (const id of team) { const q = MX.boost[id]?.team; if (q) add(m, q); } /* 矩阵强化共鸣者给全队的加成，按常驻算 */
      if (i === cur) for (let k = 0; k < team.length; k++) { const q = D.SETS[cfg.gear[k].set].coAtk; if (q && at - coT[k] <= 4) { add(m, { atk: q }); break; } } /* 高天共奏之曲：协同攻击后 4 秒内登场角色攻击提升 */
      const w = D.WEAPONS[cfg.gear[i].weapon];
      if (w.feather) add(m, { 'ty:skill': w.feather * feather[i].n * rank(i) });
      if (domain && domain.until > at + EPS) {
        let er = P[domain.o].m.er + .1; for (const x of buffs.values()) if (x.until > at + EPS && x.target === domain.o) er += (x.b.mods.er || 0) * x.st;
        if (domain.stage >= 1) add(m, { cr: Math.min(.125, er * .05) });
        if (domain.stage >= 2) add(m, { cd: Math.min(.25, er * .1) });
      }
      if (SQ.iuno >= 2) { const q = buffs.get('cangbai|' + i + '|' + i); if (q && q.until > at + EPS && q.st >= 10) m.dp = (m.dp || 0) + .4; }
      if (team[i] === 'augusta' && SQ.augusta >= 2) m.cd += Math.max(0, Math.min(1, (m.cr - 1) * 2)) + (SQ.augusta >= 6 ? Math.max(0, Math.min(.5, (m.cr - 1.5) * 2)) : 0);
      const ch = CH[team[i]], s5 = D.SETS[cfg.gear[i].set];
      if (hv.until > at) m.dr = (m.dr || 0) + .02 * hv.n;
      if (i === xuan && hv.until > at) m.dp = (m.dp || 0) + .1 * Math.min(3, hv.n) + .12 * Math.max(0, hv.n - 3);
      if (i === jing) { const H = stat(P[i], m, 'hp') / 1000; m.fatk = (m.fatk || 0) + (SQ.jingran >= 3 ? Math.min(2500, 50 * H) : Math.min(1800, 36 * H)); m['el:热熔'] = (m['el:热熔'] || 0) + Math.min(.75, .015 * H) + ghost.on * Math.min(.025, .0005 * H); }
      if (team.includes('sigrika') && cur === i) { const n = Math.min(6, words.size), x = .03 * n + (n >= 6 && team[i] === 'sigrika' ? .3 : 0); m['el:气动'] = (m['el:气动'] || 0) + x; m['ty:echo'] = (m['ty:echo'] || 0) + x; }
      if (team[i] === 'sigrika') m['ty:echo'] = (m['ty:echo'] || 0) + Math.max(0, Math.min(.5, (m.er - 1.25) * 2));
      if (team[i] === 'hiyuki' && rust.size) { m.cd += .4 + (SQ.hiyuki >= 6 && rust.size > 1 ? .4 : 0); m['dpst:ch'] = (m['dpst:ch'] || 0) + (rust.size > 2 ? .6 : .3); } else if (hiyuki && rust.size && team[cur] === 'hiyuki') m['dpst:ch'] = (m['dpst:ch'] || 0) + (rust.size > 2 ? .6 : .3);
      if (team[i] === 'aemeath') m.cd += fbm ? (SQ.aemeath >= 3 ? (st.fb.who.size ? .6 : 0) : .3 * Math.min(2, st.fb.who.size)) : strain ? 0 : SQ.aemeath >= 3 ? .6 : .2 * Math.min(3, tuners.length);
      if (m['atk@tbb']) m.atk = (m.atk || 0) + Math.min(.15, (m.tbb || 0) * m['atk@tbb']);
      if (team[i] === 'luuk' && tn.strain) m.dp = (m.dp || 0) + (SQ.luuk >= 2 ? Math.min(.6, m.tbb || 0) : Math.min(.3, (m.tbb || 0) * .5));
      if (ch.after) m.cd += Math.min(24, after[i].n) * .025 + Math.min(1, Math.max(0, after[i].n - 24) * .01);
      if (hunt.until > at + EPS) add(m, { atk: Math.min(.18, .06 * (1 + hunt.n)), 'el:热熔': fus >= 3 ? .2 : .1, 'res:热熔': Math.min(.09, .03 * fus) + (fus >= 3 ? .06 : 0) });
      if (ch.erAtk) { const E = ch.erAtk, hot = has2(E.buff, i, at), over = Math.max(0, (m.er - E.over) * 100); m.fatk = (m.fatk || 0) + (hot ? Math.min(E.max2, over * E.per2) : Math.min(E.max, over * E.per)); }
      if (s5.er250 && m.er >= 2.5) m.all = (m.all || 0) + s5.er250;
      if (ch.perEr && st.er.n > 0) m.all = (m.all || 0) + .3 + .1 * Math.min(3, Math.max(0, st.er.n - 3));
      if (m['dp@er'] && st.er.n > 0) m.dp = (m.dp || 0) + m['dp@er'];
      return m;
    }
    const has2 = (id, i, at) => { const b = buffs.get(id + '|' + i + '|' + i); return b && b.until > at + EPS; };
    const give0 = (id, b) => give(b, team.indexOf(id));
    const teamId = id => { for (const b of buffs.values()) if (b.b.id === id && b.until > t + EPS) return 1; return 0; };
    const teamHas = k => { for (const b of buffs.values()) if (b.b[k] && b.until > t + EPS) return 1; return 0; };
    const KEL = { fz: '衍射', er: '气动', fl: '导电', fb: '热熔', ch: '冷凝' };
    function twHit(h, kind, ty, el) {
      const at = h.at + start, id = team[h.i], e = KEL[kind] || el || '物理', z = h.z || {};
      let tz = 0; if (CH[id].resp) for (const x of buffs.values()) if (x.b.id === 'tongzou' && x.target === h.i && x.until > at - EPS) { tz = 1; break; }
      const r0 = (enemy.res[e] ?? 10) / 100, shred = z.res ? Math.max(0, z.res - (1 - r0)) : 0; /* 已经吃到的减抗 */
      TW.forEach((F, f) => {
        let r = (F.res[e] ?? 20) / 100; if (F.allRes && !(at - mxAt.neg <= 15 || at - mxAt.shift <= 30)) r += F.allRes; /* 有异常效应或谐度·偏移时解除 */
        let k = resMult(r - shred) / resMult(r0 - shred), fin = F.fin || 0;
        if (F.cd && kind === 'dmg' && z.crit) k *= (1 + z.cr * (z.cd + F.cd - 1)) / z.crit;
        if (F.tzEl && tz && e === F.tzEl.el && kind === 'dmg' && z.bonus) k *= (z.bonus + F.tzEl.v) / z.bonus;
        if (F.rup && kind === 'tune' && h.n !== '谐度破坏') fin += F.rup;
        if (F.introBasic && ty === 'basic' && kind === 'dmg' && at - twIn[h.i] <= 20) fin += F.introBasic;
        if (F.hvSelf && at - twHv[h.i] <= 30) fin += F.hvSelf;
        twT[f] += h.v * k * (1 + fin); });
    }
    function H(h, kind, ty, el) {
      hits.push(h); if (TW) twHit(h, kind, ty, el); if (!MX) return; const at = h.at + start, id = team[h.i], b = 1 + (MX.boost?.[id]?.fin || 0); let tz = 0;
      if (CH[id].resp) for (const x of buffs.values()) if (x.b.id === 'tongzou' && x.target === h.i && x.until > at - EPS) { tz = 1; break; }
      const v = h.v * b; mxT.none += v; const e = KEL[kind] || el || '物理'; mxEl[e] = (mxEl[e] || 0) + v; if (KEL[kind]) mxSt.v += v;
      if (tz) mxF.tz = 1; if (kind === 'tune' && h.n !== '谐度破坏' && !strain && !hack) mxF.rup += v;
      mxT.gen += v * (1.2 + (ty === 'skill' ? .2 : 0)); mxT.sp += v * (1 + (MX.sp || 0));
      mxT.neg += v * (1 + (at - mxAt.neg <= 30 ? .25 : 0) + (kind === 'fb' ? .8 : 0));
      mxT.base += v * (1 + (kind === 'dmg' && ty === 'echo' ? .65 : 0) + (at - mxAt.sh <= 2 ? .25 : 0) + (tz ? .25 : 0));
      mxT.tune += v * (1 + (at - mxAt.shift <= 30 ? .25 : 0) + (at - mxAt.zs[h.i] <= 30 ? .3 : 0));
    }
    /* 异常伤害：算在最后叠层的人头上 */
    function statusHit(k, at, n, who) {
      const S = ST[k], m = mods(who, at), deep = 1 + (m['dpst:' + k] || 0) + (ENV?.negDeep ? ENV.negDeep : 0), res = resMult((enemy.res[S.el] ?? 10) / 100 - (m['res:' + S.el] || 0)), df = defMult(90, enemy.lv, m.ignst, m.dr);
      if (rec) H({ i: who, n: k === 'fz' ? '光噪效应' : '风蚀效应', v: LV90 * S.mv(n) / 1e4 * deep * res * df, at: at - start, step: -1, z: {} }, k);
    }
    const capAdd = k => k === 'fz' ? (teamHas('capUp') || teamHas('capUp2') ? 3 : 0) : 3 * (teamHas('capUp') + teamHas('capUp2') + (k === 'er' ? teamHas('capUp3') + teamHas('capUp4') : 0));
    /* 导电漂泊者的电髓：附加异常效应后换成全伤害加深 */
    function marrow(who) { if (SQ.suisui >= 2 && teamHas('capUp2')) put({ id: 'chunxiao', n: '穗穗·2 链', to: 'self', d: 30, mods: { cd: .5 } }, team.indexOf('suisui'), who, 1);
      for (const [k, b] of buffs) if (b.b.id === 'diansui' && b.target === who && b.until > t + EPS) { buffs.delete(k); put({ id: 'diansui2', n: '电髓·全伤害加深', to: 'self', d: 14, leave: 1, mods: { dp: .25 } }, b.owner, who, 1); } }
    /* 电磁效应：每 3 秒结算一次并减半；溢出的层数变成电磁爆发，加进下一次结算。心在电磁模态时不减层，爆发转成她的霆心域 */
    function flareHit(at, who, mv, name) {
      const m = mods(who, at); mv *= (1 + (m['dpst:fl'] || 0)) * (hsin >= 0 && SQ.hsin >= 6 ? 2.04 : 1); if (rec) H({ i: who, n: name, v: LV90 * mv / 1e4 * resMult((enemy.res.导电 ?? 10) / 100 - (m['res:导电'] || 0)) * defMult(90, enemy.lv, m.ignst, m.dr), at: at - start, step: -1, z: {} }, 'fl');
    }
    function fbHit(who, mv, name) {
      const m = mods(who, t), cr = aem >= 0 && fbm && SQ.aemeath >= 6 ? 2.4 : 1;
      if (rec) H({ i: who, n: name, v: cr * LV90 * mv / 1e4 * (1 + (m['dpst:fb'] || 0)) * resMult((enemy.res.热熔 ?? 10) / 100 - (m['res:热熔'] || 0)) * defMult(90, enemy.lv, m.ignst, m.dr), at: t - start, step: -1, z: {} }, 'fb');
    }
    /* 聚爆效应：叠满层数上限时爆炸并清空；每次附加给爱弥斯 1 层聚爆轨迹 */
    function fusion(n, who) {
      const s = st.fb, cap = 10 + capAdd('fz'); s.o = who; s.who.add(who); s.trail = Math.min(SQ.aemeath >= 6 ? 60 : 30, s.trail + 1);
      if (SQ.denia >= 2 && team[who] !== 'denia' || team[who] === 'denia' && SQ.denia >= 2) put({ id: 'dnfb2', n: '达妮娅·2 链', to: 'self', d: 15, mods: { 'el:热熔': .5 } }, team.indexOf('denia'), who, 1);
      team.forEach((_, k) => { const w = D.WEAPONS[cfg.gear[k].weapon].onShiftTeam; if (w && has2('aixing', k, t)) put(w, k, who, rank(k)); });
      s.n = Math.min(cap, s.n + n); if (s.n >= cap) { fbHit(who, ST.fb.mv(cap), '聚爆效应'); s.n = 0; }
    }
    function flare(n, who, at) {
      const s = st.fl, cap = 10 + capAdd('fl'); if (s.n <= 0) s.next = at + 3; const over = Math.max(0, s.n + n - cap); s.n = Math.min(cap, s.n + n); s.o = who;
      if (hsin >= 0) { s.heart = Math.min(100, s.heart + over); s.who.add(who); put({ id: 'chengchao2', n: '承潮·电磁', to: 'self', d: 60, max: 2, mods: { 'el:导电': .25 } }, hsin, hsin, 1); buffs.get('chengchao2|' + hsin + '|' + hsin).st = Math.min(2, s.who.size); } else s.rage = Math.min(cap, s.rage + over);
    }
    function inflict(k, n, who, at) {
      const s = st[k], g = cfg.gear[who], fireAdd = on => { (D.WEAPONS[g.weapon].on?.[on] || []).forEach(b => give(b, who, rank(who))); (D.SETS[g.set].on?.[on] || []).forEach(b => give(b, who)); const es = D.ECHOES[g.echo].self; if (es?.on.includes(on)) give(es.b, who); };
      mxAt.neg = at; fireAdd(k + 'Add'); thread(who); marrow(who); if (k === 'fl') return flare(n, who, at); if (k === 'fb') return fusion(n, who);
      if (k === 'fz' && zani >= 0) { statusHit('fz', at, n, who); blaze.ember = Math.min(60, blaze.ember + n); blaze.v = Math.min(blaze.max, blaze.v + 5 * n); return; }
      if (s.n <= 0) s.next = at + 3; s.n = Math.min(ST[k].cap + capAdd(k), s.n + n); s.o = who; if (k === 'er') s.until = at + 15;
    }
    /* 霜渐效应：绯雪在队时变成霜冻，每次附加都按层数上限结算；洛瑟菈的胶卷会跟着多附加 2 次 */
    function frost(n, who, dt, chain) {
      const g = cfg.gear[who], on = D.WEAPONS[g.weapon].on?.chAdd || [], so = D.SETS[g.set].on?.chAdd || [];
      mxAt.neg = t; on.forEach(b => give(b, who, rank(who))); so.forEach(b => give(b, who)); thread(who); marrow(who);
      if (!hiyuki) return; rust.add(team[who]); const self = team[who] === 'hiyuki', mv = CHAFE[teamHas('capUp') || teamHas('capUp2') ? 13 : 10];
      const last = SQ.hiyuki >= 6 && rust.size > 2 ? 1.25 : 1, one = v => { const m = mods(who, t); if (rec) H({ i: who, n: '霜冻效应', v: last * LV90 * v / 1e4 * (1 + (m['dpst:ch'] || 0)) * resMult((enemy.res.冷凝 ?? 10) / 100 - (m['res:冷凝'] || 0)) * defMult(90, enemy.lv, m.ignst, m.dr), at: t - start, step: -1, z: {} }, 'ch'); };
      for (let k = 0; k < n; k++) { one(mv); if ((self || SQ.hiyuki >= 6) && rust.size > 1) one(SQ.hiyuki >= 3 ? 59976 : 10200); }
      if (!chain && film.n > 0 && who !== film.o) { const q = Math.min(film.n, n, 1 + Math.floor(dt / .5)); film.n -= q; if (q) frost(2 * q, film.o, 0, 1); }
    }
    /* 谐度伤害：只看等级、谐度破坏增幅、敌人类型、抗性和防御，不暴击 */
    function tuneHit(i, el, mv, name, k = 1) {
      if (team[i] === 'aemeath' && SQ.aemeath >= 6 && name !== '谐度破坏') k *= 2.4; /* 80% 暴击、275% 暴伤 */
      if (hack && team.includes('lucy') && !name.startsWith('欺骗程式')) k *= 1.5; /* 露西的骇破队实测平均两轮打 3 次谐度破坏 */
      const m = mods(i, t), v = TUNE90 * mv / 100 * k * BOSS * (1 + (m.tbb || 0)) * resMult((enemy.res[el] ?? 10) / 100 - (m['res:' + el] || 0)) * defMult(90, enemy.lv, m.ign, m.dr);
      if (name !== '谐度破坏' && !strain && !hack) mxAt.rup[i] = t; /* +30% 只认震谐伤害（玩家实测：露西丽贝卡队吃不到） */ if (rec) H({ i, n: name, v, at: t - start, step: -1, z: {} }, 'tune', undefined, el);
    }
    function mark(k) { const c = CH[team[k]]; if (!c.mark) return; const er = mods(k, t).er - 1; put({ ...c.mark, d: SQ.mornye >= 1 ? 20 : c.mark.d, mods: { all: Math.max(0, Math.min(.4, er * .25)), ...(SQ.mornye >= 2 ? { cd: Math.max(0, Math.min(.32, er * .2)) } : {}) } }, k, 'team', 1); }
    function tuneBreak(i) {
      team.forEach((_, k) => (D.WEAPONS[cfg.gear[k].weapon].on?.teamTune || []).forEach(b => give(b, k, rank(k))));
      tuneHit(i, '物理', 1600, '谐度破坏'); if (!shifters) return;
      if (hack) { team.forEach((id, k) => { const c = CH[id]; if (c.hack) tuneHit(k, c.el, c.tune.m, c.tune.n); }); } else if (strain) { const first = !tn.strain; tn.strain = Math.min(1 + tuners.length, team.includes('qingxiao') ? 3 : 2); lock.n = Math.min(LOCK, lock.n + (first ? 4 : 2)); } else team.forEach((id, k) => { const r = CH[id].tune; if (r && !CH[id].hack) { tuneHit(k, CH[id].el, r.m, r.n); tn.trail = Math.min(30, tn.trail + 10); } });
      team.forEach((id, k) => mark(k));
      shifted();
    }
    const shifted = who => team.forEach((id, k) => { (CH[id].onShift || []).forEach(b => give(b, k)); const w = D.WEAPONS[cfg.gear[k].weapon].onShiftTeam; if (w && who !== undefined && w.k === shiftK(who)) put(w, k, who, rank(k)); });
    /* 千咲：附加或造成异常效应的队友得到虚湮之线；昙切叠满后队友再得全伤害 */
    function thread(who) {
      team.forEach((_, k) => { const b = D.WEAPONS[cfg.gear[k].weapon].onStatus; if (b) { const q = buffs.get(b.need + '|' + k + '|' + k); if (q && q.until > t + EPS && q.st >= 3) put(b.buff, k, who, rank(k)); }
        const c = CH[team[k]].thread; if (c && k !== who && teamHas("capUp")) put(c, k, who, 1); });
    }
    /* 虚湮效应：每层降低目标 2% 防御，默认 3 层，千咲延奏后 6 层 */
    function havoc(n, who) {
      const g = cfg.gear[who]; (D.WEAPONS[g.weapon].on?.hvAdd || []).forEach(b => give(b, who, rank(who))); (D.SETS[g.set].on?.hvAdd || []).forEach(b => give(b, who));
      mxAt.neg = t; twHv[who] = t; rust.add(team[who]); hv.n = Math.min(3 + (teamHas('capUp') ? 3 : 0) + (teamHas('capUp5') ? 3 : 0), (hv.until > t ? hv.n : 0) + n); hv.until = t + 15; thread(who); marrow(who);
      if (xuan >= 0) { const c = CH.xuanling; if (who !== xuan && teamId('ygong0')) put({ id: 'ygong2', n: '移宫换羽', to: 'self', d: 20, mods: { 'dpel:湮灭': .2 } }, xuan, who, 1); if (t >= vow.next - EPS) { vow.next = t + 1; put(c.vow, xuan, xuan, 1); vow.wind = Math.min(6, vow.wind + 1); } }
    }
    /* 虚无绞痕：目标受击时每 2 秒附加一层虚湮效应 */
    function bane() { if (snare.until < t - EPS || t < snare.next - EPS) return; snare.next = t + (SQ.chisa >= 4 ? 1 : 2); havoc(1, snare.o); }
    /* 护盾：每次获得护盾触发套装、武器和满月领域 */
    function shield(i, n) {
      mxAt.sh = t;
      if (jing >= 0) { ghost.n = Math.min(50, ghost.n + (i === jing ? n : 2 * n + (ghost.focus ? 15 : 0))); if (i !== jing) ghost.focus = 0; }
      const g = cfg.gear[i], w = D.WEAPONS[g.weapon].on?.shield || [], s = D.SETS[g.set].on?.shield || [];
      w.forEach(b => give({ ...b, n2: n }, i, rank(i))); s.forEach(b => give({ ...b, n2: n }, i));
      for (const x of buffs.values()) if (x.b.moon && x.until > t + EPS) { put({ ...x.b.moon, n2: n }, i, i, 1); break; }
    }
    /* 任何人施放声骸技能时：同名只算一次的计数、息界同调之律、弗洛洛的强化攻击 */
    function teamEcho(who, name) {
      team.forEach((id, k) => { const c = CH[id], s = D.SETS[cfg.gear[k].set].teamEcho;
        if (c.fire && !tally[k].names.has(name)) { tally[k].names.add(name); tally[k].n = Math.min(40, tally[k].n + 8); }
        if (id === 'sigrika') { words.add(name); if (!sun[k].names.has(name)) { sun[k].names.add(name); sun[k].v = Math.min(60, sun[k].v + 10); } }
        if (s) { const q = buffs.get(s.id + '|' + k + '|team'), live = q && q.until > t + EPS; if (!live) chord[k].clear(); if (!chord[k].has(name) || (live && q.st >= 4)) { chord[k].add(name); put(s, k, 'team', 1); } }
        if (c.after && k !== who && after[k].on && after[k].on.until > t && !after[k].on.names.has(name) && after[k].on.left > 0) { after[k].on.names.add(name); hecate(k, c.after, t); } });
    }
    function hecate(k, A, at) { after[k].on.left--; dmg(k, A, sum(A.m), at, null, A.n, -1); after[k].n = Math.min(124, after[k].n + 1); (D.WEAPONS[cfg.gear[k].weapon].on?.echoDmg || []).forEach(b => give(b, k, rank(k))); }
    function statusRun(end) {
      for (const k of ['fz', 'er']) { const s = st[k];
        while (s.n > 0 && s.next <= end + EPS) { if (k === 'er' && s.until < s.next) { s.n = 0; break; } statusHit(k, s.next, s.n, s.o); if (k === 'fz' && !teamHas('hold')) s.n--; s.next += k === 'er' ? (teamHas('fast') ? 1.5 : 3) : (teamHas('slow') ? 4.5 : 3); } }
      const f = st.fl; while (f.n > 0 && f.next <= end + EPS) { flareHit(f.next, f.o, ST.fl.mv(f.n) + ST.fl.mv(f.rage), '电磁效应'); f.rage = 0; if (hsin < 0) f.n = Math.floor(f.n / 2); f.next += 3; }
    }
    const rank = i => 1 + .25 * ((cfg.gear[i].rank || 1) - 1);
    function dmg(i, a, mult, at, extra, name, step) {
      if (!mult) return 0;
      const c = CH[team[i]], m = mods(i, at), el = a.el || c.el; add(m, extra || {});
      const ty = a.ty || 'echo', base = stat(P[i], m, a.base || 'atk');
      const bonus = 1 + (m.all || 0) + (m['el:' + el] || 0) + (m['ty:' + ty] || 0) * (ty === 'basic' && team[i] === 'rebecca' && SQ.rebecca >= 6 ? 1.4 : 1) + (a.coord ? m.co || 0 : 0); if (a.coord) coT[i] = at;
      const deep = 1 + (m.dp || 0) + (m['dpel:' + el] || 0) + (m['dpty:' + ty] || 0) + (a.st ? m['dpst:' + a.st] || 0 : 0) + (a.coord ? m.dpco || 0 : 0) + (ENV?.negDeep && at - mxAt.neg <= 15 ? ENV.negDeep : 0);
      const cr = a.crit ? 1 : Math.max(0, Math.min(1, m.cr + (m['crty:' + ty] || 0))), crit = 1 + cr * (m.cd + (m['cdty:' + ty] || 0) - 1);
      const res = resMult((enemy.res[el] ?? 10) / 100 - (m['res:' + el] || 0) - (m['rest:' + ty] || 0)), df = defMult(90, enemy.lv, (m.ign || 0) + (m['ign:' + ty] || 0), m.dr);
      const v = base * mult / 100 * bonus * deep * crit * res * df * (1 + (m.fin || 0) + (m['fin:' + ty] || 0)) * (tn.strain && c.tune && !c.hack ? 1 + tn.strain * (m.tbb || 0) * .12 : 1);
      if (rec) H({ i, n: name, v, at: at - start, step, z: { base, mult, bonus, deep, crit, res, df, cr, cd: m.cd } }, 'dmg', ty, el);
      return v;
    }
    const GIFT = i => ({ dp: (SQ.sigrika >= 6 ? .45 : .3) * sun[i].gift, ign: SQ.sigrika >= 6 ? .075 * sun[i].gift : 0 });
    const has = (id, i) => { const b = buffs.get(id + '|' + i + '|' + i); return b && b.until > t + EPS; };
    function incense(el, coord, at) {
      if (!hasJ) return; const k = el + (coord ? 'c' : ''), gap = at < inc.fast - EPS ? 1 : 3;
      if (inc.last[k] === undefined || at - inc.last[k] >= gap - EPS) { inc.last[k] = at; inc.v = Math.min(50, inc.v + (coord ? 2 : 1)); }
    }
    function advance(dt, i, el, hitting) {
      const end = t + dt, ev = [];
      for (const e of effects) while (e.left > 0 && e.next <= end + EPS) { ev.push({ at: e.next, e }); e.next += e.k.gap || 1; e.left--; }
      if (hitting) for (let x = t; x < end - EPS; x += .5) ev.push({ at: x, el });
      ev.sort((a, b) => a.at - b.at);
      for (const x of ev) {
        if (!x.e) { incense(x.el, 0, x.at); continue; }
        const k = x.e.k; dmg(x.e.o, k, sum(k.m) * (k.hvMul && snare.until > x.at ? k.hvMul : 1), x.at, k.mods || null, k.n, -1); if (k.ty === 'echo') (D.WEAPONS[cfg.gear[x.e.o].weapon].on?.echoDmg || []).forEach(b => give(b, x.e.o, rank(x.e.o))); const ke = k.el || CH[team[x.e.o]].el; if (k.er) inflict('er', k.er, x.e.o, x.at); if (k.fl) { const t0 = t; t = x.at; inflict('fl', k.fl, x.e.o, x.at); t = t0; } if (k.fb && fbm) { const t0 = t; t = x.at; inflict('fb', k.fb, x.e.o, x.at); t = t0; } if (k.ch) { const t0 = t; t = x.at; frost(k.ch, x.e.o, 0); t = t0; } incense(ke, 0, x.at); if (k.coord) incense(ke, 1, x.at); /* 协同攻击同时算属性伤害 */
      }
      statusRun(end); t = end; for (let q = effects.length; q--;) if (effects[q].left <= 0) effects.splice(q, 1);
    }

    for (let L = 0; L < LOOPS; L++) {
      rec = L === LOOPS - 1; if (rec) { start = t; }
      (L === 0 ? openSteps(cfg, steps) : steps).forEach((x, si) => { if (x._i !== undefined) si = x._i;
        const i = x.s, c = CH[team[i]], a = hiyuki && c.acts[x.a].chafe ? { ...c.acts[x.a], ...c.acts[x.a].chafe } : c.acts[x.a], g = cfg.gear[i], w = D.WEAPONS[g.weapon], set = D.SETS[g.set], ec = D.ECHOES[g.echo], rk = rank(i), tag = a.tag || [];
        const isIntro = tag.includes('intro'), isOutro = tag.includes('outro'); if (isIntro) twIn[i] = t; if (ENV?.on) { if (isIntro) (ENV.on.intro || []).forEach(b => give(b, i)); if (a.ty === 'skill') (ENV.on.skill || []).forEach(b => give(b, i)); }
        if (cur !== i) {
          for (const [k, b] of buffs) if (b.b.leave && b.target === cur) { closeLane(k, t); buffs.delete(k); }
          if (isIntro && lastOutro !== cur) W(si, '变奏要接在上一名角色的延奏之后');
          for (const [k, b] of buffs) if (b.b.back && b.owner === i) { closeLane(k, t); buffs.delete(k); }
          for (let q = effects.length; q--;) if (effects[q].k.back && effects[q].o === i) effects.splice(q, 1);
          if (after[i].on) after[i].on = null;
          cur = i; for (const p of pending) if (p.owner !== i) put(p.b.forId?.[team[i]] ? { ...p.b, ramp: null, mods: p.b.forId[team[i]] } : p.b.ifShift && (p.b.zx ? !strain && !fbm : strain) && CH[team[i]].shifts ? { ...p.b, mods: p.b.ifShift } : p.b, p.owner, i, p.rk); pending = [];
          cam.forEach((c, k) => { if (k !== i) c.on = 0; });
          for (const w of waiting) if (w.o !== i) reacts.push({ ...w, who: i, until: t + w.k.d, left: w.k.count, next: t, hit: 0 }); waiting = [];
        } else if (isIntro && steps.length > 1) W(si, '变奏只能在换人登场时触发');
        lastOutro = isOutro ? i : -1;
        /* 冷却检查 */
        const cd = a.echo ? ec.cd : a.cd;
        if (cd) { const k = i + x.a, q = (cds[k] || []).filter(y => y > t - cd + EPS); if (q.length >= (a.charge || 1)) W(si, `冷却还差 ${(q[0] + cd - t).toFixed(1)} 秒`); q.push(t); cds[k] = q; }
        if (a.seq && (SQ[team[i]] || 0) < a.seq) W(si, `需要 ${a.seq} 链`);
        if (a.needCon && con[i] < 99.5) W(si, `协奏能量只有 ${Math.floor(con[i])}，需要 100`);
        /* 协奏能量：同奏（今汐）优先消耗，否则需要 100 点 */
        if (isOutro) { if (uniOn[i] > t - EPS) uniOn[i] = -1; else if (c.acts.e4?.unison && uni.on) uni.on = 0; else { if (con[i] < 99.5) W(si, `协奏能量只有 ${Math.floor(con[i])}，需要 100`); con[i] = 0; } }
        /* 1 施放时触发的增益 */
        const bas0 = a.ty === 'basic';
        const fire = on => { (w.on && w.on[on] || []).forEach(b => (!b.k || b.k === shiftK(i)) && give(b, i, rk)); (set.on && set.on[on] || []).forEach(b => give(b, i)); if (ec.self?.on.includes(on)) give(ec.self.b, i); };
        const extend = on => { for (const b of buffs.values()) if (b.owner === i && b.b.ext && b.b.ext.on === on && b.until > t + EPS && b.ext < b.b.ext.n) { b.until += b.b.ext.d; b.ext++; const o = open.get(b.b.id + '|' + i + '|' + i); if (o) o.b = b.until; } };
        const drop = id => { const k = id + '|' + i + '|' + i; buffs.delete(k); closeLane(k, t); };
        if (a.drop) drop(a.drop);
        if (a.buffIf && has(a.buffIf[0], i)) give(a.buffIf[1], i);
        if (a.echoNames) for (let q = 1; q <= a.echoNames; q++) { teamEcho(i, a.n + q); fire('echoCast'); }
        if (a.field) fire('field');
        if (a.uni && hsin !== i) uniOn[i] = t + 5 + x.t; /* 心在电磁模态时没有同奏 */
        if (a.resp) team.forEach((id, k) => { if (CH[id].resp) put({ id: 'tongzou', n: '同奏增益', to: 'self', d: 30, max: (team.includes('hsin') ? 3 : 2) + (SQ.hsin >= 6 ? 1 : 0), add: a.resp + (SQ.hsin >= 6 ? 1 : 0), mods: { fin: SQ.suoming >= 6 ? .045 : .03 } }, 0, k, 1); });
        /* 莉莉登场时移除【摇篮的安魂语】和【梦芳】（官方文本）；不移除的话层数会跨循环一直叠满 4 层 */
        if (isIntro && team[i] === 'lily') for (const [k, b] of buffs) if (b.b.id === 'mengfang' || b.b.id === 'yaolan') { closeLane(k, t); buffs.delete(k); }
        if (isIntro && team[i] !== 'lily' && teamId('yaolan')) give0('lily', { id: 'mengfang', n: '梦芳', to: 'team', d: 25, max: 4, add: SQ.lily >= 1 ? 2 : 1, byEr: ['atk', 1.9, .1, .07], plus: SQ.lily >= 2 ? { cr: .02, cd: .06 } : 0, mods: { atk: 0 } });
        if (a.withHsin && hsin >= 0) { put(a.withHsin, i, i, 1); put(a.withHsin, i, hsin, 1); }
        /* 卜灵的雷法：阵法期间每有一名队友变奏登场就升一档，加共鸣技能伤害 */
        if (isIntro && leifa.until > t + EPS) { leifa.n = Math.min(2, leifa.n + 1); put({ id: 'leifa', n: '雷法·共鸣技能加成', to: 'team', cond: 'on', d: leifa.until - t, mods: { 'ty:skill': leifa.n > 1 ? (SQ.buling >= 6 ? .5 : .25) : .1 } }, 0, 'team', 1); }
        if (a.leifa) { leifa.until = t + a.leifa; leifa.n = 0; for (const [k, b] of buffs) if (b.b.id === 'leifa') { closeLane(k, t); buffs.delete(k); } }
        if (a.hackHit) tuneHit(i, c.el, a.hackHit, '欺骗程式·运动失能');
        if (a.resp) fire('resp');
        if (a.uni && hsin !== i || a.unison || a.resp) { fire('unison'); if (teamId('anhun')) put({ id: 'anhun2', n: '安魂·攻击', to: 'self', d: 30, mods: { atk: .16 } }, i, i, 1); } if (a.lowCon) { fire('lowCon'); uniOn[i] = -1; }
        if (a.ghost) { ghost.on = ghost.n; ghost.n = 0; } if (isOutro && i === jing) { ghost.on = 0; ghost.focus = 1; }
        if (isOutro && mist.on && mist.o !== i) { mist.on = 0; const er = mods(mist.o, t).er; pending.push({ b: { id: 'yanlan', n: '烟岚', to: 'next', d: 14, leave: 1, hide: 1, mods: {}, atk: Math.max(0, Math.min(.5, (er - 2) / 1.2)) }, owner: mist.o === i ? -1 : mist.o, rk: 1 }); }
        if (a.mist) { mist.on = 1; mist.o = i; }
        if (a.eatStatus) { for (const x of buffs.values()) if (x.b.id === 'yanlan' && x.target === i && x.until > t + EPS) { put({ id: 'yanlan2', n: '烟岚·攻击', to: 'self', d: 6, leave: 1, mods: { atk: x.b.atk } }, x.owner, i, 1); break; }
          marrow(i); if (a.eatStatus === 'hv' && hv.n > 0) { hv.n--; if (teamHas('capUp2')) give({ id: 'shanhe2', n: '山河水境·湮灭', to: 'self', d: 30, mods: { ign: .06, 'res:湮灭': .12 } }, i); if (vow.wind >= 6 && i === xuan) { vow.wind = 0; havoc(6, i); } } }
        if (a.lockAdd) lock.n = Math.min(LOCK, lock.n + a.lockAdd);
        if (a.shift && c.hack) { if (hack) { mxAt.shift = t; /* 骇破·偏移也算谐度·偏移 */ fire('hack'); const rb = team.indexOf('rebecca'); if (rb >= 0) team.forEach((id, k) => { if (id === 'rebecca' || id === 'lucy') put({ id: 'lbk2', n: '丽贝卡·谐度增幅', to: 'self', d: 30, mods: { tbb: .3 } }, rb, k, 1); }); /* 露西和丽贝卡都吃 */ const q = buffs.get('fanzhi|' + team.indexOf('lucy') + '|team'); if (q && q.until > t + EPS && team[i] !== 'lucy') put({ id: 'fanzhi2', n: '反制程序', to: 'self', d: 14, leave: 1, mods: { dp: .2 } }, q.owner, i, 1); } } else if (a.shift && fbOwn(team[i])) { if (team[i] === 'aemeath') inflict('fb', a.shift, i, t); } else if (a.shift) { mxAt.shift = t; if (!strain) { mxAt.zs[i] = t; mxF.zx = 1; } fire('shift'); if (bas0) for (let q = 0; q < a.shift; q++) fire('shiftBasic'); shifted(i); }
        if (a.film) { film.n = Math.min(10, film.n + a.film); film.o = i; }
        if (a.echo || a.echoCast) { teamEcho(i, a.echo ? g.echo : a.n); fire('echoCast'); (c.onEcho || []).forEach(b => give(b, i)); if (c.echoCe) con[i] = Math.min(100, con[i] + c.echoCe); }
        if (a.needHunt) { if (!(hunt.o === i && hunt.until > t && hunt.n >= 2)) W(si, '追猎还没叠满，这里会是普通变奏'); hunt.until = -1; } else if (isIntro && hunt.until > t + EPS) hunt.n++;
        if (a.hunt) Object.assign(hunt, { until: t + a.hunt, n: 0, o: i });
        if (a.blazeMax) { blaze.max = a.blazeMax; blaze.refilled = 0; } if (a.blaze) blaze.v = Math.min(blaze.max, blaze.v + a.blaze);
        /* 赞妮 6 链：灼焰形态中【焰光】低于 70 点时立即回复 70 点，每次灼焰形态 1 次 */
        if (a.refill && !blaze.refilled && blaze.max > 100 && blaze.v < a.refill) { blaze.v = Math.min(blaze.max, blaze.v + a.refill); blaze.refilled = 1; }
        const many = (on, n) => { for (let k = 0; k < n; k++) fire(on); };
        const isCast = tag.includes('cast') || tag.includes('lib'), bas = (a.ty === 'basic' || a.bc) && !isCast, hvy = a.ty === 'heavy' && !a.bc && !isCast;
        if (team[i] === 'mornye' && SQ.mornye >= 1 && tag.includes('cast')) mark(i);
        if (w.ce && tag.includes(w.ce[0]) && t >= (wce[i] ?? -99) + 20 - EPS) { wce[i] = t; con[i] = Math.min(100, con[i] + w.ce[1] * rk); }
        tag.forEach(fire); if (a.skillHeal) fire('skillHeal'); if (bas || hvy) many('basicHeavy', a.uses || 1); if (bas) fire('basicCast'); if (hvy) fire('heavyCast');
        if (tag.includes('cast')) { (c.onCast || []).forEach(b => give(b, i)); extend('cast'); }
        if (a.critAtk) { const m = mods(i, t); give({ ...a.critAtk, mods: { fatk: Math.round(Math.max(0, Math.min(200, (m.cr - .5) * 1000))) } }, i); }
        if (a.critCd) { const m = mods(i, t); give({ ...a.critCd, mods: { cd: Math.max(0, Math.min(.3, (Math.min(1, m.cr) - .5) * 2)) } }, i); }
        if (isIntro) { for (const x of buffs.values()) if (x.b.realm && x.until > t + EPS) shield(i, 1); if (ec.introHit) dmg(i, { ...ec, ty: 'echo' }, ec.introHit, t, null, g.echo + '（变奏）', -2 - si); }
        if (a.snare) { snare.o = i; snare.until = t + a.snare; }
        if (a.react) (a.react.next ? waiting : reacts).push({ k: a.react, o: i, who: -1, until: t + a.react.d, left: a.react.count, next: t, hit: 0 });
        if (a.bloom) { if (con[i] < 99.5) W(si, `协奏能量只有 ${Math.floor(con[i])}，放一日花需要 100`); }
        (a.buff || []).forEach(b => give(b.withMornye && team.includes('mornye') ? { ...b, mods: b.withMornye } : b, i)); if (a.gift && c.giftBuff) give(c.giftBuff, i);
        if (a.fastInc) inc.fast = t + a.fastInc;
        if (isOutro && ec.onOutro) { const b = buffs.get(ec.onOutro.need + '|' + i + '|' + i); if (b && b.until > t + EPS) { pending.push({ b: ec.onOutro.buff, owner: i, rk: 1 }); } }
        if (isIntro && domain && domain.until > t + EPS) { if (a.endDomain) { if (domain.stage < 2) W(si, '星域还没进入解限阶段，这里会是启迪'); } else domain.stage = Math.min(2, domain.stage + 1); }
        else if (a.endDomain) W(si, '没有星域，这里会是启迪');
        if (a.echo) (ec.buff || []).forEach(b => give(b, i));
        const ft = feather[i]; if (w.feather) { if (ft.n >= 14 && t >= ft.clear - EPS) ft.n = 0; if (tag.includes('cast')) bump(ft, 5); }
        /* 2 伤害 */
        let runeK = 1, runeD = 0, mult = a.echo ? sum(ec.m) : sum(a.m), extra = { ...(a.mods || {}) }, src = a.echo ? ec : a;
        if (a.perInc) { const n = cfg.inc === 'full' ? 50 : inc.v; mult += a.perInc * n; if (rec) incAt.push(n); inc.v = 0; }
        if (a.perFlame) add(extra, a.perFlame, flame[i]);
        if (a.needFlame) { if (flame[i] < a.needFlame) W(si, `离火只有 ${flame[i]} 层，需要 4 层`); flame[i] = 0; }
        if (team[i] === 'hsin' && x.a === 'lib' && SQ.hsin >= 3 && hsin < 0) add(extra, { cd: .5 }); /* 20% ＋ 2 层同奏增益 */
        if (a.useBuff) { const k = a.useBuff.id + '|' + i + '|' + i, b = buffs.get(k); if (b && b.until > t + EPS) { add(extra, a.useBuff.mods); buffs.delete(k); } }
        const lit = k => k === 'fz' ? st.fz.n > 0 || blaze.ember > 0 : st.er.n > 0;
        if (a.ember) { blaze.ember = Math.min(60, blaze.ember + a.ember); fire('fzAdd'); }
        if (a.ifBuff && has(a.ifBuff.id, i) && (!a.ifBuff.fz || lit('fz'))) add(extra, a.ifBuff.mods);
        if (a.echo && ec.fzMul && lit('fz')) mult *= ec.fzMul;
        if (a.useBlaze) { const [fix, cap, per] = a.useBlaze, left = Math.max(0, blaze.v - fix), nb = Math.min(cap, left); if (nb < cap && !(a.refill && blaze.refilled)) W(si, `炽光只有 ${Math.floor(blaze.v)} 点，夜袭吃不满`); /* 6 链回复的 70 点打第三轮时本来就吃不满，不算问题 */ mult += nb * per; blaze.v = Math.max(0, left - nb); } if (a.mulAfter) mult *= a.mulAfter;
        if (a.useEmber) { mult *= 1 + a.useEmber * blaze.ember; }
        if (a.perErDp) add(extra, { dp: a.perErDp * Math.min(5, st.er.n) });
        if (a.mulIf && has(a.mulIf[0], i)) mult *= a.mulIf[1]; if (a.mulIf2 && has(a.mulIf2[0], i)) mult *= a.mulIf2[1];
        if (a.perAfter) mult += a.perAfter * Math.min(24, after[i].n);
        if (a.perFire) mult *= 1 + .015 * tally[i].n;
        if (a.st) thread(i);
        if (a.vow) { const b = buffs.get('yushi|' + i + '|' + i); if (b && b.until > t + EPS) add(extra, { cd: .25 * b.st }); }
        if (a.locked) add(extra, { dp: .02 * lock.n + .05 * Math.min(7, lock.n) });
        if (a.hpMul) mult += a.hpMul * Math.max(0, Math.min(25, stat(P[i], mods(i, t), 'hp') / 1000 - 25));
        if (a.rune) { const s = sun[i]; if (s.v >= 30) { s.v -= 30; s.gift = Math.min(SQ.sigrika >= 3 ? 4 : 2, s.gift + 1); src = a; runeK = 1.5; } else { runeD = .15 * Math.floor(s.v / 10); s.v = 0; } }
        if (a.rune || a.gifted) add(extra, GIFT(i));
        if (a.gifted && !(SQ.sigrika >= 3)) sun[i].gift = 0;
        if (a.erCrit) { const m = mods(i, t), o = Math.max(0, m.er - 1); add(extra, { cr: Math.min(.8, o * .5), cd: Math.min(1.6, o) }); }
        if (a.full3 && (fbm ? st.fb.who.size >= (SQ.aemeath >= 3 ? 1 : 2) : !strain && tuners.length >= 3)) add(extra, { dp: .25 });
        const cm = cam[i];
        if (a.pis) { const use = Math.min(cm.pis, a.pis); if (use && cm.on) mult *= (SQ.camellya >= 6 ? 3.5 : 1.5) + .05 * cm.lv; else if (use) cm.bud = Math.min(10, cm.bud + use / 10); cm.pis -= use; con[i] = Math.min(100, con[i] + use * .4); if (cm.on && cm.pis <= 0) cm.on = 0; }
        if (a.bloomExtra && cm.used) { mult += a.bloomExtra; cm.used = 0; }
        dmg(i, a.echo ? { ...ec, ty: 'echo' } : a, mult, t, extra, a.echo ? g.echo : a.n, si);
        for (const h of a.also || []) { if (h.need && !has(h.need, i)) continue; const x2 = { ...(h.mods || a.mods || {}) }; if (h.ifBuff && has(h.ifBuff.id, i)) add(x2, h.ifBuff.mods); if (h.rune) add(add(x2, GIFT(i)), { dp: runeD }); dmg(i, h, sum(h.m) * (h.rune ? runeK : 1) * (h.mulIf && has(h.mulIf[0], i) ? h.mulIf[1] : 1) * (h.perFire ? 1 + .015 * tally[i].n : 1), t, x2, h.n, -2 - si); for (const s of [w, set]) (s.on?.[h.ty + 'Dmg'] || []).forEach(b => give(b, i, s === w ? rk : 1)); }
        if (isOutro && set.outroHit) dmg(i, { ...set.outroHit, ty: 'outro' }, set.outroHit.m, t, null, set.outroHit.n, -2 - si);
        (a.post || []).forEach(b => give(b, i));
        if (mult > 0) { (set.on?.[(a.echo ? 'echo' : a.ty) + 'Dmg'] || []).forEach(b => give(b, i)); bane(); }
        if (a.shield || (c.shieldEach && mult > 0)) shield(i, a.shield || 1 + Math.floor(x.t / .5)); if (a.shieldAll) team.forEach((_, k) => shield(k, 1));
        if (a.afterAdd) after[i].n = Math.min(124, after[i].n + a.afterAdd);
        if (a.maestro) after[i].on = { until: t + a.maestro, left: 10, names: new Set() };
        if (a.fireEnd) tally[i] = { names: new Set(), n: 0 };
        if (isOutro && after[i].on) for (let q = 0; q < 2 && after[i].on.left > 0; q++) hecate(i, c.after, t);
        if (a.dropAfter) drop(a.dropAfter);
        if (a.useEmber) { blaze.ember = 0; blaze.max = 100; blaze.v = Math.min(100, blaze.v); }
        if (a.hv) havoc(a.hv === 'max' ? 6 : a.hv, i);
        if (a.ch) frost(a.ch, i, x.t);
        if (a.tune) tuneBreak(i);
        if (a.duet && !strain && !fbm) { for (let q = 0; q < a.duet; q++) tuneHit(i, c.el, 109.35, '光翼共奏·震谐追加', (1 + .04 * tn.trail) * (SQ.aemeath >= 2 ? 1 + .2 * Math.min(5, q) : 1)); if (a.eat) tn.trail = 0; }
        if (a.shiftDeep) team.forEach((id, k) => { if (k !== i && (fbm ? id === 'denia' : CH[id].shifts)) put(a.shiftDeep, i, k, 1); });
        if (a.sunEnd) sun[i] = { names: new Set(), v: 0, gift: SQ.sigrika >= 3 ? sun[i].gift : 0 };
        if (a.er) inflict('er', a.er, i, t); if (a.fb && fbm) inflict('fb', a.fb, i, t);
        if (a.fbBuff && fbm) put(a.fbBuff, i, 'team', 1);
        if (a.duet && fbm && aem === i) { const s = st.fb; fbHit(i, ST.fb.mv(10 + capAdd('fz')) * (1 + (SQ.aemeath >= 2 ? 4 : 2) + s.trail * (SQ.aemeath >= 2 ? .15 : .1)), '光翼共奏·引爆聚爆'); s.trail = SQ.aemeath >= 6 ? 10 : 0; } if (a.fl && !(team[i] === 'hsin' && hsin < 0)) inflict('fl', a.fl, i, t);
        if (a.heart && hsin === i && st.fl.heart > 0) { flareHit(t + x.t, i, (SQ.hsin >= 1 ? .42 : .35) * st.fl.heart * ST.fl.mv(st.fl.n), '霆心域引爆'); st.fl.heart = 0; }
        if (team[i] === 'hsin' && x.a === 'lib' && SQ.hsin >= 3 && hsin === i && st.fl.n > 0) flareHit(t, i, 15 * ST.fl.mv(st.fl.n), '万阙垂天·电磁引爆');
        if (a.convert) { const q = st.fz.n + st.fl.n + (hv.until > t ? hv.n : 0); st.fz.n = st.fl.n = st.fl.rage = hv.n = 0; if (q > 0) inflict('er', q, i, t); }
        if (a.fz) inflict('fz', a.fz, i, t); if (a.fzIf && has(a.fzIf[0], i)) inflict('fz', a.fzIf[1], i, t);
        if (mult > 0) { if (lit('fz')) { const fw = w.on?.fzHit; if (fw) fw.forEach(b => give(b.per ? { ...b, n2: 1 + Math.floor(x.t / b.per) } : { ...b, n2: a.uses || 1 }, i, rk)); if (Math.max(st.fz.n, blaze.ember) >= 10) (set.on?.fz10 || []).forEach(b => give(b, i)); } if (lit('er')) fire('erHit'); extend((a.echo ? 'echo' : a.ty) + 'Dmg'); }
        if (mult > 0) { const cnt = b => b.per ? { ...b, n2: 1 + Math.floor(x.t / b.per) } : b, on = q => (w.on?.[q] || []).forEach(b => give(cnt(b), i, rk)); on('anyDmg'); if (lit('fz') || lit('er') || st.fl.n > 0 || (hv.until > t && hv.n > 0) || rust.size) on('negDmg'); if (tn.strain) on('strainDmg'); }
        if (a.settle && st.er.n > 0) statusHit('er', t + x.t * .9, st.er.n, i); /* 三剑齐备时层数会被复制回来，所以不扣层 */
        if (a.clearEr) st.er.n = 0;
        if (a.cut) { const k = i + a.cut.a; if (cds[k]) cds[k] = cds[k].map(y => y - a.cut.s); }
        if (mult > 0) for (const r of reacts) { /* 队友出手触发的协同攻击 */
          if (r.k.once && r.who < 0 && tag.includes('cast') && t < r.until) dmg(r.o, r.k, r.k.once.cast, t, r.k.mods || null, r.k.n, -1); /* 每次施放只触发一次 */
          const rm = r.k.on[a.ty]; if (!rm || (r.who >= 0 && r.who !== i) || (r.k.others && r.o === i)) continue;
          for (let at = Math.max(t, r.next); at < Math.min(r.until, t + Math.max(x.t, .01)) - EPS && r.left > 0; at += r.k.gap) {
            dmg(r.o, r.k, rm, at, add(r.k.ramp ? { all: r.k.ramp * Math.min(r.k.rampMax, r.hit) } : {}, r.k.mods || {}), r.k.n, -1);
            const re = CH[team[r.o]].el; incense(re, 0, at); incense(re, 1, at); r.hit += rm > r.k.on.basic && r.k.on.basic ? 2 : 1; r.left--; r.next = at + r.k.gap; } }
        for (let q = reacts.length; q--;) if (reacts[q].left <= 0 || reacts[q].until <= t) reacts.splice(q, 1);
        if (mult > 0 && w.on && w.on[(a.echo ? 'echo' : a.ty) + 'Dmg']) w.on[(a.echo ? 'echo' : a.ty) + 'Dmg'].forEach(b => give(b.per ? { ...b, n2: 1 + Math.floor(x.t / b.per) } : b, i, rk));
        if (a.pistil) cm.pis = 100;
        if (a.bloom) { cm.lv = Math.floor(cm.bud); cm.bud = 0; cm.on = 1; cm.used = 1; }
        /* 3 施放后状态 */
        con[i] = Math.max(0, Math.min(100, con[i] + (a.ce || 0)));
        if (a.unison && t >= uni.next - EPS) { uni.on = 1; uni.next = t + a.unison; }
        if (a.flame) flame[i] = Math.min(4, flame[i] + a.flame);
        if (a.endDomain && domain) domain.until = t;
        if (a.domain) domain = { until: t + a.domain, o: i, stage: 0 };
        if (src.tick) { const old = effects.findIndex(e => e.k === src.tick && e.o === i); if (old >= 0) effects.splice(old, 1); effects.push({ k: src.tick, o: i, next: t + (src.tick.gap || 1), left: src.tick.count }); }
        if (w.feather && mult) bump(ft, Math.floor(x.t / .5));
        advance(x.t, i, a.echo ? ec.el || c.el : c.el, mult > 0);
      });
    }
    function bump(f, n) { const was = f.n; f.n = Math.min(14, f.n + n); if (was < 14 && f.n >= 14) f.clear = t + 12; }

    const total = hits.reduce((a, h) => a + h.v, 0), by = [0, 0, 0], acts = {};
    for (const h of hits) { by[h.i] += h.v; const k = h.i + h.n; (acts[k] ||= { i: h.i, n: h.n, v: 0, c: 0 }).v += h.v; acts[k].c++; }
    const lanes = {};
    if (!opt.lite) for (const o of log) { const a = Math.max(0, o.a - start), b = Math.min(len, o.b - start); if (b - a > .05) { const k = o.n + o.target; const q = lanes[k] ||= { n: o.n, target: o.target, owner: o.owner, seg: [], st: 0 }; q.seg.push([a, b]); if (o.st > q.st) { const z = o.src; Object.assign(q, { st: o.st, d: z.d, max: z.max || 1, leave: z.leave, cond: z.cond, ramp: z.ramp, mods: Object.fromEntries(Object.entries(z.mods).map(([m, v]) => [m, v * o.rk])) }); } } }
    const mx = MX ? { ...Object.fromEntries(Object.entries(mxT).map(([k, v]) => [k, len ? v / len : 0])), el: Object.fromEntries(Object.entries(mxEl).map(([k, v]) => [k, mxT.none ? v / mxT.none : 0])), st: mxT.none ? mxSt.v / mxT.none : 0, rup: mxT.none ? mxF.rup / mxT.none : 0, tz: mxF.tz, zx: mxF.zx, heal: team.some(id => ((D.ROLES || (typeof ROLES !== 'undefined' ? ROLES : { heal: [] })).heal || []).includes(id)) ? 1 : 0, shift: mxAt.shift > -1e8 ? 1 : 0 } : null;
    const tw = TW ? twT.map(v => len ? v / len : 0) : null;
    /* 玩家手动设定的实际轴长：比模拟的循环长时，按设定的秒数算 DPS */
    const realLen = Math.max(len, +cfg.minLen || 0);
    return { dps: realLen ? total / realLen : 0, total, len: realLen, simLen: len, by, hits, mx, tw, acts: Object.values(acts).sort((a, b) => b.v - a.v), lanes: Object.values(lanes), warn: [...warn.values()].sort((a, b) => a.i - b.i), inc: incAt,
      panel: P.map(p => ({ atk: stat(p, p.m, 'atk'), hp: stat(p, p.m, 'hp'), cr: p.m.cr, cd: p.m.cd, er: p.m.er, m: p.m })) };
  }

  /* 共鸣能量：按 WuwaLAB 的逐动作回能统计，每轮回能 × 共鸣效率 不够放大招时，按放得出的比例折算大招和只能在大招后打的动作 */
  const EN_EXTRA = 1.1; /* 闪避反击、受击、声骸技能等没逐段统计的回能，按 10% 估 */
  const EN_COST = { cartethyia: ['trans'], hiyuki: ['blade'] };
  const EN_DEP = { cartethyia: ['f1', 'f2', 'f35', 'f15', 'blade'], carlotta: ['knell', 'finale'], zani: ['end'], denia: ['lib2'], aemeath: ['finale'], encore: ['ramp', 'c14', 'rupt'], augusta: ['finish'] };
  const EN_GUESS = [0, 10, [.016, .016, .03], []]; /* WuwaLAB 没收录的角色：只按平均比例估回能，用来算分给队友的那一半，不检查他自己 */
  const actEnergy = (id, c, key) => { const E = D.ENERGY?.[id] || (D.ENERGY && EN_GUESS), a = c.acts[key]; if (!E || !a) return 0; const tag = a.tag || [];
    if ((EN_COST[id] || ['lib']).includes(key) || tag.includes('outro') || a.echo || ['wait', 'tb', 'echo', 'outro'].includes(key)) return 0;
    if (tag.includes('intro')) return E[1];
    const mv = sum(a.m) + (a.tick ? sum(a.tick.m) * (a.tick.count || 1) : 0); if (!mv) return 0;
    const hit = E[3].find(([x]) => Math.abs(x - mv) <= Math.max(3, mv * .03)); if (hit) return hit[1];
    return mv * E[2][a.ty === 'heavy' ? 1 : a.ty === 'skill' ? 2 : 0]; };
  /* 场下角色获得场上角色回能的 50%（不看场上角色的共鸣效率），再乘自己的共鸣效率 */
  function energy(cfg, R) {
    const C = cfg.team.map((id, i) => resolve(id, cfg.gear[i].seq || 0)), own = [0, 0, 0];
    cfg.steps.forEach(x => { const id = cfg.team[x.s], c = C[x.s]; if (x.a === 'wait') { const b = c.acts.basic || c.acts[Object.keys(c.acts).find(k => c.acts[k].ty === 'basic' && !(c.acts[k].tag || []).length)]; if (b && b.t > 0) own[x.s] += .5 * x.t * actEnergy(id, c, Object.keys(c.acts).find(k => c.acts[k] === b)) / b.t; /* 等冷却时大约一半时间在平 A */ } else if (c.acts[x.a]) own[x.s] += actEnergy(id, c, x.a); });
    for (let k = 0; k < 3; k++) own[k] *= EN_EXTRA;
    const all = own.reduce((a, b) => a + b, 0);
    return cfg.team.map((id, i) => { const E = D.ENERGY?.[id]; if (!E || !E[0]) return null; const c = C[i], cost = EN_COST[id] || ['lib'];
      let n = 0, at = -1; cfg.steps.forEach((x, si) => { if (x.s === i && cost.includes(x.a)) { n++; if (at < 0) at = si; } });
      if (!n) return null; const gen = own[i] + .5 * (all - own[i]), er = R.panel[i].er, need = E[0] * n / Math.max(gen, 1e-6);
      return { i, own: Math.round(own[i] * 10) / 10, gen: Math.round(gen * 10) / 10, cost: E[0] * n, er, need, r: Math.min(1, gen * er / (E[0] * n)), at }; });
  }
  function run(cfg, opt = {}) {
    const R = run0(cfg, opt); R.ewarn = []; if (opt.noEn || cfg.noEnergy || !D.ENERGY) return R;
    const en = energy(cfg, R); R.energy = en;
    const short = en.filter(e => e && e.r < .97); if (!short.length) return R;
    let total = R.total; const by = [...R.by]; R.ewarn = [];
    for (const e of short) { const id = cfg.team[e.i], drop = new Set([...(EN_COST[id] || ['lib']), ...(EN_DEP[id] || [])]);
      const c2 = { ...cfg, minLen: Math.max(+cfg.minLen || 0, R.len), steps: cfg.steps.map(x => x.s === e.i && drop.has(x.a) ? { s: x.s, a: 'wait', t: x.t } : x) };
      const R2 = run0(c2, { ...opt, lite: 1 }); total -= (1 - e.r) * (R.total - R2.total); for (let k = 0; k < 3; k++) by[k] -= (1 - e.r) * (R.by[k] - R2.by[k]);
      R.ewarn.push({ i: e.at, msg: `共鸣能量不够：一轮约回 ${Math.round(e.gen * e.er)} 点（含场下分得的一半），大招要 ${e.cost} 点；共鸣效率要 ${Math.ceil(e.need * 100)}%（现在 ${Math.round(e.er * 100)}%），约 ${Math.round((1 - e.r) * 100)}% 的轮次放不出大招，已按此折算` }); }
    const k = total / R.total || 0; R.hits = R.hits.map(h => ({ ...h, v: h.v * k })); R.acts = R.acts.map(a => ({ ...a, v: a.v * k }));
    R.full = R.dps; R.total = total; R.by = by; R.dps = R.len ? total / R.len : 0; return R;
  }

  /* 开局起手：第一位上场的角色前面没有人延奏，不能变奏入场，改成先平A攒共鸣回路；之后每轮照常变奏入场 */
  function opening(cfg, steps = cfg.steps) {
    const x = steps[0]; if (!x) return null; const id = cfg.team[x.s], c = D.CHARS[id], a = c?.acts[x.a]; if (!a || !(a.tag || []).includes('intro')) return null;
    if (c.openIn) return { s: x.s, a: c.openIn[0], then: c.openIn.slice(1), t: c.acts[c.openIn[0]].t, from: x.a };
    const k = c.acts.basic && c.acts.basic.ty === 'basic' ? 'basic' : Object.keys(c.acts).find(q => c.acts[q].ty === 'basic' && !(c.acts[q].tag || []).length);
    return { s: x.s, a: k || null, t: k ? c.acts[k].t : 0, from: x.a };
  }
  /* 招式是否属于共鸣回路（数据见 data.js 的 SKN；变奏、延奏、大招不算） */
  const forteAct = (id, k, a) => { const m = D.SKN?.[id]; if (!m || !a?.n || /^(intro|outro|echo|lib|wait|tb)$/.test(k) || /^(变奏|延奏|共鸣解放)/.test(a.n)) return false;
    let top = null, tl = 0; for (const n in m) for (const c of [n, n.split('·')[0]]) if (c.length >= (c === n ? 2 : 3) && a.n.includes(c) && c.length > tl) { top = n; tl = c.length; } return !!(top && m[top][1]); };
  /* 无变奏起手：首位角色用普攻代替变奏入场；开局共鸣回路是空的，第一次放回路强化招式前先插一段普攻攒回路 */
  const openSteps = (cfg, steps) => { const o = opening(cfg, steps), l = steps.map((x, i) => ({ ...x, _i: i })); if (!l.length) return l;
    if (o) { if (o.a) l.splice(0, 1, { s: o.s, a: o.a, t: o.t, _i: 0, op: 1 }, ...(o.then || []).map(q => ({ s: o.s, a: q, t: D.CHARS[cfg.team[o.s]].acts[q].t, _i: 0, op: 1 }))); else l.shift(); } if (!l.length) return l;
    if (o?.then) { const n0 = 1 + o.then.length; for (const q of D.CHARS[cfg.team[o.s]].openDrop || []) { const j = l.findIndex((x, i) => i >= n0 && x.s === o.s && x.a === q); if (j >= 0) l.splice(j, 1); } return l; } /* 自带进入形态的开局（如莫宁的位势转换），之后和有变奏时一样打；openDrop：开局已经打过、后面要去掉的招式 */
    const s0 = l[0].s, id = cfg.team[s0], c = D.CHARS[id], nf = q => c.acts[q] && !forteAct(id, q, c.acts[q]); let j = 0; while (j < l.length && l[j].s === s0 && nf(l[j].a)) j++;
    const b = o?.a && nf(o.a) ? o.a : ['basic', ...Object.keys(c.acts)].find(q => nf(q) && c.acts[q].ty === 'basic' && !(c.acts[q].tag || []).length && !c.acts[q].needCon && !c.acts[q].echo);
    if (j < l.length && l[j].s === s0) { if (b) l.splice(j, 0, { s: s0, a: b, t: c.acts[b].t, _i: l[j]._i, build: 1 }); else l[j] = { ...l[j], need: 1 }; } return l; };
  /* 每条副词条换来多少队伍 DPS：按单条中档数值 */
  const ROLL = { cr: ['暴击', 8.1], cd: ['暴击伤害', 16.2], atk: ['攻击%', 8.6], fatk: ['固定攻击', 40], ty: ['类型伤害', 8.6], er: ['共鸣效率', 9.2], hp: ['生命%', 8.6] };
  /* 填总加成时，攻击%、生命%、固定攻击、类型伤害要换算到总览里对应的那一项 */
  const totAdd = (id, g, k, v) => { const t = { ...g.tot }, c = D.CHARS[id], w = D.WEAPONS[g.weapon], [q, x] = k === 'atk' ? ['atkv', (c.atk + w.atk) * v / 100] : k === 'fatk' ? ['atkv', v] : k === 'hp' ? ['hpv', c.hp * v / 100] : k === 'ty' ? [g.sty || 'skill', v] : [k, v]; t[q] = (+t[q] || 0) + x; return t; };
  function gains(cfg, i) {
    const base = run(cfg, { lite: 1 }).dps; if (!base) return [];
    return Object.entries(ROLL).map(([k, [n, v]]) => {
      const c = { ...cfg, gear: cfg.gear.map((g, j) => j !== i ? g : g.smode === 'tot' && g.tot ? { ...g, tot: totAdd(cfg.team[i], g, k, v) } : { ...g, s: { ...g.s, [k]: (+g.s[k] || 0) + v } }) };
      return { k, n, v, g: run(c, { lite: 1 }).dps / base - 1 };
    }).sort((a, b) => b.g - a.g);
  }
  /* 站位：1 主C、2 副C或辅助、3 生存或辅助。出手顺序默认反过来：先上增益，主C 收尾 */
  const ORD = [2, 1, 0];
  /* 菲比在 1 号位且队里没有赞妮时按主 C 打 */
  const isMain = (ids, s) => s === 0 && !!D.CHARS[ids[s]].comboMain && !ids.includes('zani');
  /* 默认轴：有今汐时打双喷（每名队友延奏后都接一次今汐），并补等待凑够冷却 */
  /* 不留“等待”：等待时间平均摊到所有角色的其他动作上（衔接、走位都算在动作里），一轮总时长不变 */
  const spread = r => { const W = r.filter(x => x.a === 'wait').reduce((a, x) => a + x.t, 0), o = r.filter(x => x.a !== 'wait'), act = o.filter(x => x.t > 0 && x.a !== 'tb');
    if (W < .01 || !act.length) return o; const per = Math.floor(W / act.length * 100) / 100; let left = Math.round((W - per * act.length) * 100);
    act.forEach(x => { x.t = Math.round((x.t + per + (left-- > 0 ? .01 : 0)) * 100) / 100; }); return o; };
  /* 一轮尽量在 30 秒内打完：超过 30 秒的队伍，把每个动作多算的衔接时间（6%）按需要收回，最多收回到动作原本的时长 */
  const CAP = 30, squeeze = r => { const L = r.reduce((a, x) => a + x.t, 0); if (L <= CAP) return r; const f = Math.max(1 / SLACK, CAP / L);
    r.forEach(x => { if (x.t > 0) x.t = Math.round(x.t * f * 100) / 100; }); return r; };
  const rotation = (ids, ord, seqs) => squeeze(spread(rotation0(ids, ord, seqs)));
  const rotation0 = (ids, ord = ORD, seqs = []) => {
    const r = basicRotation(ids, ord, seqs); if (r.some(x => x.a === 'tb') || !ids.some(k => D.CHARS[k].shifts && !(fusionTeam(ids) && (k === 'aemeath' || k === 'denia')))) return r;
    const TA = D.TBAT || (typeof TBAT !== 'undefined' ? TBAT : {}), m = ord[2], at = TA[ids[m]], k0 = at ? r.findLastIndex(x => x.s === m && x.a === at) : -1, k = k0 >= 0 ? k0 : r.findIndex(x => x.s === m && D.CHARS[ids[m]].acts[x.a].tag?.includes('lib')), tb = D.CHARS[ids[m]].acts.tb; if (k < 0) return r;
    const w = r.find(x => x.a === 'wait' && x.t > tb.t); if (w) w.t = Math.round((w.t - tb.t) * 100) / 100; r.splice(D.CHARS[ids[m]].win ? k : k + 1, 0, { s: m, a: 'tb', t: tb.t }); return r;
  };
  const SLACK = 1.06;
  /* 主声骸放在哪：要变身的、放完给全队或下一位加成的，留到延奏前；其他的（召唤一下、没有后续加成）按各角色轴里写的位置提前放（实测大多不是一上场就放最好，比如嘉贝莉娜、赞妮要等自身增益）。
     变身后给自己加成的（如无冠者）和角色机制要求中途放的（echoFix）不动 */
  const echoOf = (ids, s) => D.ECHOES[{ ...D.CHARS[ids[s]].gear, ...alt(ids, s) }.echo];
  const placeEcho = (ids, s, l) => { const ec = echoOf(ids, s), at = l.indexOf('echo'), c = D.CHARS[ids[s]]; if (!ec || at < 0 || c.echoFix) return l;
    const B = (ec.buff || []).filter(b => !b.hide), late = ec.onOutro || B.some(b => b.to === 'team') || ec.tf && !B.length, r = l.filter(a => a !== 'echo');
    if (late) { let k = r.length; while (k > 0 && c.acts[r[k - 1]].tag?.includes('outro')) k--; r.splice(k, 0, 'echo'); return r; }
    return l; };
  function basicRotation(ids, ord, seqs) {
    const pick = s => { const c = D.CHARS[ids[s]]; return ids.includes('jinhsi') && c.comboJ ? 'comboJ' : isMain(ids, s) ? 'comboMain' : 'combo'; };
    const list = (s, key) => { const c = D.CHARS[ids[s]]; return key === 'combo' && c.comboSeq && (seqs[s] || 0) >= c.comboSeq.n ? c.comboSeq.combo : c[key]; };
    /* 轮椅轴照顾不会合轴的玩家：每个动作多算 6% 的衔接和走位时间；每名角色的站场时间按 arabwuwa.com 的实测校准（data.js 的 FIELD） */
    const F = D.FIELD || (typeof FIELD !== 'undefined' ? FIELD : {}), scale = (s, l) => { const c = D.CHARS[ids[s]], T = F[ids[s]]; if (!T || (ids[s] === 'iuno' && s === 0)) return 1;
      const isL = a => (c.acts[a].tag || []).includes('lib'), of = q => q.reduce((r, a) => r + (c.acts[a].t || 0), 0), ref = ids[s] === 'jinhsi' ? c.comboJ || c.combo.concat(c.comboA) : c.combo, lk = of(ref.filter(isL)); return (T - lk) / (of(ref) - lk); };
    const one = (s, key = pick(s)) => placeEcho(ids, s, list(s, key)).map((a, n, l) => { let t = D.CHARS[ids[s]].acts[a].t; if (!(D.CHARS[ids[s]].acts[a].tag || []).includes('lib')) t *= fk[s]; if (a === 'echo' && echoOf(ids, s)?.tf && D.CHARS[ids[s]].acts[l[n + 1]]?.tag?.includes('outro')) t = Math.min(t, .3); return { s, a, t: t > 0 ? Math.round(t * SLACK * 100) / 100 : t }; }), fk = [0, 1, 2].map(s => scale(s)), j = ids.indexOf('jinhsi');
    const r = x => Math.ceil(x * 20 - 1e-6) / 20, hs = ids.indexOf('hsin'), sm = ids.indexOf('suoming');
    if (hs >= 0 && sm >= 0) { /* 心和锁暝轮换出手两次 */
      const z = ord.find(s => s !== hs && s !== sm), all = [...one(z), ...one(sm, 'comboU1'), ...one(hs, 'comboU1'), ...one(sm, 'comboU2'), ...one(hs, 'comboU2')], gap = 0;
      if (gap > .01) all.splice(all.findIndex(y => D.CHARS[ids[y.s]].acts[y.a].tag?.includes('outro')), 0, { s: z, a: 'wait', t: r(gap) }); return all; }
    if (j < 0) { const all = ord.flatMap(s => one(s)), gap = 0; if (gap > .01) all.splice(all.findIndex(y => D.CHARS[ids[y.s]].acts[y.a].tag?.includes('outro')), 0, { s: all[0].s, a: 'wait', t: r(gap) }); return all; }
    const [p, q] = ord.filter(s => s !== j), A = one(p), B = one(j, 'comboA'), C = one(q), E = one(j), L = x => x.reduce((a, y) => a + y.t, 0);
    const idle = (arr, t) => t > .01 && spread([...arr, { s: arr[0].s, a: 'wait', t: r(t) }]); /* 今汐两次出手要隔满冷却，空出来的时间只摊到这一段的动作上 */
    idle(C, 12 - L(B) - L(C)); idle(A, 12 - L(E) - L(A));
    return [...A, ...B, ...C, ...E];
  }
  /* 默认配装按位置调整：主C 输出装、3 号位治疗装、主C 属性不对口时换通用辅助装 */
  const alt = (ids, s) => { const c = D.CHARS[ids[s]], w = Object.assign({}, ...Object.entries(c.gearWith || {}).filter(([k]) => ids.includes(k)).map(([, v]) => v)); return { ...alt0(ids, s), ...w }; };
  const alt0 = (ids, s) => { const c = D.CHARS[ids[s]], { el, ...o } = c.gearOther || {}; return c.gearFb && fusionTeam(ids) ? c.gearFb : isMain(ids, s) ? c.gearMain : s === 2 && c.gear3 ? c.gear3 : s && el && D.CHARS[ids[0]].el !== el ? o : {}; };
  /* 轴长不设下限：各队按自己的动作时间算；只有技能冷却（多是共鸣解放 25 秒）还没好时，才把差的时间平均摊到各动作上 */
  /* 有固定时长的强化状态（忌炎破阵 10 秒）：开大后到退场的动作正好占满这段时间 */
  const lockWin = cfg => { cfg.team.forEach((id, s) => { const w = D.CHARS[id].win; if (!w) return; let on = 0, seg = []; const end = () => { const L = seg.reduce((a, x) => a + x.t, 0); if (L > 0) { const f = w.d / L; seg.forEach(x => { x.t = Math.round(x.t * f * 1000) / 1000; }); } seg = []; on = 0; };
    for (const x of cfg.steps) { if (x.s !== s) { if (on) end(); continue; } if (x.a === w.from) { on = 1; continue; } if (D.CHARS[id].acts[x.a].tag?.includes('outro')) { if (on) end(); continue; } if (on && x.t > 0) { seg.push(x); x.lk = 1; } } if (on) end(); }); return cfg; };
  const fitCd = cfg => { lockWin(cfg); for (let k = 0; k < 14; k++) { const R = run0(cfg, { lite: 1 }), w = R.warn.map(x => /^冷却还差 ([\d.]+)/.exec(x.msg)).filter(Boolean).map(m => +m[1]); if (!w.length) break;
    const F = cfg.steps.filter(x => x.t > 0 && x.a !== 'tb' && !x.lk), L = F.reduce((a, x) => a + x.t, 0), f = (L + Math.max(...w) + .1) / L; F.forEach(x => { x.t = Math.round(x.t * f * 1000) / 1000; }); } cfg.steps.forEach(x => { delete x.lk; }); return cfg; };
  const TC = new Map(); /* 同一支队伍的默认配置只算一次（含冷却补时） */
  const team = (ids, ord = ORD, seqs) => { const tk = JSON.stringify([ids, ord, seqs || null]); if (TC.has(tk)) return JSON.parse(TC.get(tk)); const gear = ids.map((id, s) => JSON.parse(JSON.stringify({ rank: 1, seq: 0, ...D.CHARS[id].gear, ...alt(ids, s) }))); const out = fitCd({ v: 3, team: ids, ord, gear, steps: rotation(ids, ord, gear.map((g, s) => seqs?.[s] ?? g.seq)), enemy: { lv: 90, res: { 衍射: 10, 冷凝: 10, 热熔: 10, 湮灭: 10, 气动: 10, 导电: 10 } }, inc: 'auto' }); if (TC.size > 3000) TC.clear(); TC.set(tk, JSON.stringify(out)); return out; };
  /* 双模态角色在这支队伍里按什么模态算 */
  const mode = (ids, s) => { const id = ids[s], f = fusionTeam(ids);
    return { aemeath: f ? '聚爆模态' : '震谐模态', denia: f ? '聚爆模态' : '集谐模态', lucilla: ids.includes('hiyuki') ? '霜渐模态' : '声骸模态', hsin: ids.includes('suoming') ? '同奏模态' : '电磁模态', phoebe: isMain(ids, s) ? '赦罪' : '告解', roverE: isMain(ids, s) ? '临界共鸣' : '短按超负荷' }[id] || ''; };
  /* 声骸主词条候选：43311 与 44111 两种布局。默认带共鸣效率 3 费的角色（多为辅助）在 43311 里保留这些位置 */
  const pairs = l => l.flatMap((x, i) => l.slice(i).map(y => [x, y]));
  const layouts = id => { const c = D.CHARS[id], g = c.gear, hp = [g.c4, g.c3a, g.c3b, g.c1].includes('hp') || Object.values(c.acts).some(a => a.base === 'hp');
    const df = Object.values(c.acts).some(a => a.base === 'def'), S = [...['atk'], ...(hp ? ['hp'] : []), ...(df ? ['def'] : [])], ers = [g.c3a, g.c3b].filter(k => k === 'er').length, c3 = ['el', ...S], c4 = ['cr', 'cd', ...S], out = { 43311: [], 44111: [] };
    for (const a of c4) for (const [x, y] of ers === 2 ? [['er', 'er']] : ers === 1 ? c3.map(k => ['er', k]) : pairs(c3)) for (const c1 of S) out[43311].push({ lay: '43311', c4: a, c3a: x, c3b: y, c1 });
    for (const [a, b] of pairs(c4)) for (const c1 of S) out[44111].push({ lay: '44111', c4: a, c4b: b, c1 });
    return { out, ers }; };
  const echoText = (g, el) => { const N = { cr: '暴击', cd: '暴伤', atk: '攻击', hp: '生命', heal: '治疗', er: '共鸣效率', el: (el || '属性') + '伤害' };
    return g.lay === '44111' ? `4 费${N[g.c4]}＋${N[g.c4b || g.c4]}，1 费${N[g.c1]}×3` : `4 费${N[g.c4]}，3 费${N[g.c3a]}＋${N[g.c3b]}，1 费${N[g.c1]}×2`; };
  return { run, run0, energy, actEnergy, gains, team, panel, defMult, resMult, fusionTeam, mode, layouts, echoText, openSteps, opening, spread };
})();
if (typeof module !== 'undefined') module.exports = Engine;
