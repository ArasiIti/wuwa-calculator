/* ===========================================================
   鸣潮配队计算器 · 数据文件
   想加角色、改倍率、改动作时间，只改这个文件。

   写法说明
   - 倍率 m：写百分比数字，多段写成数组会自动求和。[59, 59] = 118%
   - 加成 mods：写小数。0.2 = 20%
       atk/hp/def 百分比  cr 暴击  cd 暴击伤害  er 共鸣效率
       all 全伤害加成     'el:衍射' 属性加成     'ty:skill' 类型加成
       dp 全伤害加深      'dpel:冷凝' 属性加深   'dpty:skill' 类型加深
       ign 无视防御（'ign:heavy' 只对重击）  dr 降低目标防御  'crty:echo' 某类型暴击  'res:气动' 降低或无视抗性  'dpst:fz' 光噪伤害加深  'dpst:er' 风蚀伤害加深
   - 伤害类型 ty：basic 普攻  heavy 重击  skill 共鸣技能  lib 共鸣解放  intro 变奏  echo 声骸
   - also：同一动作里另算一种伤害类型的部分   uses：这个动作算几次普攻或重击（叠层用）
   - post：命中之后才生效的增益   react：队友出手时触发的协同攻击
   - fz / er：给敌人叠几层光噪 / 风蚀   st：'fz' 或 'er'，这段伤害同时视为光噪 / 风蚀伤害
   - shift：附加几次震谐／集谐偏移   tune：打出谐度破坏   ch：附加几次霜渐   chafe：有绯雪时覆盖的字段   hv：附加几层虚湮效应
   - 动作标签 tag：cast 算“施放共鸣技能”  lib  intro  outro  echo  heal 治疗
   - t：动作占用的秒数，按“接下一个动作的最早取消帧 ÷ 60”换算，大招时停不计时，
        和游戏内挑战计时一致。帧数参考 wuwalab.com；标了 est 的没查到帧数，是估计值
   - ce：这个动作回复的协奏能量，攒满 100 才能延奏
   =========================================================== */
const VERSION = '2.8';

/* 增益：to = self 自己 / team 全队 / next 下一位登场角色
   d 持续秒数，max 最大层数，leave 换人即失效，cond = on 仅在场 / off 仅不在场 */
/* 珂莱塔【解离】：对带标记的目标无视 18% 防御 */
const JIELI = { id: 'jieli', n: '解离', to: 'self', d: 4, mods: { ign: .18 } };
/* 夏空【独奏】：夏空回到场上时，合奏结束 */
const DUZOU = { id: 'duzou', n: '独奏·气动加成', to: 'team', d: 30, back: 1, mods: { 'el:气动': .24 } };
/* 露帕【燃旗】 */
const RANQI = { id: 'ranqi', n: '燃旗', to: 'self', d: 8, mods: { atk: .12 } };

/* 嘉贝莉娜【内燃烧】【誓猎】 */
const NEIRAN = { id: 'neiran', n: '内燃烧', to: 'self', d: 4, mods: { atk: .2 } };
const SHILIE = { id: 'shilie', n: '誓猎', to: 'self', d: 5.5, max: 4, mods: { dp: .05 } };
/* 丽贝卡固有技能 */
const LBK = { id: 'lbk', n: '抓到你了！', to: 'self', d: 12, max: 2, mods: { atk: .1 } };
/* 千咲固有技能 */
const ZHONGDIAN = { id: 'zhongdian', n: '终点在此处', to: 'self', d: 12, mods: { 'el:湮灭': .2 } };

/* 安可固有技能 */
const YANGMIE = { id: 'yangmie', n: '羊咩之舞', to: 'self', d: 10, mods: { 'el:热熔': .1 } };

const CHARS = {
  jinhsi: {
    name: '今汐', el: '衍射', weapon: '长刃', hp: 10825, atk: 412, def: 1258,
    node: { atk: .12, cr: .08 }, passive: { 'el:衍射': .2 },
    acts: {
      intro:  { n: '变奏·蟠龙清辉', ty: 'intro', m: 159.05 * 1.5, t: 0.8, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: 0 },
      e1:     { n: '流光夕影', ty: 'skill', m: [19.46 * 4, 77.84], t: 0.7, ce: 4.4, cd: 3, tag: ['cast'] },
      basic:  { uses: 4, n: '普攻 1-4', ty: 'basic', m: [66.47, 38.99, 19.5 * 3, 10.65 * 7, 31.94, 63.09, 94.63], t: 2.2, ce: 16 },
      e2:     { n: '神霓飞芒', ty: 'skill', m: [9.87 * 4, 29.59 * 4, 39.45], t: 1.25, ce: 4, cd: 12, tag: ['cast'] },
      ba:     { n: '凌霄·普攻 1-4', ty: 'skill', m: [88.62, 77.97, 25.99 * 2, 99.44, 66.3, 18.67 * 6, 74.67], t: 2.4, ce: 8.1 },
      e3:     { n: '逐天取月', ty: 'skill', m: [100.76, 75.57 * 2, 251.9], t: 1.2, ce: 8, cd: 10, tag: ['cast'] },
      lib:    { n: '共鸣解放·移岁诛邪', ty: 'lib', m: [499.81, 1166.22], t: 0, ce: 20, cd: 24, tag: ['lib'] },
      e4:     { n: '惊龙破空', ty: 'skill', m: [19.89 * 6, 347.92], perInc: 44.54, unison: 25, t: 0.7, ce: 20, tag: ['cast'] },
      outro:  { n: '延奏·驭时', t: 0, tag: ['outro'], fastInc: 20 },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'echo', 'e2', 'e3', 'ba', 'lib', 'e4', 'outro'],
    comboA: ['intro', 'e2', 'e3', 'ba', 'e4', 'outro'],
    gear: { weapon: '时和岁稔', set: '浮星祛暗', echo: '角', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 72, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'skill' },
  },
  zhezhi: {
    name: '折枝', el: '冷凝', weapon: '音感仪', hp: 12250, atk: 375, def: 1197,
    node: { atk: .12, cr: .08 }, passive: {},
    acts: {
      intro:  { n: '变奏·柔翰生辉', ty: 'intro', m: 86.16 * 3, t: 0.6, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: 0.6, est: 1 },
      basic:  { uses: 3, n: '普攻 1-3', ty: 'basic', m: [41.76 * 2, 20.55 * 5, 133.61], t: 1.5, ce: 18.5 },
      e:      { n: '以形写神', ty: 'skill', m: 98.42 * 3, t: 0.4, ce: 8, cd: 6, tag: ['cast'] },
      heavy:  { n: '重击·构形', ty: 'heavy', m: 83.01 * 3, t: 0.45, ce: 6.7 },
      paint:  { n: '神来之笔', ty: 'basic', m: 298.22, t: 0.3, ce: 13, tag: ['cast'],
                buff: [{ id: 'huihao', n: '挥毫', to: 'self', d: 27, max: 3, mods: { atk: .06 } }] },
      paint2: { n: '极意·神来之笔', ty: 'basic', m: 119.29 * 3, t: 0.45, ce: 13, tag: ['cast'],
                buff: [{ id: 'huihao', n: '挥毫', to: 'self', d: 27, max: 3, mods: { atk: .06 } },
                       { id: 'jiyi', n: '极意普攻加成', to: 'self', d: 27, mods: { 'ty:basic': .18 } }] },
      lib:    { n: '共鸣解放·虚实境趣', t: 0.3, ce: 20, est: 1, cd: 25, tag: ['lib'],
                tick: { n: '墨鹤（协同）', ty: 'basic', m: 65.21, count: 21, coord: 1 } },
      outro:  { n: '延奏·提白', t: 0, tag: ['outro'],
                buff: [{ id: 'tibai', n: '提白', to: 'next', d: 14, leave: 1, mods: { 'dpel:冷凝': .2, 'dpty:skill': .25 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'lib', 'basic', 'e', 'heavy', 'paint', 'paint', 'paint2', 'echo', 'outro'],
    gear: { weapon: '琼枝冰绡', set: '轻云出月', echo: '无常凶鹭', c4: 'cr', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'basic' },
  },
  changli: {
    name: '长离', el: '热熔', weapon: '迅刀', hp: 10387, atk: 462, def: 1099,
    node: { atk: .12, cr: .08 }, passive: {},
    acts: {
      intro:  { n: '变奏·天道持枢', ty: 'intro', m: [44.5, 25.96 * 4], t: 0.75, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: 0.75 },
      basic:  { uses: 4, n: '普攻 1-4', ty: 'basic', m: [29.49 * 2, 35.49 * 2, 36.45 * 3, 50.7, 29.58 * 4], t: 1.55, ce: 12.1 },
      b34:    { uses: 2, n: '普攻 3-4', ty: 'basic', m: [36.45 * 3, 50.7, 29.58 * 4], t: .85, ce: 8 },
      zheng:  { n: '心眼·征', ty: 'skill', m: [58.95 * 2, 82.52, 94.31], t: 1.15, ce: 7, flame: 1, perFlame: { 'el:热熔': .05 } },
      chong:  { n: '心眼·冲', ty: 'skill', m: [72.68, 109.02], t: 0.45, ce: 6, flame: 1, perFlame: { 'el:热熔': .05 } },
      jie:    { n: '心眼·劫', ty: 'skill', m: [81.88 * 3, 163.76], t: 1.25, ce: 14, cd: 12, charge: 2, tag: ['cast'] },
      lib:    { n: '共鸣解放·离火照丹心', ty: 'lib', m: 1212.75, t: 0.05, ce: 20, cd: 20, flame: 4, tag: ['lib'],
                mods: { 'el:热熔': .2, ign: .15 },
                buff: [{ id: 'yanyu', n: '焰羽', to: 'self', d: 10, mods: {} }] },
      burn:   { n: '焚身以火', ty: 'skill', m: [39.25 * 5, 457.85], t: 0.9, ce: 10, needFlame: 4,
                mods: { 'el:热熔': .2, ign: .15 }, useBuff: { id: 'yanyu', mods: { atk: .25 } } },
      outro:  { n: '延奏·奇正相生', t: 0, tag: ['outro'],
                buff: [{ id: 'qizheng', n: '奇正相生', to: 'next', d: 10, leave: 1, mods: { 'dpel:热熔': .2, 'dpty:lib': .25 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'chong', 'b34', 'zheng', 'jie', 'zheng', 'jie', 'zheng', 'burn', 'lib', 'burn', 'echo', 'outro'],
    comboJ: ['intro', 'zheng', 'jie', 'zheng', 'jie', 'zheng', 'lib', 'burn', 'basic', 'echo', 'outro'],
    gear: { weapon: '赫奕流明', set: '熔山裂谷', echo: '梦魇·燎照之骑', c4: 'cr', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'skill' },
  },
  verina: {
    name: '维里奈', el: '衍射', weapon: '音感仪', hp: 14237, atk: 337, def: 1099,
    node: { atk: .12 }, passive: {},
    acts: {
      intro:  { n: '变奏·蔓延', ty: 'intro', m: 99.41, t: 1.25, ce: 18, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: 0.4, est: 1 },
      basic:  { uses: 5, n: '普攻 1-5', ty: 'basic', m: [37.86, 51.16, 25.58 * 2, 67.32, 71.62], t: 1.2, ce: 20.4 },
      e:      { n: '扩繁试验', ty: 'skill', m: [35.79 * 3, 71.58], t: 0.4, ce: 30, cd: 12, tag: ['cast'] },
      air2:   { n: '空中·星星花 1-2', ty: 'basic', m: [67.64, 63.82], t: 0.8, ce: 32.8, est: 1, tag: ['heal'], gift: 1 },
      hstar:  { n: '重击·星星花', ty: 'heavy', m: [64.95, 97.42], t: 0.35, ce: 16.7, tag: ['heal'], gift: 1 },
      lib:    { n: '共鸣解放·草木生长', ty: 'lib', m: 198.81, t: 0.75, ce: 20, cd: 25, tag: ['lib', 'heal'], gift: 1,
                tick: { n: '光合标记（协同）', ty: 'lib', m: 9.95, count: 12, coord: 1 } },
      outro:  { n: '延奏·盛放', t: 0, tag: ['outro', 'heal'], gift: 1,
                buff: [{ id: 'shengfang', n: '盛放', to: 'team', d: 30, mods: { dp: .15 } }] },
      wait:   { n: '等待', t: .5 },
    },
    giftBuff: { id: 'gift', n: '自然的献礼', to: 'team', d: 20, mods: { atk: .2 } },
    combo: ['intro', 'e', 'echo', 'lib', 'air2', 'outro'],
    gear: { weapon: '奇幻变奏', set: '隐世回光', echo: '鸣钟之龟', c4: 'atk', c3a: 'er', c3b: 'er', c1: 'atk', s: { cr: 10, cd: 20, atk: 18, fatk: 80, er: 30, ty: 0 }, sty: 'lib' },
  },
  shorekeeper: {
    name: '守岸人', el: '衍射', weapon: '音感仪', hp: 16712, atk: 287, def: 1099,
    node: { hp: .12 }, passive: {},
    acts: {
      intro:  { n: '变奏·启迪', ty: 'skill', m: 45.3 * 5, t: 0.75, ce: 20, tag: ['intro', 'heal'] },
      intro2: { n: '变奏·洞悉', ty: 'lib', m: 19.64 * 3, base: 'hp', crit: 1, t: .75, ce: 20, tag: ['intro', 'heal'], endDomain: 1 },
      echo:   { n: '声骸技能', echo: 1, t: 0 },
      basic:  { uses: 4, n: '普攻 1-4', ty: 'basic', m: [31.78, 23.86 * 2, 23.32 * 3, 72.72], t: 1.35, ce: 11.2 },
      e:      { n: '混沌理论', ty: 'skill', m: 31.31 * 5, t: 0.3, ce: 30, cd: 16, tag: ['cast', 'heal'], skillHeal: 1 },
      trans:  { n: '衍变', ty: 'basic', m: 73.96, t: .8, ce: 11 },
      heavy:  { n: '演绎', ty: 'heavy', m: 18.97 * 5, t: .8, ce: 6, est: 1 },
      lib:    { n: '共鸣解放·终末回环', t: 0.5, ce: 20, est: 1, cd: 25, tag: ['lib', 'heal'], domain: 30 },
      outro:  { n: '延奏·双联合相', t: 0, tag: ['outro'],
                buff: [{ id: 'shuanglian', n: '双联合相', to: 'team', d: 30, mods: { dp: .15 } }] },
      wait:   { n: '等待', t: .5 },
    },
    /* 普攻 1-4 攒 5 段实论数据（1+1+2+1），地面重击演绎消耗；衍变是空中攻击，要先跳起来，实战一般用演绎。混沌理论接普攻第 2 段 */
    /* 普攻 1-4 攒满 5 段【实论数据】→演绎，打两轮再开大 */ combo: ['intro2', 'basic', 'heavy', 'e', 'basic', 'heavy', 'lib', 'echo', 'outro'],
    openIn: ['basic', 'heavy'], openDrop: ['basic', 'heavy'],
    gear: { weapon: '星序协响', set: '隐世回光', echo: '无归的谬误', c4: 'cd', c3a: 'er', c3b: 'er', c1: 'hp', s: { cr: 0, cd: 60, hp: 18, atk: 0, fatk: 0, er: 50, ty: 0 }, sty: 'lib' },
  },
  jiyan: {
    name: '忌炎', el: '气动', weapon: '长刃', hp: 10487, atk: 437, def: 1185,
    node: { atk: .12, cr: .08 }, passive: { cd: .12 },
    acts: {
      intro:  { n: '变奏·攻其不备', ty: 'intro', m: 198.81, t: .9, ce: 10, est: 1, tag: ['intro'],
                buff: [{ id: 'chuitian', n: '垂天平澜', to: 'self', d: 15, mods: { atk: .1 } }] },
      echo:   { n: '声骸技能', echo: 1, t: .8, est: 1 },
      basic:  { n: '普攻 1-5', ty: 'basic', m: [73.16, 43.73, 36.38 * 5, 66.2 * 2, 23.6 * 7, 153.45 * 2], t: 4, ce: 20, est: 1, uses: 5 },
      e:      { n: '枪扫风定', ty: 'skill', m: 106.36 * 4, t: .9, ce: 8, est: 1, tag: ['cast'], mods: { all: .2 } },
      lib:    { n: '共鸣解放·苍躣八荒', ty: 'heavy', m: [142.91 * 2, 428.73], t: .6, ce: 20, est: 1, cd: 16, tag: ['lib'] },
      lance1: { n: '破阵之枪 1', ty: 'heavy', m: 65.52 * 8, t: 1.2, ce: 8, est: 1 },
      lance:  { n: '破阵之枪 1-3', ty: 'heavy', m: [65.52 * 8, 61.55 * 8, 66.76 * 8], t: 3.4, ce: 24, est: 1, uses: 3 },
      outro:  { n: '延奏·克己', t: 0, tag: ['outro'], react: { n: '克己（协同）', ty: 'outro', on: { heavy: 313.4 }, gap: 1, count: 2, d: 8, next: 1, coord: 1 } },
      wait:   { n: '等待', t: .5 },
    },
    /* 破阵状态固定 10 秒，大招后到退场正好打满 */ win: { from: 'lib', d: 10 },
    combo: ['intro', 'echo', 'lib', 'lance1', 'e', 'lance', 'lance', 'e', 'outro'],
    gear: { weapon: '苍鳞千嶂', set: '啸谷长风', echo: '梦魇·飞廉之猩', c4: 'cr', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 40, cd: 72, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'heavy' },
  },
  mortefi: {
    name: '莫特斐', el: '热熔', weapon: '佩枪', hp: 10025, atk: 250, def: 1136,
    node: { atk: .12, 'el:热熔': .12 }, passive: {},
    acts: {
      intro:  { n: '变奏·不协和音', ty: 'intro', m: 168.99, t: .75, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      basic:  { n: '普攻 1-4', ty: 'basic', m: [48.3, 40.78 * 2, 107.3, 21.02 * 4, 126.93], t: 1.8, ce: 25.7, uses: 4 },
      e:      { n: '激昂变奏', ty: 'skill', m: 208.76, t: .3, ce: 18, cd: 14, tag: ['cast'],
                buff: [{ id: 'mijie', n: '密接和应', to: 'self', d: 8, hide: 1, mods: {} }] },
      fury:   { n: '怒火赋格', ty: 'skill', m: 326.05, t: .35, ce: 18, tag: ['cast'], ifBuff: { id: 'mijie', mods: { all: .25 } } },
      lib:    { n: '共鸣解放·暴烈终曲', ty: 'lib', m: 159.05, t: 0, ce: 20, cd: 20, tag: ['lib'],
                react: { n: '加强音（协同）', ty: 'lib', on: { basic: 31.81, heavy: 63.62 }, gap: .35, count: 99, d: 10, ramp: .015, rampMax: 50, coord: 1 } },
      outro:  { n: '延奏·怒意移调', t: 0, tag: ['outro'], buff: [{ id: 'nuyi', n: '怒意移调', to: 'next', d: 14, leave: 1, mods: { 'dpty:heavy': .38 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'e', 'fury', 'basic', 'fury', 'echo', 'lib', 'outro'],
    gear: { weapon: '停驻之烟', set: '轻云出月', echo: '无常凶鹭', c4: 'cr', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'lib' },
  },
  xiangli: {
    name: '相里要', el: '导电', weapon: '臂铠', hp: 10625, atk: 425, def: 1222,
    node: { atk: .12, cd: .16 }, passive: {}, onCast: [{ id: 'ruizhi', n: '睿知', to: 'self', d: 8, max: 4, mods: { 'el:导电': .05 } }],
    acts: {
      intro:  { n: '变奏·正理', ty: 'intro', m: 99.41 * 2, t: .9, ce: 10, est: 1, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .7, est: 1 },
      basic:  { n: '普攻 1-5', ty: 'basic', m: [33.11 * 2, 99.61, 39.76 * 3, 53.05 * 2, 26.53, 198.81], t: 2.6, ce: 18, est: 1, uses: 5 },
      e:      { n: '基本推衍', ty: 'skill', m: 198.81, t: .5, ce: 7, est: 1, cd: 5, tag: ['cast'] },
      ren:    { n: '应刃', ty: 'lib', m: 397.82, t: .9, ce: 7, est: 1, tag: ['cast'] },
      lib:    { n: '共鸣解放·思维矩阵', ty: 'lib', m: 1466.06, t: .2, ce: 20, est: 1, cd: 25, tag: ['lib'] },
      wan:    { key: '共鸣技能', n: '一相万殊', ty: 'skill', m: [49.59 * 3, 173.55 * 2], t: 1.2, ce: 10, est: 1, cd: 7, tag: ['cast'] },
      chong:  { n: '解裂重构', ty: 'lib', m: [21.87 * 4, 65.61 * 2], t: .8, ce: 5, est: 1 },
      kan:    { key: '普攻', n: '枢机·勘破 1-3', ty: 'basic', m: [119.67, 60.92 * 4, 133.25 * 2], t: 2.3, ce: 12, est: 1, uses: 3 },
      fa:     { n: '万方法则', ty: 'lib', m: [95.73 * 4, 255.28], t: 1.4, ce: 10, est: 1, tag: ['cast'] },
      outro:  { n: '延奏·链式', t: 0, tag: ['outro'], react: { n: '链式（协同）', ty: 'outro', on: { basic: 237.63 }, gap: 2, count: 3, d: 8, next: 1, coord: 1 } },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'e', 'lib', 'wan', 'chong', 'fa', 'kan', 'fa', 'wan', 'chong', 'fa', 'echo', 'outro'],
    gear: { weapon: '诸方玄枢', set: '彻空冥雷', echo: '梦魇·云闪之鳞', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 40, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'lib' },
  },
  yinlin: {
    name: '吟霖', el: '导电', weapon: '音感仪', hp: 11000, atk: 400, def: 1283,
    node: { atk: .12, cr: .08 }, passive: {},
    acts: {
      intro:  { n: '变奏·狂雷飓风', ty: 'intro', m: 14.32 * 10, t: .9, ce: 10, est: 1, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      e1:     { n: '磁殛咆哮', ty: 'skill', m: 59.65 * 3, t: .5, ce: 10, est: 1, cd: 12, tag: ['cast'],
                buff: [{ id: 'jinzi', n: '浸渍痛楚', to: 'self', d: 5, mods: { cr: .15 } }] },
      basic:  { n: '普攻 1-4＋磁殛爆发', ty: 'basic', m: [28.81, 33.82 * 2, 13.99 * 7, 75.16], t: 1.9, ce: 30, est: 1, uses: 4, also: [{ n: '磁殛爆发', ty: 'skill', m: 19.89 * 4 }] },
      e2:     { n: '召雷磁爆', ty: 'skill', m: 89.47 * 4, t: .7, ce: 15, est: 1, tag: ['cast'], mods: { all: .1 },
                buff: [{ id: 'zhuanzhu', n: '目标专注', to: 'self', d: 4, mods: { atk: .1 } }] },
      lib:    { n: '共鸣解放·破天雷灭击', ty: 'lib', m: 116.56 * 7, t: .3, ce: 20, est: 1, cd: 16, tag: ['lib'] },
      forte:  { key: '重击', n: '千面魅影', ty: 'heavy', m: 178.93 * 2, t: .9, ce: 15, est: 1,
                tick: { n: '审判之雷（协同）', ty: 'skill', m: 78.64, count: 18, coord: 1 } },
      outro:  { n: '延奏·策电', t: 0, tag: ['outro'], buff: [{ id: 'cedian', n: '策电', to: 'next', d: 14, leave: 1, mods: { 'dpel:导电': .2, 'dpty:lib': .25 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'e1', 'basic', 'e2', 'lib', 'forte', 'echo', 'outro'],
    gear: { weapon: '掣傀之手', set: '轻云出月', echo: '无常凶鹭', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 32, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'skill' },
  },
  camellya: {
    name: '椿', el: '湮灭', weapon: '迅刀', hp: 10325, atk: 450, def: 1161,
    node: { atk: .12, cd: .16 }, passive: { 'el:湮灭': .15, 'ty:basic': .15 },
    /* pis：消耗多少点【红椿·蕊】（满 100，估计值）。每 10 点回 4 协奏并得 1 层红椿·蕾；含苞期间改为吃倍率加成 */
    acts: {
      intro:  { n: '变奏·八千春秋', ty: 'intro', m: 198.81, t: .7, ce: 10, tag: ['intro'], pistil: 1 },
      echo:   { n: '声骸技能', echo: 1, t: .7, est: 1 },
      e:      { n: '红椿盛绽', ty: 'basic', m: 113.62 * 2, t: .6, ce: 7, cd: 4, tag: ['cast'], pis: 15 },
      lib:    { n: '共鸣解放·芳华绽烬', ty: 'lib', m: 1202.81, t: .4, ce: 20, cd: 25, tag: ['lib'] },
      w13:    { key: '普攻', n: '蔓舞 1-3', ty: 'basic', m: [96.33, 45.63 * 2, 21.95 * 6], t: 1.8, ce: 8.4, uses: 3, pis: 25 },
      w12:    { key: '普攻', n: '蔓舞 1-2', ty: 'basic', m: [96.33, 45.63 * 2], t: .85, ce: 5.5, uses: 2, pis: 15 },
      hold:   { key: '长按普攻', n: '烬华蔓舞', ty: 'basic', m: 21.95 * 19, t: 1.8, ce: 9.1, pis: 30 },
      w4:     { key: '普攻', n: '蔓舞 4', ty: 'basic', m: 67.59 * 3, t: 1.35, ce: 6, pis: 15 },
      forte:  { key: '共鸣技能', n: '一日花', ty: 'basic', m: 1262.45, t: 1, ce: -70, cd: 25, tag: ['cast', 'spend'], pistil: 1, bloom: 1 },
      e2:     { n: '黯蕊猎心', ty: 'basic', m: 52.61 * 5, t: 1.2, ce: 7, tag: ['cast'], pis: 15 },
      outro:  { n: '延奏·缠绕', ty: 'outro', m: 329.24, t: 0, tag: ['outro'], bloomExtra: 459.02 },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'echo', 'e', 'lib', 'w13', 'hold', 'w4', 'w12', 'forte', 'w13', 'hold', 'w4', 'w12', 'e2', 'outro'],
    gear: { weapon: '裁春', set: '沉日劫明', echo: '罗蕾莱', c4: 'cr', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 72, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'basic' },
  },
  sanhua: {
    name: '散华', el: '冷凝', weapon: '迅刀', hp: 10062, atk: 275, def: 941,
    node: { atk: .12, 'el:冷凝': .12 }, passive: {},
    acts: {
      intro:  { n: '变奏·凛刺', ty: 'intro', m: 139.17, t: .9, ce: 10, tag: ['intro'], buff: [{ id: 'ningbing', n: '凝冰', to: 'self', d: 8, hide: 1, mods: {} }] },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      e:      { n: '朔雪永冻', ty: 'skill', m: 359.85, t: .3, ce: 15, cd: 10, tag: ['cast'], ifBuff: { id: 'ningbing', mods: { all: .2 } } },
      lib:    { n: '共鸣解放·焦瞑冻土', ty: 'lib', m: 809.48, t: .1, ce: 20, cd: 16, tag: ['lib'] },
      boom:   { n: '爆裂＋冰绽', ty: 'heavy', m: 186.29 * 2, t: 1.7, ce: 45, also: [{ n: '冰绽', ty: 'skill', m: [139.17, 79.53, 59.65], ifBuff: { id: 'puxue', mods: { all: .2 } } }] },
      basic:  { n: '普攻 3-5', ty: 'basic', m: [21.58 * 4, 39.67 * 2, 233.81], t: 1.55, ce: 26, uses: 3, post: [{ id: 'puxue', n: '瀑雪', to: 'self', d: 8, hide: 1, mods: {} }] },
      outro:  { n: '延奏·凛絜', t: 0, tag: ['outro'], buff: [{ id: 'linjie', n: '凛絜', to: 'next', d: 14, leave: 1, mods: { 'dpty:basic': .38 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'basic', 'e', 'lib', 'boom', 'echo', 'outro'],
    gear: { weapon: '千古洑流', set: '轻云出月', echo: '无常凶鹭', c4: 'cr', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'skill' },
  },
  roccia: {
    name: '洛可可', el: '湮灭', weapon: '臂铠', hp: 12250, atk: 375, def: 1197,
    node: { atk: .12, cd: .16 }, passive: {},
    acts: {
      intro:  { n: '变奏·佩洛，来帮忙', ty: 'intro', m: 168.99, t: .85, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      basic:  { n: '普攻 1-4', ty: 'basic', m: [73.18, 38.14 * 3, 33.8 * 2, 101.4, 104.19 * 2], t: 1.75, ce: 26.8, uses: 4 },
      b4:     { n: '普攻 4', ty: 'basic', m: 104.19 * 2, t: .55, ce: 9.9 },
      e:      { n: '高难度设计', ty: 'skill', m: 61.47 * 8, t: 1.3, ce: 20, cd: 10, tag: ['cast'],
                buff: [{ id: 'chenjin', n: '沉浸式演出', to: 'self', d: 12, mods: { atk: .2 } }] },
      lib:    { n: '共鸣解放·即兴喜剧', ty: 'heavy', m: 278.34 * 3, t: 0, ce: 20, cd: 20, tag: ['lib'],
                critAtk: { id: 'xiju', n: '即兴喜剧', to: 'team', d: 30, mods: {} } },
      dream:  { n: '幻想照进现实 1-3', ty: 'heavy', m: [322.08, 339.97, 357.86], t: 3.2, ce: 51, uses: 3, bc: 1 },
      outro:  { n: '延奏·掌声鼓励', t: 0, tag: ['outro'], buff: [{ id: 'zhangsheng', n: '掌声鼓励', to: 'next', d: 14, leave: 1, mods: { 'dpel:湮灭': .2, 'dpty:basic': .25 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'b4', 'e', 'lib', 'dream', 'echo', 'outro'],
    gear: { weapon: '悲喜剧', set: '轻云出月', echo: '无常凶鹭', c4: 'cr', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'heavy' },
  },
  carlotta: {
    name: '珂莱塔', el: '冷凝', weapon: '佩枪', hp: 12450, atk: 462, def: 1197,
    node: { atk: .12, cr: .08 }, passive: {},
    acts: {
      intro:  { n: '变奏·入冬叹调', ty: 'intro', m: [178.93, 59.65 * 2], t: .95, ce: 10, tag: ['intro'], post: [JIELI] },
      echo:   { n: '声骸技能', echo: 1, t: .75, est: 1 },
      /* 灵萃：收尾的暴力美学＋示我璀璨先存 30 点（退出枪花轮舞时清空，所以放在致死以终之后），下一轮变奏 30＋示我璀璨 60，正好 120 点放末路见行。不提前存的话要补普攻 1-2＋必要性手段 */
      b2:     { n: '普攻 1-2', ty: 'basic', m: [54.08, 39.55, 39.55, 52.73], t: 1.1, ce: 8, est: 1, uses: 2 },
      basic:  { n: '必要性手段 1-3', ty: 'basic', m: [65.91, 60.08, 73.43, 139.93, 23.33 * 4], t: 1.75, ce: 12.8, uses: 3 },
      e:      { n: '暴力美学', ty: 'skill', m: 144.11 * 2, t: .6, ce: 5, cd: 14, tag: ['cast'] },
      e2:     { n: '示我璀璨', ty: 'skill', m: [112.73 * 2, 338.18], t: 1.35, ce: 5, tag: ['cast'], post: [JIELI] },
      heavy:  { n: '末路见行', ty: 'skill', m: [66.83 * 5, 501.21], t: 1.55, ce: 15, cd: 22, cut: { a: 'e', s: 6 }, post: [JIELI, { id: 'jiemu', n: '揭幕者', to: 'self', d: 14, hide: 1, mods: {} }] },
      lib:    { n: '共鸣解放·新浪潮时代', ty: 'skill', m: 402.71, t: 0, ce: 20, cd: 25, tag: ['lib'], mulIf: ['jiemu', 1.8], post: [JIELI] },
      knell:  { key: '普攻', n: '死兆', ty: 'skill', m: [183.64, 14.5 * 4], t: 1.15, ce: 7, tag: ['lib'], mulIf: ['jiemu', 1.8], post: [JIELI] },
      finale: { key: '普攻', n: '致死以终', ty: 'skill', m: 644.33, t: 0, ce: 10, tag: ['lib'], mulIf: ['jiemu', 1.8] },
      outro:  { n: '延奏·致辞', ty: 'outro', m: 794.2, t: 0, tag: ['outro'] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'echo', 'e', 'e2', 'heavy', 'lib', 'knell', 'knell', 'knell', 'knell', 'finale', 'e', 'e2', 'outro'],
    gear: { weapon: '死与舞', set: '凌冽决断之心', echo: '异构武装', c4: 'cr', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 40, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'skill' },
  },
  phoebe: {
    name: '菲比', el: '衍射', weapon: '音感仪', hp: 10825, atk: 412, def: 1258,
    node: { atk: .12, cd: .16 }, passive: { 'el:衍射': .12 },
    acts: {
      intro:  { n: '变奏·金色恩典', ty: 'intro', m: 198.81, t: .75, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      e:      { n: '追寻光芒之所', ty: 'skill', m: 62.63 * 2, t: 1.15, ce: 2.3, cd: 12, tag: ['cast'] },
      conf:   { key: '长按共鸣技能', n: '显明告解（告解）', ty: 'skill', m: 187.88, t: 1.1, ce: 40, tag: ['cast'], fz: 1, drop: 'shezui', buff: [{ id: 'gaojie', n: '告解状态', to: 'self', d: 60, hide: 1, mods: {} }] },
      abs:    { n: '圣祷赦罪（赦罪）', ty: 'heavy', m: 638.19, t: 1.1, ce: 10, fz: 1, drop: 'gaojie', buff: [{ id: 'shezui', n: '赦罪状态', to: 'self', d: 60, hide: 1, mods: {} }] },
      b3:     { n: '夏弥尔之星 1-3', ty: 'basic', m: [59.35, 39.77 * 2, 28.93 * 6], t: 1.85, ce: 10.5, uses: 3 },
      star:   { n: '重击·星辉', ty: 'heavy', m: 82.69 * 3, t: .45, ce: 4.1, fzIf: ['gaojie', 5], ifBuff: { id: 'shezui', fz: 1, mods: { dp: 2.56 } } },
      lib:    { n: '共鸣解放·启明之誓愿', ty: 'lib', m: 401.6, t: 0, ce: 20, cd: 25, tag: ['lib'], fzIf: ['gaojie', 8], mulIf: ['shezui', 3.55] },
      outro:  { n: '延奏·倾听之心', ty: 'outro', m: 528.41, t: 0, tag: ['outro'], mulIf: ['shezui', 3.55],
                buffIf: ['gaojie', { id: 'modao', n: '默祷', to: 'team', d: 30, slow: 1, mods: { 'res:衍射': .1, 'dpst:fz': 1 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'e', 'conf', 'b3', 'star', 'b3', 'star', 'echo', 'lib', 'outro'],
    comboMain: ['intro', 'e', 'abs', 'echo', 'b3', 'star', 'b3', 'star', 'b3', 'star', 'b3', 'star', 'lib', 'outro'],
    gear: { weapon: '和光回唱', set: '轻云出月', echo: '无常凶鹭', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 32, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'heavy' },
    gearMain: { set: '此间永驻之光', echo: '梦魇·哀声鸷' },
  },
  zani: {
    name: '赞妮', el: '衍射', weapon: '臂铠', hp: 10775, atk: 437, def: 1136,
    node: { atk: .12, cr: .08 }, passive: {},
    /* 赞妮在队时，光噪会立刻结算并转成【余烬】，每层给 5 点【炽光】；重斩一轮用掉 75 点，其中夜袭每点加倍率 */
    acts: {
      intro:  { n: '变奏·即刻执行', ty: 'intro', m: [24.24 * 5, 80.8], t: 1.3, ce: 10, tag: ['intro'], buff: [{ id: 'zn12', n: '赞妮·衍射加成', to: 'self', d: 14, mods: { 'el:衍射': .12 } }] },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      basic:  { n: '普攻 1-4', ty: 'basic', m: [58.85, 79.53, 42.42 * 3, 67.6 * 4], t: 2.7, ce: 16.9, uses: 4 },
      e:      { n: '标准防御协议', ty: 'skill', m: 63.94, t: .15, ce: 5, cd: 5, tag: ['cast'] },
      b3:     { n: '普攻 3', ty: 'basic', m: 42.42 * 3, t: .85, ce: 4 },
      target: { key: '长按共鸣技能', n: '危机应对·定点行动', ty: 'skill', st: 'fz', m: [86.19, 28.73, 172.37], t: 2.1, ce: 20, tag: ['cast'], ember: 1, blaze: 10,
                buff: [{ id: 'riluo', n: '日焰', to: 'self', d: 30, mods: { 'dpst:fz': .2 } }] },
      lib:    { n: '共鸣解放·重燃', ty: 'lib', m: 318.52, t: 0, ce: 20, cd: 25, tag: ['lib'], blaze: 50, blazeMax: 150 },
      slash:  { key: '普攻', n: '重斩一轮（破晓·黎明·夜袭）', ty: 'heavy', st: 'fz', bc: 1, m: [49.71, 119.29, 29.83, 148.43 * 2, 33.93, 46.65 * 2, 51.7 * 2, 15.91 * 2, 79.53, 7.96 * 2, 27.84, 139.17], t: 3.9, ce: 21, uses: 3, useBlaze: [35, 40, 9.95] }, /* 共鸣解放的“灼焰形态普攻倍率提升 25%”只管普攻，重斩是重击伤害，不吃（按公开数据的技能占比核对过） */
      end:    { n: '共鸣解放·最后一击', ty: 'lib', m: [191.12, 1082.96], t: 0, ce: 10, tag: ['lib'] },
      outro:  { n: '延奏·未来的灯塔', ty: 'outro', st: 'fz', m: 150, t: 0, tag: ['outro'], useEmber: .1, buff: [{ id: 'dengta', n: '未来的灯塔', to: 'team', notSelf: 1, d: 20, mods: { 'dpel:衍射': .2 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'e', 'b3', 'target', 'lib', 'echo', 'slash', 'slash', 'end', 'outro'],
    /* 6 链：【焰光】低于 70 点时回复 70 点，灼焰形态里能多打一轮重斩 */
    comboSeq: { n: 6, combo: ['intro', 'e', 'b3', 'target', 'lib', 'echo', 'slash', 'slash', 'slash', 'end', 'outro'] },
    gear: { weapon: '焰光裁定', set: '此间永驻之光', echo: '荣光节使', c4: 'cr', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 32, cd: 72, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'heavy' },
  },
  cantarella: {
    name: '坎特蕾拉', el: '湮灭', weapon: '音感仪', hp: 11600, atk: 400, def: 1099,
    node: { atk: .12, cr: .08 }, passive: {}, echoCe: 6, onEcho: [{ id: 'du', n: '「毒」', to: 'self', d: 10, max: 2, mods: { 'el:湮灭': .06 } }],
    acts: {
      intro:  { n: '变奏·点水', ty: 'intro', m: 42.25 * 4, t: .9, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      basic:  { n: '普攻 1-3', ty: 'basic', m: [79.53, 36.44 * 4, 72.57 * 2], t: 1.15, ce: 9.3, uses: 3 },
      b3:     { n: '普攻 3', ty: 'basic', m: 72.57 * 2, t: .3, ce: 3.7 },
      e:      { n: '翩跹', ty: 'skill', m: 73.6 * 2, t: .6, ce: 10, est: 1, cd: 6, tag: ['cast'] },
      lib:    { n: '共鸣解放·陷溺', ty: 'basic', m: 376, t: 0, ce: 20, cd: 25, tag: ['lib'], echoCast: 1, tick: { n: '弥漫（协同）', ty: 'basic', m: 14.54, count: 21, coord: 1 } },
      dive:   { n: '重击·浮潜幻海', ty: 'heavy', m: 53.05 * 2, t: .35, ce: 3.3 },
      sting:  { key: '普攻', n: '蛰幻 1-3', ty: 'basic', m: [35.33 * 3, 62.93 * 2, 64.62 * 4], t: 1.75, ce: 12.4, uses: 3, tag: ['heal'] },
      drain:  { key: '共鸣技能', n: '感知汲取', ty: 'basic', m: 667.99 * 2, t: .9, ce: 12, cd: 18, tag: ['cast', 'heal'], echoCast: 1 },
      flick:  { n: '斑驳幻梦＋惊醒', ty: 'skill', m: 196.23, t: .6, ce: 10, est: 1, cd: 12, tag: ['cast'], echoCast: 1, also: [{ n: '惊醒', ty: 'basic', m: 198.81 }] },
      outro:  { n: '延奏·柔软触手', t: 0, tag: ['outro'], buff: [{ id: 'chushou', n: '柔软触手', to: 'next', d: 14, leave: 1, mods: { 'dpel:湮灭': .2, 'dpty:skill': .25 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'b3', 'e', 'lib', 'dive', 'flick', 'sting', 'drain', 'echo', 'outro'],
    gear: { weapon: '海的呢喃', set: '幽夜隐匿之帷', echo: '罗蕾莱', c4: 'cr', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 40, cd: 56, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'basic' },
  },
  brant: {
    name: '布兰特', el: '热熔', weapon: '迅刀', hp: 11675, atk: 375, def: 1307,
    node: { atk: .12, cr: .08 }, passive: { 'el:热熔': .15 },
    /* 共鸣效率超过 150% 的部分转攻击：平时每 1% 给 12 点，燃焰状态 20 点 */
    erAtk: { over: 1.5, per: 12, max: 1560, buff: 'ranyan', per2: 20, max2: 2600 },
    acts: {
      intro:  { n: '变奏·为我！', ty: 'intro', m: [202.79, 50.7], t: 1.5, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .7, est: 1 },
      e:      { n: '起锚！', ty: 'skill', m: [200.35, 133.57], t: .4, ce: 10, cd: 4, tag: ['cast'] },
      lib:    { n: '共鸣解放·直到世界尽头', ty: 'lib', m: [85.06 * 4, 340.21], t: 0, ce: 20, cd: 24, tag: ['lib', 'heal'], buff: [{ id: 'ranyan', n: '燃焰', to: 'self', d: 12, hide: 1, mods: {} }] },
      air:    { n: '空中攻击 2-4（长按）', ty: 'basic', m: [32.87 * 6, 92.95, 28.17 * 6, 92.95, 101.53, 25.39 * 3, 76.15], t: 3.85, ce: 29, uses: 3, tag: ['heal'] },
      ash:    { key: '共鸣技能', n: '火焰归亡曲', ty: 'basic', m: [47.22 * 2, 94.44, 188.87 * 2, 1322.09], t: 1.9, ce: 50, tag: ['cast'], dropAfter: 'ranyan' },
      outro:  { n: '延奏·航向确定！', t: 0, tag: ['outro'], buff: [{ id: 'hangxiang', n: '航向确定', to: 'next', d: 14, leave: 1, mods: { 'dpel:热熔': .2, 'dpty:skill': .25 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'lib', 'echo', 'air', 'ash', 'outro'],
    gear: { weapon: '不灭航路', set: '无惧浪涛之勇', echo: '叹息古龙', c4: 'cr', c3a: 'er', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 12, fatk: 80, er: 38, ty: 8 }, sty: 'basic' },
  },
  lupa: {
    name: '露帕', el: '热熔', weapon: '长刃', hp: 11912, atk: 387, def: 1185,
    node: { atk: .12, cr: .08 }, passive: {},
    acts: {
      intro:  { n: '变奏·你在看哪里？', ty: 'intro', m: [29.76, 42.16 * 4], t: .55, ce: 10, tag: ['intro'] },
      intro2: { n: '变奏·你无法逃离！', ty: 'lib', m: [793.57, 49.6 * 4], t: 1.1, ce: 10, tag: ['intro'], needHunt: 1 },
      echo:   { n: '声骸技能', echo: 1, t: .7, est: 1 },
      basic:  { n: '普攻 1-4', ty: 'basic', m: [22.52 * 2, 45.04, 90.08, 78.84, 13.14 * 6, 73.87 * 2, 49.25 * 2], t: 2.8, ce: 17.3, uses: 4 },
      e1:     { n: '围猎', ty: 'skill', m: 140.77, t: .45, ce: 4.2, cd: 12, tag: ['cast'] },
      e2:     { n: '凶噬', ty: 'skill', m: 313.61 * 1.5, t: .75, tag: ['cast'], buff: [RANQI] },
      lib:    { n: '共鸣解放·荣光欢酣于火', ty: 'lib', m: 820.44, t: 0, ce: 20, cd: 20, tag: ['lib'], buff: [RANQI], hunt: 35 },
      foe:    { n: '破敌', ty: 'skill', m: 304.46, t: .8, ce: 20, tag: ['cast'] },
      air:    { n: '空中攻击 1-2', ty: 'basic', m: [76.73, 77.23, 19.31 * 4], t: .6, ce: 6.9, uses: 2 },
      strike: { n: '空中攻击·焰袭', ty: 'heavy', m: 28.48 * 2, t: .85, ce: 10, buff: [RANQI] },
      claw:   { n: '重击·锐爪', ty: 'heavy', m: [72.15, 18.04 * 4, 96.19], t: 1.25, ce: 10, buff: [RANQI] },
      dance:  { n: '狼舞的决意·极', ty: 'lib', m: [75.63, 56.72 * 4, 453.75], t: 1.7, ce: 30, tag: ['cast'], buff: [RANQI],
                react: { n: '让火焰延燃赛场（协同）', ty: 'skill', on: { lib: 211.75 }, gap: 1, count: 1, d: 8, others: 1 } },
      outro:  { n: '延奏·搭档啊，与我并肩', t: 0, tag: ['outro'], buff: [{ id: 'bingjian', n: '与我并肩', to: 'next', d: 14, leave: 1, mods: { 'dpel:热熔': .2, 'dpty:basic': .25 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro2', 'lib', 'foe', 'echo', 'air', 'strike', 'claw', 'dance', 'outro'],
    gear: { weapon: '焰痕', set: '奔狼燎原之焰', echo: '荣耀狮像', c4: 'cr', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 40, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'lib' },
  },
  cartethyia: {
    name: '卡提希娅', el: '气动', weapon: '迅刀', hp: 14800, atk: 312, def: 611,
    node: { hp: .12, cr: .08 }, passive: {}, perEr: 1,
    acts: {
      intro:  { n: '变奏·为潮水的过去', ty: 'intro', base: 'hp', m: [2.08 * 3, 6.24], t: .6, ce: 10, tag: ['intro'], er: 2 },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      b24:    { n: '普攻 2-4', ty: 'basic', base: 'hp', m: [3.94 * 2, 5.25, 4.28 * 4, 2.52 * 3, 7.54], t: 2.4, ce: 9.3, uses: 3, er: 1 },
      e:      { n: '此剑以人之名', ty: 'basic', base: 'hp', m: [6.89 * 3, 8.86], t: 1, ce: 10, cd: 14, tag: ['cast'], er: 2 },
      air:    { n: '空中攻击（收回三剑）', ty: 'basic', st: 'er', base: 'hp', m: 11.29 * 3, t: .7, ce: 1.9 },
      trans:  { n: '共鸣解放·化身芙露德莉斯', t: .3, ce: 10, est: 1, cd: 25, tag: ['lib'], buff: [{ id: 'xianhua', n: '显化', to: 'self', d: 12, fast: 1, mods: { 'dpst:er': .5 } }] },
      f1:     { n: '此剑为潮浪之意', ty: 'skill', base: 'hp', m: [1.86 * 4, 17.36], t: .9, ce: 10, cd: 14, tag: ['cast'] },
      f2:     { n: '凭风斩浪破敌', ty: 'skill', base: 'hp', m: [1.86 * 2, 7.03 * 3], t: .85, ce: 10, tag: ['cast'], settle: 1 },
      f35:    { n: '芙露德莉斯·普攻 3-5', ty: 'basic', base: 'hp', m: [2.13 * 3, 4.26, 2.74 * 5, 7.2, 28.8], t: 2.15, ce: 9.1, uses: 3, settle: 1 },
      f15:    { n: '芙露德莉斯·普攻 1-5', ty: 'basic', base: 'hp', m: [6.49, 3.63, 1.82 * 3, 2.13 * 3, 4.26, 2.74 * 5, 7.2, 28.8], t: 3.15, ce: 12.8, uses: 5, settle: 1 },
      blade:  { n: '共鸣解放·看潮怒风哮之刃', ty: 'lib', base: 'hp', m: 13.12 * 7, t: 0, ce: 20, tag: ['lib'], perErDp: .2, clearEr: 1 },
      outro:  { n: '延奏·听风潮为你祝颂', t: 0, tag: ['outro'], buff: [{ id: 'fengchao', n: '听风潮祝颂', to: 'team', notSelf: 1, d: 20, mods: { 'dpel:气动': .175 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'b24', 'e', 'air', 'echo', 'trans', 'f1', 'f2', 'f35', 'f15', 'blade', 'outro'],
    gear: { weapon: '不屈命定之冠', set: '愿戴荣光之旅', echo: '共鸣回响·芙露德莉斯', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'hp', s: { cr: 40, cd: 72, hp: 18, atk: 0, fatk: 0, er: 20, ty: 16 }, sty: 'basic' },
  },
  ciaccona: {
    name: '夏空', el: '气动', weapon: '佩枪', hp: 12237, atk: 375, def: 1197,
    node: { atk: .12, cd: .16 }, passive: {},
    acts: {
      intro:  { n: '变奏·随风漫游', ty: 'intro', m: 189.11, t: .65, ce: 10, tag: ['intro'], er: 1 },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      b24:    { n: '普攻 2-4', ty: 'basic', m: [48.91, 24.46 * 2, 65.21, 33.02 * 4, 61.14 * 4], t: 1.95, ce: 26.5, uses: 3, er: 1 }, /* 普攻第 4 段附加 1 层风蚀 */
      e:      { n: '谐律速奏', ty: 'skill', m: 40.39 * 4, t: .6, ce: 15, cd: 10, tag: ['cast'], er: 1, buff: [DUZOU] },
      heavy:  { n: '重击·四拍重奏', ty: 'heavy', m: [31.41 * 10, 314.03], t: .75, ce: 25, mods: { all: .3 }, er: 1 },
      lib:    { n: '共鸣解放·歌者的三重华彩', ty: 'lib', m: 1100.42, t: .1, ce: 20, cd: 20, tag: ['lib'],
                buff: [DUZOU],
                tick: { n: '三重华彩·主音', ty: 'lib', m: 6.12 * 20, count: 10, gap: 3, er: 1, back: 1 } },
      outro:  { n: '延奏·风之歌', t: 0, tag: ['outro'], buff: [{ id: 'fengge', n: '夏空延奏·风蚀加深', to: 'team', d: 30, mods: { 'dpst:er': 1 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'b24', 'e', 'b24', 'heavy', 'echo', 'lib', 'outro'],
    gear: { weapon: '林间的咏叹调', set: '流云逝尽之空', echo: '共鸣回响·芙露德莉斯', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 32, cd: 56, atk: 18, fatk: 80, er: 30, ty: 16 }, sty: 'lib' },
  },
  phrolova: {
    name: '弗洛洛', el: '湮灭', weapon: '音感仪', hp: 10775, atk: 437, def: 1136,
    node: { atk: .12, cr: .08 }, passive: {}, stackStart: 10,
    /* after：赫卡忒的强化攻击。弗洛洛指挥期间，队友每放一个不同名的声骸技能触发一次，每次 +1 层余响（每层 2.5% 暴伤，超过 24 层每层 1%） */
    after: { n: '赫卡忒·强化攻击', ty: 'echo', m: [104.38, 243.55] },
    acts: {
      intro:  { n: '变奏·永生组歌', ty: 'skill', m: 596.43, t: 1, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .7, est: 1 },
      b12:    { n: '普攻 1-2', ty: 'basic', m: [53.45 * 2, 95.43], t: .8, ce: 6.4, uses: 2 },
      b3:     { n: '普攻 3', ty: 'basic', m: 32.69 * 6, t: 1, ce: 6.2 },
      e1:     { n: '稍纵即逝的梦呓', ty: 'skill', m: 105.97 * 2, t: .3, ce: 10, cd: 12, tag: ['cast'] },
      e2:     { n: '永不消逝的梦呓', ty: 'skill', m: [23.21 * 4, 46.41, 324.82], t: .65, ce: 10, tag: ['cast'] },
      e3:     { n: '亡与死的乐章', ty: 'skill', m: [37.88 * 4, 117.83 * 3], t: 1.5, ce: 10, tag: ['cast'] },
      coda:   { key: '重击', n: '谱曲终末', ty: 'skill', m: [33.01 * 2, 12.38 * 8, 495.1], perAfter: 82.55, t: 2.3, ce: 40, cd: 25, tag: ['cast'], echoCast: 1 },
      lib:    { n: '共鸣解放·往日深渊的圆舞曲', t: .5, ce: 20, est: 1, tag: ['lib'], maestro: 24,
                buff: [{ id: 'zhihui', n: '指挥·攻击提升', to: 'self', d: 24, back: 1, mods: { atk: 1.2 } }],
                tick: { n: '赫卡忒·普攻', ty: 'echo', m: 27.84, count: 24, back: 1 } },
      outro:  { n: '延奏·未尽之曲', t: 0, tag: ['outro'], buff: [{ id: 'fllyz', n: '弗洛洛延奏', to: 'next', d: 14, leave: 1, mods: { 'dpel:湮灭': .2, 'dpty:heavy': .25 } }] },
      wait:   { n: '等待', t: .5 },
    },
    echoFix: 1, /* 声骸技能会让下一枚乐声变彩乐，要在中途放 */
    combo: ['intro', 'b3', 'e3', 'echo', 'e1', 'e2', 'b12', 'b3', 'e3', 'coda', 'lib', 'outro'],
    gear: { weapon: '幽冥的忘忧章', set: '失序彼岸之梦', echo: '梦魇·赫卡忒', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 72, atk: 18, fatk: 80, er: 0, ty: 16 }, sty: 'skill' },
  },
  augusta: {
    name: '奥古斯塔', el: '导电', weapon: '长刃', hp: 10300, atk: 462, def: 1112,
    node: { atk: .12, cr: .08 }, passive: {}, shieldEach: 1,
    acts: {
      intro:  { n: '变奏', ty: 'intro', m: 99.41 * 2, t: 1.05, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .7, est: 1 },
      basic:  { n: '普攻 1-4', ty: 'basic', m: [57.46, 67 * 2, 65.61 * 3, 64.63 * 3], t: 2.4, ce: 14.7, uses: 4 },
      spin:   { n: '重击·旋切', ty: 'heavy', m: 141.72 * 3, t: .75, ce: 8.9 },
      rise:   { n: '重击·升拳', ty: 'heavy', m: 178.93 * 2, t: .5, ce: 7.5 },
      e:      { n: '斩锋', ty: 'skill', m: 170.62 * 3, t: .72, ce: 10, cd: 8, tag: ['cast'] },
      lib:    { n: '共鸣解放·誓锋不殒', ty: 'heavy', m: [32.99 * 4, 131.94 * 3, 571.7], t: 1.42, ce: 20, cd: 25, tag: ['lib'] },
      sun1:   { n: '不败恒阳·迅击', ty: 'skill', m: 139.17 * 2, t: .65, ce: 7, tag: ['cast'] },
      sun2:   { n: '不败恒阳·跃空', ty: 'skill', m: [222.67, 27.84 * 2], t: .97, ce: 7, tag: ['cast'] },
      sun3:   { n: '不败恒阳·落袭', ty: 'heavy', m: [86.6, 779.24], t: 1.15, ce: 7, tag: ['cast'] },
      blaze:  { n: '赫日威临·烈阳 ×9', ty: 'heavy', m: 119.29 * 9, t: 2.5, est: 1, ce: 8, cd: 25, tag: ['lib'], uses: 9, buff: [{ id: 'wangjie', n: '王之界域', to: 'team', d: 30, hide: 1, realm: 1, mods: {} }] },
      finish: { n: '赫日威临·不朽者之肃', ty: 'heavy', m: [49.71 * 3, 37.28 * 3, 954.29, 37.28], t: .5, est: 1, ce: 20, tag: ['lib'], dropAfter: 'zhongyuan' },
      outro:  { n: '延奏·不屈者的战歌', t: 0, tag: ['outro'], buff: [{ id: 'zhange', n: '不屈者的战歌', to: 'next', d: 14, leave: 1, mods: { dp: .15 } }, { id: 'zhongyuan', n: '以众愿为冕', to: 'self', d: 60, mods: { 'el:导电': .15 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'spin', 'e', 'rise', 'lib', 'sun1', 'sun2', 'sun3', 'blaze', 'finish', 'echo', 'outro'],
    gear: { weapon: '驭冕铸雷之权', set: '荣斗铸锋之冠', echo: '伪作的神王', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 44, cd: 72, atk: 18, fatk: 80, er: 10, ty: 16 }, sty: 'heavy' },
  },
  iuno: {
    name: '尤诺', el: '气动', weapon: '臂铠', hp: 10525, atk: 450, def: 1124,
    node: { atk: .12, cr: .08 }, passive: {},
    acts: {
      intro:  { n: '变奏', ty: 'intro', m: [15.91 * 7, 47.72], t: 1.27, ce: 10, tag: ['intro'], shield: 1, buff: [{ id: 'cangbai', n: '苍白死光', to: 'self', d: 10, max: 10, add: 5, leave: 1, mods: { dp: .04 } }] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      e:      { n: '原初的律动', ty: 'basic', m: [18.65 * 7, 130.52], t: .97, ce: 6, cd: 6, tag: ['cast'], shield: 1 },
      lib:    { n: '共鸣解放·溺失月海', ty: 'lib', m: 1093.46, t: 0, ce: 20, cd: 25, tag: ['lib'], shield: 1, buff: [{ id: 'cangbai', n: '苍白死光', to: 'self', d: 10, max: 10, add: 5, leave: 1, mods: { dp: .04 } }] },
      bow:    { key: '重击', n: '流变·月弓', ty: 'lib', m: 250.51, t: 1.17, ce: 7, shield: 1 },
      arc:    { n: '越限的弦引（强化）', ty: 'lib', m: 319.19 * 2, t: .83, ce: 18, cd: 10, charge: 2, tag: ['cast', 'heal'], shield: 1 },
      b13:    { n: '月弓·普攻 1-3（强化）', ty: 'lib', m: [205.97, 95.43 * 3, 266.41 * 2], t: 1.53, ce: 33, uses: 3, tag: ['heal'], shield: 3 },
      full:   { n: '至臻的完满', ty: 'lib', m: 159.05, t: 1.1, cd: 25, tag: ['heal'], shield: 1,
                buff: [{ id: 'manyue', n: '满月领域', to: 'team', d: 30, hide: 1, mods: {}, moon: { id: 'cangbai', n: '苍白死光', to: 'self', d: 10, max: 10, leave: 1, mods: { dp: .04 } } }] },
      outro:  { n: '延奏', ty: 'outro', m: 100, t: 0, tag: ['outro'], buff: [{ id: 'ynyz', n: '尤诺延奏', to: 'next', d: 14, leave: 1, mods: { 'dpty:heavy': .5 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'echo', 'e', 'lib', 'bow', 'arc', 'b13', 'arc', 'full', 'outro'],
    gear: { weapon: '万物持存的注释', set: '荣斗铸锋之冠', echo: '海之女', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'lib' },
  },
  galbrena: {
    name: '嘉贝莉娜', el: '热熔', weapon: '佩枪', hp: 10300, atk: 462, def: 1112,
    node: { atk: .12, cd: .16 }, passive: {}, fire: 1,
    /* fire：队伍每放一个不同名的声骸技能 +8 余火（上限 40），恶魔位格的攻击每点 +1.5% 伤害（perFire），退出时清空 */
    acts: {
      intro:  { n: '变奏', ty: 'intro', m: 94.12, t: .85, ce: 10, tag: ['intro'], buff: [NEIRAN, SHILIE] },
      echo:   { n: '声骸技能', echo: 1, t: .7, est: 1 },
      b24:    { n: '普攻 2-4', ty: 'heavy', m: [131.53, 142.98], also: [{ n: '普攻 4', ty: 'echo', m: 177.86 }], t: 1.65, ce: 5, uses: 2, buff: [NEIRAN, SHILIE] },
      b23:    { n: '普攻 2-3', ty: 'heavy', m: [131.53, 142.98], t: 1.15, ce: 3, uses: 2 },
      e:      { n: '迫近', ty: 'heavy', m: 35.78, t: .28, ce: 2.2, cd: 5, tag: ['cast'], buff: [NEIRAN, SHILIE] },
      asc:    { n: '恶翼扬升', ty: 'heavy', m: 103.14, t: .37, ce: 10, cd: 13, tag: ['cast'], buff: [NEIRAN, SHILIE] },
      lib:    { n: '共鸣解放·炼净', ty: 'echo', m: [110.9, 90.74 * 11], t: 0, ce: 20, cd: 25, tag: ['lib'], buff: [SHILIE, { id: 'lianjing', n: '炼净·倍率提升', to: 'self', d: 14, leave: 1, mods: {} }] },
      d25:    { n: '炽天猎杀 2-5', ty: 'heavy', m: [139.19, 243.17], also: [{ n: '炽天猎杀 4-5', ty: 'echo', m: [181.47, 224.27], mulIf: ['lianjing', 1.85], perFire: 1 }], t: 3.7, ce: 32, uses: 2, perFire: 1, mulIf: ['lianjing', 1.85], buff: [NEIRAN, SHILIE] },
      d35:    { n: '炽天猎杀 3-5', ty: 'heavy', m: 243.17, also: [{ n: '炽天猎杀 4-5', ty: 'echo', m: [181.47, 224.27], mulIf: ['lianjing', 1.85], perFire: 1 }], t: 3.08, ce: 25, perFire: 1, mulIf: ['lianjing', 1.85], buff: [NEIRAN, SHILIE] },
      outro:  { n: '延奏', ty: 'outro', m: 795, t: 0, tag: ['outro'], fireEnd: 1 },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'b24', 'b23', 'e', 'asc', 'echo', 'lib', 'd25', 'd35', 'outro'],
    gear: { weapon: '光影双生', set: '焚羽猎魔之影', echo: '蚀脊龙', c4: 'cr', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 40, cd: 72, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'heavy' },
  },
  qiuyuan: {
    name: '仇远', el: '气动', weapon: '迅刀', hp: 12237, atk: 375, def: 1197,
    node: { atk: .12, cr: .08 }, passive: {}, onEcho: [{ id: 'jinyao', n: '金药玉馔', to: 'self', d: 20, mods: { atk: .1 } }],
    acts: {
      intro:  { n: '变奏·攻其必救', ty: 'heavy', m: [47.75, 47.72, 143.15], t: 1.13, ce: 10, tag: ['intro'], buff: [{ id: 'zhuzhao', n: '竹照', to: 'team', d: 30, mods: { 'ty:echo': .3 } }] },
      echo:   { n: '声骸技能', echo: 1, t: .7, est: 1 },
      /* 无变奏起手：普攻第 3 段 +100【挑灯问剑】，满 200 后普攻变答剑·质黑相青、每段 +100，攒满 600 进【淋漓醉墨】 */
      b13:     { n: '普攻 1-3', ty: 'basic', m: [41.76, 34.8 * 2, 24.64 * 4 + 65.69], t: 1.6, ce: 14 },
      ink14:   { key: '普攻', n: '答剑·质黑相青 1-4', ty: 'heavy', m: [59.65 * 2, 55.65 * 2 + 74.2, 14.58 * 5 + 72.87, 172.37], t: 2.3, ce: 24, uses: 4 },
      ink:    { key: '普攻', n: '质黑相青 3-4', ty: 'heavy', m: [145.77, 172.37], t: 1.15, ce: 15.4, uses: 2 },
      e:      { n: '穿林打叶', ty: 'echo', m: 71.84 * 3, t: 1.02, ce: 10, cd: 14, tag: ['cast'] },
      h1:     { key: '长按普攻', forte: 1, n: '答剑·弦歌不辍', ty: 'heavy', m: 457.2 * 1.5, t: 1.43, ce: 14.8, echoCast: 1 },
      h2:     { key: '长按普攻', forte: 1, n: '答剑·割股之心', ty: 'heavy', m: 209.67 * 1.5, t: .48, ce: 6.8, echoCast: 1 },
      h3:     { key: '长按普攻', forte: 1, n: '答剑·忠烈死节', ty: 'heavy', m: 217.7 * 1.5, t: .53, ce: 37, echoCast: 1 },
      h1b:    { key: '长按普攻', forte: 1, n: '答剑·弦歌不辍（荷蓑出林后）', ty: 'heavy', m: 457.2 + 600, t: 1.43, ce: 14.8, seq: 3, echoCast: 1 },
      h2b:    { key: '长按普攻', forte: 1, n: '答剑·割股之心（荷蓑出林后）', ty: 'heavy', m: 209.67 + 600, t: .48, ce: 6.8, seq: 3, echoCast: 1 },
      h3b:    { key: '长按普攻', forte: 1, n: '答剑·忠烈死节（荷蓑出林后）', ty: 'heavy', m: 217.7 + 600, t: .53, ce: 67, seq: 3, echoCast: 1 },
      hesuo:  { key: '共鸣技能', forte: 1, n: '荷蓑出林（3 链）', ty: 'echo', m: 500, t: 1, ce: -30, est: 1, cd: 20, seq: 3, needCon: 1, tag: ['cast'], echoCast: 1 },
      lib:    { n: '共鸣解放·万钧一断', ty: 'echo', m: 795.24, t: 0, ce: 20, cd: 25, tag: ['lib'], critCd: { id: 'wanjun', n: '万钧一断·暴伤', to: 'team', cond: 'on', d: 30 } },
      outro:  { n: '延奏·出其不趋', ty: 'echo', m: 100, t: 0, tag: ['outro'], buff: [{ id: 'qyyz', n: '出其不趋', to: 'next', d: 14, leave: 1, mods: { 'dpty:echo': .5 } }] },
      wait:   { n: '等待', t: .5 },
    },
    /* 大招给全队加暴伤，放在答剑前面 */ combo: ['intro', 'echo', 'lib', 'ink', 'e', 'h1', 'h2', 'h3', 'outro'],
    openIn: ['b13', 'b13', 'ink14'], openDrop: ['ink'], openB: 2,
    comboSeq: { n: 3, combo: ['intro', 'echo', 'lib', 'ink', 'e', 'h1', 'h2', 'h3', 'hesuo', 'ink', 'h1b', 'h2b', 'h3b', 'outro'] },
    gear: { weapon: '裁竹', set: '息界同调之律', echo: '共鸣回响·芬莱克', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 32, cd: 64, atk: 18, fatk: 80, er: 30, ty: 16 }, sty: 'heavy' },
  },
  chisa: {
    name: '千咲', el: '湮灭', weapon: '长刃', hp: 10775, atk: 437, def: 1136,
    node: { atk: .12, cr: .08 }, passive: { ign: .18 },
    thread: { id: 'xuxian', n: '虚湮之线', to: 'self', d: 15, mods: { ign: .18, ignst: .18 } },
    acts: {
      intro:  { n: '变奏·鸣响·再临', ty: 'intro', m: 95.43, t: .65, ce: 10, tag: ['intro'], buff: [ZHONGDIAN], snare: 30 },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      b2:     { n: '普攻 2', ty: 'basic', m: 95.45, t: .35, ce: 3, est: 1 },
      lunge:  { key: '普攻', n: '纷裂贯穿', ty: 'basic', m: 151.1, t: .97, ce: 6.4 },
      snip:   { key: '普攻', n: '断命之铗', ty: 'lib', m: [149.06, 47.78], t: 1.1, ce: 5, tag: ['heal'] },
      e:      { n: '解弦之眼', ty: 'skill', m: 35.79, t: .2, ce: 1.5, cd: 12, tag: ['cast'], snare: 30 },
      lib:    { n: '共鸣解放·即刻·归无', ty: 'lib', m: 954.29, t: 0, ce: 20, cd: 25, tag: ['lib', 'heal'], buff: [ZHONGDIAN] },
      loop:   { n: '齿轨轮回', ty: 'skill', m: 17.45 * 8, t: 1.3, ce: 5.9, tag: ['cast'], snare: 30 },
      blitz:  { key: '普攻', n: '锯环·疾攻 2-3', ty: 'lib', m: [10.64 * 10 * 2.2, 15.98 * 8 * 2.2], t: 2.15, ce: 9 },
      erad:   { key: '长按普攻', n: '锯环·终结', ty: 'lib', m: (257.67 + 259) * 2.2, t: 1.08, ce: 49.8, shieldAll: 1 },
      outro:  { n: '延奏·解弦式第零定律', t: 0, tag: ['outro'], buff: [{ id: 'zhongyan', n: '拖曳终焉之弦', to: 'team', d: 20, capUp: 1, mods: { dr: 0 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'b2', 'lunge', 'snip', 'echo', 'lib', 'loop', 'blitz', 'erad', 'outro'],
    gear: { weapon: '昙切', set: '命理崩毁之弦', echo: '共鸣回响·鸣式·利维亚坦', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'lib' },
  },
  lynae: {
    name: '琳奈', el: '衍射', weapon: '佩枪', hp: 12237, atk: 375, def: 1197,
    node: { atk: .12, cr: .08 }, passive: { tbb: .1 }, shifts: 1, tune: { n: '震谐响应·光谱解析', m: 1880.75 },
    acts: {
      intro:  { n: '变奏·来点儿颜色瞧瞧', ty: 'intro', m: 22.48 * 10, t: .75, ce: 22, tag: ['intro'], shift: 1, buff: [{ id: 'lnzx', n: '自适应光学', to: 'self', d: 9, mods: { 'el:衍射': .25 } }] },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      basic:  { n: '普攻 1-3', ty: 'basic', m: [86.19, 52.39 * 3, 123.37], t: 1.5, ce: 19.5, uses: 3 },
      lib:    { n: '共鸣解放·爆炸喷涂', ty: 'lib', m: 87.48 * 10, t: 0, ce: 20, cd: 25, tag: ['lib'], buff: [{ id: 'penzuo', n: '爆炸喷涂·全伤害', to: 'team', d: 30, mods: { all: .24 } }] },
      tomor:  { n: '向着多彩的明天！', ty: 'basic', m: [8.38 * 12, 10.05 * 10], t: 2, ce: 19.4 },
      e:      { n: '琳奈式创想', ty: 'skill', m: [139.31, 46.44 * 3], t: .75, ce: 9.8, cd: 6, tag: ['cast'] },
      spark:  { key: '长按普攻', forte: 1, n: '灵感碰撞·3 级', ty: 'basic', m: 277.78 * 2, t: 1.85, ce: 29.6 },
      leap:   { key: '跳跃', n: '幻光折跃 1-3', ty: 'basic', m: [33.8 * 3, 16.9 * 6, 13.1 * 8], t: 2.05, ce: 16.4, uses: 3, shift: 3 },
      impact: { key: '空中普攻', n: '视觉冲击', ty: 'basic', m: 1216.72, t: .7, ce: 14.6, cd: 25, shift: 2, buff: [{ id: 'bianran', n: '谐度破坏增幅 +40', to: 'team', d: 30, mods: { tbb: .4 } }] },
      outro:  { n: '延奏', ty: 'outro', m: 100, t: 0, tag: ['outro'], buff: [{ id: 'lnyz', n: '琳奈延奏', to: 'next', d: 14, leave: 1, mods: { dp: .15, 'dpty:lib': .25 } }] },
      wait:   { n: '等待', t: .5 },
    },
    /* 变奏回 100 点溢彩、琳奈式创想补到 120，长按普攻灵感碰撞进入绮彩巡游，三段幻光折跃攒 3 点本色放视觉冲击；大招放在最后，接向着多彩的明天！ */
    combo: ['intro', 'e', 'spark', 'leap', 'impact', 'echo', 'lib', 'tomor', 'outro'],
    /* 【溢彩】满了长按普攻放灵感碰撞进绮彩巡游，再跳三次幻光折跃攒 3 点【本色】，空中短按普攻放视觉冲击。无变奏起手先用普攻和琳奈式创想攒溢彩 */
    openIn: ['basic', 'e', 'spark'], openDrop: ['e', 'spark'], openB: 2,
    gear: { weapon: '溢彩荧辉', set: '逆光跃彩之约', echo: '海维夏', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 40, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'basic' },
  },
  mornye: {
    name: '莫宁', mark1: '宁', el: '热熔', weapon: '长刃', hp: 15375, atk: 287, def: 1356,
    node: { def: .152 }, passive: { er: .1, tbb: .1 }, tune: { n: '震谐响应·粒子射流', m: 298.22 },
    /* mark：队友打出谐度破坏后，目标受到的伤害按莫宁的共鸣效率提升，上限 40% */
    mark: { id: 'ganshe', n: '干涉标记', to: 'team', d: 8 },
    acts: {
      intro:  { n: '变奏·归敛', ty: 'intro', m: 202.79, t: .65, ce: 30, tag: ['intro', 'heal'], field: 1, also: [{ n: '谐振场', ty: 'lib', m: 39.77 * 5 }] },
      echo:   { n: '声骸技能', echo: 1, t: .7, est: 1 },
      basic:  { n: '广域观测 1-3', ty: 'basic', m: [13.92 * 4, 25.85 * 4, 9.31 * 4, 33.09 * 2], t: 1.7, ce: 26.5, uses: 3 },
      lib:    { n: '共鸣解放·临界协议', ty: 'lib', base: 'def', m: 522.33, t: 0, ce: 20, cd: 25, tag: ['lib', 'heal'], field: 1, erCrit: 1 },
      e:      { n: '分布式阵列', ty: 'skill', m: 39.77 * 4, t: .6, ce: 18, cd: 16, tag: ['cast', 'heal'] },
      heavy:  { n: '重击·反演', ty: 'heavy', m: 258.46, t: 1.3, ce: 12 },
      /* 无变奏起手用：基准模式普攻攒满静质量能，重击·位势转换进入广域观测模式并展开谐振场（静质量能每段回多少官方没有公布，按一套普攻估算） */
      b14:    { n: '普攻 1-4', ty: 'basic', m: [22.27 + 16.71 * 2, 23.86 * 2 + 17.9 * 4, 41.36 + 10.34 * 6, 135.2], t: 2.4, ce: 20, est: 1 },
      shift:  { n: '重击·位势转换', ty: 'heavy', m: [44.14, 99.02], t: 1, ce: 8, field: 1, also: [{ n: '谐振场', ty: 'lib', m: 39.77 * 5 }] },
      outro:  { n: '延奏·递归', t: 0, tag: ['outro'], buff: [{ id: 'digui', n: '递归', to: 'team', d: 30, mods: { dp: .25 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'basic', 'lib', 'e', 'heavy', 'echo', 'outro'], openIn: ['b14', 'shift'],
    gear: { weapon: '宙算仪轨', set: '星构寻辉之环', echo: '炉芯机骸', c4: 'cd', c3a: 'er', c3b: 'el', c1: 'atk', s: { cr: 20, cd: 40, atk: 10, fatk: 40, er: 40, ty: 8 }, sty: 'lib' },
  },
  aemeath: {
    name: '爱弥斯', el: '热熔', weapon: '迅刀', hp: 11025, atk: 425, def: 1148,
    node: { atk: .12, cr: .08 }, passive: { tbb: .1 }, shifts: 1, tune: { n: '震谐响应·星爆', m: 596.43 },
    /* 和达妮娅同队时按共鸣模态·聚爆（偏移改成附加聚爆效应，光翼共奏引爆聚爆），否则按震谐。震谐：每名能触发震谐的角色 +20% 暴伤，满 3 名时终结再加深 25%（full3）；聚爆：每名附加过聚爆的角色 +30% 暴伤，满 2 名时终结加深 25% */
    acts: {
      intro:  { n: '变奏·以旋律穿越长空', ty: 'intro', m: [13.46 * 2, 107.66], t: 1, ce: 10, tag: ['intro'], shift: 1 },
      echo:   { n: '声骸技能', echo: 1, t: .7, est: 1 },
      a34:    { n: '普攻·爱弥斯 3-4', ty: 'basic', m: [9.32 * 3, 18.63, 46.56, 6.73 * 5, 100.94], t: 1.25, ce: 8.3, uses: 2, shift: 2 },
      a24:    { n: '普攻·爱弥斯 2-4', ty: 'basic', m: [13.89, 20.84, 34.73, 9.32 * 3, 18.63, 46.56, 6.73 * 5, 100.94], t: 1.6, ce: 10.8, uses: 3, shift: 2 },
      m24:    { n: '普攻·机兵 2-4', ty: 'basic', m: [18.57, 74.26, 3.89 * 6, 81.54, 11.65, 40.38, 94.21], t: 2, ce: 12.4, uses: 3, shift: 2 },
      lib:    { n: '共鸣解放·过载', ty: 'lib', m: [200.8, 267.74 * 3], t: 0, ce: 20, cd: 25, tag: ['lib'] },
      duet1:  { n: '光翼共奏·登台', ty: 'lib', m: [17.9 * 4, 35.79 * 3, 178.93], t: 1.42, ce: 10, tag: ['cast'], duet: 10 },
      duet2:  { n: '光翼共奏·降临', ty: 'lib', m: [17.9, 14.92 * 6, 23.86 * 3, 59.65 * 3], t: 1.35, ce: 10, tag: ['cast'], duet: 10, eat: 1 },
      heavy:  { n: '重击·机兵·二段蓄力', ty: 'lib', m: 232, mods: { dp: 2 }, t: .7, ce: 8.3 },
      finale: { n: '共鸣解放·终结', ty: 'lib', m: 1789.29, t: 0, ce: 20, cd: 25, tag: ['lib'], full3: 1 },
      outro:  { n: '延奏', t: 0, tag: ['outro'], buff: [{ id: 'amsyz', n: '爱弥斯延奏', to: 'team', notSelf: 1, d: 20, mods: { dp: .1 } }], shiftDeep: { id: 'amsyz2', n: '爱弥斯延奏·附加偏移', to: 'self', d: 20, mods: { dp: .1 } } },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'a34', 'lib', 'echo', 'm24', 'tb', 'duet1', 'a24', 'duet2', 'heavy', 'finale', 'outro'],
    gear: { weapon: '永远的启明星', set: '长路启航之星', echo: '辛吉勒姆', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 72, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'lib' },
  },
  luuk: {
    name: '陆·赫斯', el: '衍射', weapon: '臂铠', hp: 10300, atk: 462, def: 1112,
    node: { atk: .12, cr: .08 }, passive: { tbb: .1 }, shifts: 1, tune: { n: '集谐', m: 0 },
    onShift: [{ id: 'bingyin', n: '无因之诊', to: 'self', d: 20, mods: { atk: .25 } }],
    acts: {
      intro:  { n: '变奏·注入黎明以前', ty: 'intro', m: 72.67 * 3, t: 1.25, ce: 22, tag: ['intro'], shift: 1 },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      e:      { n: '流金回潮', ty: 'skill', m: 201.2, t: .75, ce: 4.6, cd: 8, charge: 2, tag: ['cast'], shift: 1 },
      air23:  { n: '空中攻击 2-3（裁断）', ty: 'basic', m: [50.42 * 2, 74.92 * 2], t: 1.3, ce: 6.9, uses: 2, shift: 2 },
      air13:  { n: '空中攻击 1-3（裁断）', ty: 'basic', m: [57.46, 50.42 * 2, 74.92 * 2], t: 1.7, ce: 8.6, uses: 3, shift: 2 },
      ring:   { n: '斩杀日冕·环', ty: 'basic', m: [26.56 * 5 * 2.1, 88.53 * 2.1], t: 1.35, ce: 10, tag: ['cast'], shift: 1 },
      breach: { n: '斩杀日冕·破', ty: 'basic', m: 95.91 * 3 * 2.1, t: 1.35, ce: 10, tag: ['cast'], shift: 1 },
      glare:  { n: '斩杀日冕·曜', ty: 'basic', m: 354.11 * 2.1, t: 1.5, ce: 10, tag: ['cast'], shift: 1 },
      gavel:  { n: '判决大地裂响＋日髓阵列', ty: 'basic', m: [306.9 * 2.1, 153.45 * 2.1], t: .7, ce: 5 },
      lib:    { n: '共鸣解放·于永冻中释义', ty: 'basic', m: (745.54 + 49.71 * 5) * 1.75, t: 0, ce: 20, cd: 25, tag: ['lib'] },
      outro:  { n: '延奏', ty: 'outro', m: 500, t: 0, tag: ['outro'] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'echo', 'air23', 'ring', 'air13', 'breach', 'tb', 'air13', 'glare', 'gavel', 'lib', 'outro'],
    gear: { weapon: '白昼之脊', set: '流金溯真之式', echo: '双极·星升辉铳', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 40, cd: 72, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'basic' },
  },
  sigrika: {
    name: '西格莉卡', mark1: '格', el: '气动', weapon: '臂铠', hp: 10775, atk: 437, def: 1136,
    node: { atk: .12, cr: .08 }, passive: {},
    /* rune：队伍每放一个不同名的声骸技能 +10 日灵能量（上限 60）。施放时有 30 点就扣掉，倍率 +50%，并叠一层“天赋？”（加深 30%） */
    acts: {
      intro:  { n: '变奏·昭日的语源', ty: 'intro', m: 163.42, t: .8, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      b24:    { n: '普攻 2-4', ty: 'basic', m: [50.34 * 2, 33.41 * 2, 44.54, 41.36, 51.7 * 2, 62.03], t: 2.1, ce: 13.2, uses: 3 },
      eluc:   { n: '普攻·明悟', ty: 'echo', m: [61.56 * 3, 123.11], t: .45, ce: 5.2 },
      help:   { n: '日灵帮帮忙', ty: 'echo', m: [27.83 * 3, 194.77], t: .85, ce: 4.3, cd: 10, tag: ['cast'] },
      rune1:  { n: '重击·符语本源', ty: 'echo', m: 132.51, t: 1.27, ce: 7.5, rune: 1, also: [{ n: '符语链刃', ty: 'echo', m: [49.7 * 4, 66.26 * 3], rune: 1 }] },
      rune2:  { n: '重击·符语本源', ty: 'echo', m: 132.51, t: 1.27, ce: 7.5, rune: 1, also: [{ n: '符语爆破', ty: 'echo', m: [117.67, 205.92, 264.75], rune: 1 }] },
      lib:    { n: '共鸣解放', ty: 'echo', m: 861.43, t: 0, ce: 20, cd: 25, tag: ['lib'] },
      name:   { key: '长按共鸣技能', n: '我即语义', ty: 'echo', m: [302.87, 908.61], t: 2.3, ce: 30, cd: 25, tag: ['cast'], gifted: 1 },
      outro:  { n: '延奏·在这一瞬间', ty: 'outro', m: 795, t: 0, tag: ['outro'], sunEnd: 1 },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'echo', 'b24', 'eluc', 'rune1', 'lib', 'b24', 'help', 'rune2', 'name', 'outro'],
    gear: { weapon: '昭日译注', set: '听唤语义之愿', echo: '无铭探索者', c4: 'cr', c3a: 'el', c3b: 'atk', c1: 'atk', s: { cr: 40, cd: 64, atk: 18, fatk: 80, er: 38, ty: 0 }, sty: 'lib' },
  },
  lucilla: {
    name: '洛瑟菈', mark1: '瑟', el: '冷凝', weapon: '音感仪', hp: 12238, atk: 375, def: 1198,
    node: { atk: .12, cr: .08 }, passive: {},
    /* 有绯雪时按共鸣模态·霜渐计算（chafe 里的字段覆盖默认），否则按共鸣模态·声骸 */
    acts: {
      intro:  { n: '变奏·剪辑', ty: 'intro', m: 97.42, t: 1, ce: 14.1, tag: ['intro'], ch: 1 },
      echo:   { n: '声骸技能', echo: 1, t: .4, est: 1 },
      e:      { n: '追光', ty: 'skill', m: [82.35 * 2, 274.48, 109.8], t: 1.8, ce: 28.9, cd: 16, tag: ['cast'], buff: [{ id: 'manfang', n: '慢放·声骸技能', to: 'team', d: 30, mods: { 'ty:echo': .25 } }],
                chafe: { ch: 1, buff: [{ id: 'manfang2', n: '慢放·减冷凝抗', to: 'team', cond: 'on', d: 30, mods: { 'res:冷凝': .08 } }] } },
      lib:    { n: '共鸣解放·历历在目', ty: 'echo', m: 142.74, t: 0, ce: 20, cd: 25, tag: ['lib'], buff: [{ id: 'lili', n: '历历在目', to: 'self', d: 10, mods: { 'ty:echo': .3 } }, { id: 'bianjiao', n: '变焦·声骸技能暴伤', to: 'team', cond: 'on', d: 30, add: 4, max: 4, mods: { 'cdty:echo': .1 } }],
                chafe: { ty: 'basic', film: 10, buff: [{ id: 'lili', n: '历历在目', to: 'self', d: 10, mods: { 'ty:basic': .3 } }] } },
      trace:  { n: '溯念留形 1-3', ty: 'basic', m: [30.64, 45.95, 59.77, 89.65, 52.12 * 8], t: 2.8, ce: 17.3, uses: 3 },
      forget: { key: '普攻', n: '遗忘', ty: 'echo', m: 285.48 * 3, t: 0, ce: 0, echoNames: 3, chafe: { ty: 'basic', ch: 3, echoNames: 0 } },
      letgo:  { key: '普攻', n: '断舍离', ty: 'echo', m: [84.81 * 3, 593.64], t: 1.25, ce: 27.9, chafe: { ty: 'basic' } },
      outro:  { n: '延奏', t: 0, tag: ['outro'], buff: [{ id: 'lslyz', n: '洛瑟菈延奏', to: 'next', d: 14, leave: 1, mods: { 'dpty:echo': .5 } }],
                chafe: { buff: [{ id: 'lslyz2', n: '洛瑟菈延奏·霜渐加深', to: 'team', d: 30, mods: { 'dpst:ch': .6 } }] } },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'e', 'echo', 'lib', 'trace', 'forget', 'letgo', 'outro'],
    gear: { weapon: '存帧', set: '轻云出月', echo: '无常凶鹭', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 0, ty: 16 }, sty: 'basic' },
    gearWith: { hiyuki: { set: '雪落无声之愿', echo: '格洛犸图' } }, /* 霜渐模态（和绯雪同队）用雪落无声之愿＋首位格洛犸图；声骸模态用轻云出月＋首位无常凶鹭 */
  },
  hiyuki: {
    name: '绯雪', el: '冷凝', weapon: '迅刀', hp: 10300, atk: 462, def: 1112,
    node: { atk: .12, cr: .08 }, passive: {},
    /* ch：附加几次霜渐效应 */
    acts: {
      intro:  { n: '变奏·霜锋', ty: 'lib', m: 156.15, t: .9, ce: 10, tag: ['intro'], ch: 1 },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      /* 变奏霜锋回 200 点心念，接普攻·常世身第 3 段再回 100 点，满 300 才能放重击·寒簇 */
      b3:     { n: '普攻·常世身 3', ty: 'basic', m: [4.92 * 5, 98.37], t: .8, ce: 3, ch: 1 },
      heavy:  { n: '重击·寒簇', ty: 'lib', m: [79.31 * 2, 158.61], t: 1.75, ce: 10, ch: 1 },
      lib:    { n: '共鸣解放·预求我身·见心', ty: 'lib', m: 397.62, t: 0, ce: 20, cd: 25, tag: ['lib'], ch: 4, eatStatus: 1 },
      b15:    { n: '预求身·普攻 1-5', ty: 'lib', m: [49.27, 40.02 * 2, 25.16 * 4, 67.08, 29.93 * 5, 12.17, 109.47], t: 2.7, ce: 18.4, uses: 5, ch: 3 },
      b13:    { n: '预求身·普攻 1-3', ty: 'lib', m: [49.27, 40.02 * 2, 25.16 * 4, 67.08], t: 1.2, ce: 9.6, uses: 3, ch: 1 },
      e:      { n: '霜罚·白玉切', ty: 'skill', m: 66.01 * 4, t: .6, ce: 3, cd: 12, tag: ['cast'] },
      e2:     { n: '霜罚·落华', ty: 'skill', m: 64.02 * 5, t: .6, ce: 3, tag: ['cast'] },
      iai:    { n: '普攻·居合', ty: 'lib', m: [283.82, 47.31 * 4], t: .7, ce: 3.6, ch: 3, eatStatus: 1 },
      bitter: { n: '重击·枯霜', ty: 'lib', m: [15.41 * 8, 493.05], t: 0, ce: 10, ch: 1 },
      blade:  { n: '共鸣解放·预求我身·归刃', ty: 'lib', m: [198.81, 795.24, 795.24], t: 0, ce: 20, cd: 25, tag: ['lib'] },
      outro:  { n: '延奏·雪光祝福', t: 0, tag: ['outro'], buff: [{ id: 'xueguang', n: '雪光祝福', to: 'team', notSelf: 1, d: 20, mods: { 'dpel:冷凝': .2 } }] },
      wait:   { n: '等待', t: .5 },
    },
    /* 预求身普攻 1-5 攒满 300 点寒意，白玉切后长按共鸣技能（落华）进入居合架势，连放 3 次居合（每次 100 点），3 层淬寒·枯霜放重击·枯霜 */
    combo: ['intro', 'b3', 'heavy', 'lib', 'b15', 'e', 'e2', 'iai', 'iai', 'iai', 'bitter', 'echo', 'blade', 'outro'],
    gear: { weapon: '灼霜', set: '雪落无声之愿', echo: '共鸣回响·鸣式·虚造神型', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 72, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'lib' },
  },
  denia: {
    name: '达妮娅', el: '热熔', weapon: '音感仪', hp: 11025, atk: 425, def: 1148,
    node: { atk: .12, cd: .16 }, passive: { tbb: .1 }, shifts: 1, tune: { n: '集谐', m: 0 },
    /* 队里有陆·赫斯或清宵时按共鸣模态·集谐，否则按共鸣模态·聚爆（fb 是附加几层聚爆效应）；放逐第 2 段按消耗 3 枚黯核 */
    acts: {
      intro:  { n: '变奏·久疏问候！', ty: 'intro', m: 104.62, t: .6, ce: 10, tag: ['intro'], shift: 1, fb: 2 },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      b0:     { n: '布景·普攻 1-4', ty: 'basic', m: [32.69, 30.18 * 2, 25.49 * 3, 128], t: 2.6, ce: 14, est: 1, uses: 4 },
      b4:     { n: '布景·普攻 4', ty: 'basic', m: 128, t: .95, ce: 5.4, shift: 1, fb: 1 },
      e:      { n: '拟态泡泡', ty: 'skill', m: [17.42 * 3, 52.25], t: .1, ce: 24.4, cd: 20, tag: ['cast'] },
      lib:    { n: '共鸣解放·布景之形', ty: 'lib', m: 397.62, t: .15, ce: 20, cd: 25, tag: ['lib'], shift: 1, fb: 2, fbBuff: { id: 'dnfb', n: '熵变强化·热熔', to: 'team', d: 12, mods: { 'el:热熔': .3 } }, buff: [{ id: 'shangbian', n: '熵变强化', to: 'self', d: 12, mods: { atk: .3 } }] },
      b14:    { n: '幻灭·普攻 1-4', ty: 'lib', m: [36.51 * 1.5, 37.51 * 1.5, 14.07 * 6, 62.39 * 1.5, 35.54 * 1.5, 82.92 * 1.5], t: 1.35, ce: 13, uses: 4, shift: 2, fb: 2 },
      banish: { key: '共鸣技能', n: '放逐 1-2', ty: 'lib', m: [34.68 * 3, 112.01 * 5.5], t: 1.35, ce: 19, tag: ['cast'] },
      lib2:   { n: '共鸣解放·幻灭之形', ty: 'lib', m: 198.81 * 4, t: .7, ce: 20, cd: 25, tag: ['lib'], shift: 1, fb: 2, fbBuff: { id: 'dnfb', n: '熵变强化·热熔', to: 'team', d: 15, mods: { 'el:热熔': .3 } },
                buff: [{ id: 'yanse', n: '镂刻之色·谐度增幅', to: 'team', d: 30, mods: { tbb: .1 }, withMornye: { tbb: .5 } }],
                tick: { n: '蚀域', ty: 'lib', m: 136.33, count: 7, gap: 4, fb: 2 } },
      outro:  { n: '延奏', t: 0, tag: ['outro'], buff: [{ id: 'dnyyz', n: '达妮娅延奏', to: 'next', d: 16, leave: 1, mods: { dp: .15 }, ifShift: { dp: .4 } }], fbBuff: { id: 'dnfb3', n: '达妮娅延奏·聚爆加深', to: 'team', d: 30, mods: { 'dpst:fb': .6 } } },
      wait:   { n: '等待', t: .5 },
    },
    /* 满【虚质粒子】开大→放逐两段（+40【共形能量】）→普攻打满共形能量→强化大招；声骸要变身，留到退场 */ combo: ['intro', 'b4', 'e', 'lib', 'banish', 'b14', 'lib2', 'echo', 'outro'],
    openIn: ['e', 'b0', 'lib'], openDrop: ['b4', 'e', 'lib'], openB: 2,
    gearFb: { set: '斑驳粉饰之沫', echo: '共鸣回响·达妮娅' },
    gear: { weapon: '赝作的矮星', set: '剪心辑梦之影', echo: '迷胧幻蛾', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'lib' },
  },
  qingxiao: {
    name: '清宵', el: '气动', weapon: '迅刀', hp: 10300, atk: 462, def: 1112,
    node: { atk: .12, cd: .16 }, passive: { tbb: .1 }, shifts: 1, tune: { n: '集谐', m: 0 },
    /* locked：每层心识锁定加深 2%，前 7 层每层再加 5%，最多 15 层。重击·弦剑 +3，谐度破坏 +2 */
    acts: {
      intro:  { n: '变奏·改韵易调', ty: 'intro', m: [39.79, 46.42 * 2], t: .9, ce: 10, tag: ['intro'], shift: 1 },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      e:      { n: '浮声一刹·行罚', ty: 'skill', m: [20.88 * 2, 97.42], t: 1.35, ce: 5, cd: 20, tag: ['cast'], shift: 1 },
      b4:     { n: '弦剑·普攻 4', ty: 'basic', m: [86.73, 5.43 * 4], t: .7, ce: 3.9, shift: 1 },
      b13:    { n: '弦剑·普攻 1-3', ty: 'basic', m: [30.13 * 2, 37.09 * 2, 24.36 * 4], t: 1.2, ce: 8.4, uses: 3, shift: 3 },
      asc:    { n: '浮声一刹·凌霄', ty: 'skill', m: [28.4, 33.13 * 2], t: .3, ce: 3.4, tag: ['cast'], shift: 1 },
      heavy:  { n: '重击·弦剑', ty: 'heavy', m: [14.62 * 3, 21.92 * 6, 263.03], t: 1.85, ce: 10.5, lockAdd: 3, locked: 1, shift: 1 },
      t14:    { n: '昙体仙身·普攻 1-4', ty: 'basic', m: [44.89 * 2, 22.45 * 4, 23.11 * 10, 20.88 * 6, 31.32 * 4, 18.1 * 8, 108.56 * 2], t: 2.65, ce: 18.4, uses: 4, locked: 1, shift: 4 },
      t12:    { n: '昙体仙身·普攻 1-2', ty: 'basic', m: [44.89 * 2, 22.45 * 4, 23.11 * 10], t: .8, ce: 7.4, uses: 2, locked: 1, shift: 2 },
      reck:   { n: '重击·天钧荡煞', ty: 'heavy', m: [27.84 * 18, 445.34 * 2], t: 0, ce: 25, locked: 1, shift: 1 },
      lib:    { n: '共鸣解放·天光云影沧澜兴', ty: 'lib', m: [33.41 * 10, 1336.01], t: 0, ce: 20, cd: 25, tag: ['lib'], locked: 1, shift: 1 },
      outro:  { n: '延奏', ty: 'outro', m: 800, t: 0, tag: ['outro'] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'echo', 'e', 'b4', 'b13', 'asc', 'tb', 'heavy', 't14', 't12', 'reck', 'lib', 'outro'],
    gear: { weapon: '云琅', set: '清邪荡煞之心', echo: '天傀劫煞', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 72, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'heavy' },
  },
  jingran: {
    name: '景燃', el: '热熔', weapon: '长刃', hp: 15375, atk: 312, def: 0,
    node: { hp: .12, cr: .08 }, passive: {}, shieldEach: 1,
    /* 按生命上限转化攻击和热熔加成；鬼护层数由护盾积累，变奏时转成热熔加成。hpMul：生命超过 25000 的部分每 1000 点增加的倍率 */
    acts: {
      intro:  { n: '变奏·挑灯问冢', ty: 'intro', m: 198.81, t: .77, ce: 10, tag: ['intro'], ghost: 1 },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      lib:    { n: '共鸣解放·万鬼同葬', ty: 'heavy', m: 93.15 * 8, t: 0, ce: 20, cd: 25, tag: ['lib'] },
      raid:   { n: '重击·劫魄', ty: 'heavy', m: [16.4 * 2, 21.09 * 3, 138.22], hpMul: 21.1, t: 1.3, ce: 13, also: [{ n: '魑魅魍魉', ty: 'heavy', m: 83.51 }] },
      star:   { n: '重击·踏罡', ty: 'heavy', m: [24.04 * 2, 48.08, 144.22], hpMul: 21.65, t: 1.33, ce: 13, also: [{ n: '魑魅魍魉', ty: 'heavy', m: 83.51 }] },
      yin:    { n: '阴蚀骨＋黄泉渡', ty: 'skill', m: [65.61, 32.81 * 3], also: [{ n: '黄泉渡', ty: 'heavy', m: [51.69, 25.85 * 2, 38.77 * 4] }], t: 1.85, ce: 8.5, cd: 15, tag: ['cast'] },
      yang:   { n: '阳焚身＋往生送', ty: 'skill', m: [65.61, 32.81 * 3], also: [{ n: '往生送', ty: 'heavy', m: [65.87 * 2, 131.74] }], t: 1.95, ce: 8.5, cd: 15, tag: ['cast'] },
      b14:    { n: '灭煞·普攻 1-4', ty: 'heavy', m: [47.73 * 2, 63.64, 86.95, 12.43 * 3], also: [{ n: '灭煞·普攻 1-2', ty: 'basic', m: [39.82, 59.68, 39.79] }], t: 1.95, ce: 14.2, uses: 2 },
      outro:  { n: '延奏·收山出煞', ty: 'outro', m: 795, t: 0, tag: ['outro'] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'echo', 'lib', 'star', 'yin', 'raid', 'yang', 'star', 'b14', 'raid', 'outro'],
    gear: { weapon: '千般渡', set: '冥途夜行之灯', echo: '万囮牢·朽躯', c4: 'cd', c3a: 'el', c3b: 'hp', c1: 'hp', s: { cr: 34, cd: 72, atk: 0, fatk: 0, hp: 26, er: 20, ty: 16 }, sty: 'heavy' },
  },
  xuanling: {
    name: '秧秧·玄翎', mark1: '玄', el: '湮灭', weapon: '迅刀', hp: 11025, atk: 425, def: 1148,
    node: { atk: .12, cr: .08 }, passive: {},
    /* hv：附加几层虚湮效应。vow：队友每附加一次虚湮，重击类招式 +25% 暴伤，最多 6 层 */
    vow: { id: 'yushi', n: '羽誓', to: 'self', d: 4, max: 6, mods: { all: 0 } },
    acts: {
      intro:  { n: '变奏·羽挟苍空', ty: 'intro', m: 116.59, t: .7, ce: 10, tag: ['intro'], hv: 1 },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      b14:    { n: '苍剑式·普攻 1-4', ty: 'basic', m: [47.72, 20.14 * 2, 60.41, 30.21, 70.48, 18.57 * 2, 148.49], t: 2.4, ce: 13.7, uses: 4, hv: 1 },
      flow1:  { n: '剑式流转·羽', ty: 'heavy', m: 33.56 * 3, t: .6, ce: 15, tag: ['cast'], eatStatus: 'hv' },
      hfeath: { n: '重击·羽剑式', ty: 'heavy', m: [21.71, 195.34], mods: { cd: 1.6 }, vow: 1, t: .75, ce: 4.7, hv: 2 },
      fall:   { n: '释羽风落', ty: 'heavy', m: [14.8 * 3, 66.57], mods: { cd: 1.6 }, vow: 1, t: .97, ce: 3.1 },
      bloom:  { key: '普攻', n: '湮象风华 1-3', ty: 'heavy', m: [39.79 * 3, 89.25, 66.94 * 2, 23.98 * 5, 279.69], mods: { cd: 1.6 }, vow: 1, t: 2.45, ce: 18.3, uses: 3 },
      lib:    { n: '共鸣解放·裁羽寂万音', ty: 'heavy', m: 1988.1, t: 0, ce: 20, cd: 25, tag: ['lib'], hv: 'max' },
      flow2:  { n: '剑式流转·苍', ty: 'heavy', m: [69.95, 15.55 * 3], also: [{ n: '玄翎之影', ty: 'heavy', m: 337.98 }], t: .7, ce: 10, tag: ['cast'], eatStatus: 'hv' },
      hazure: { n: '重击·苍剑式', ty: 'heavy', m: [135.16 * 2, 180.21], mods: { cd: 1.6 }, vow: 1, t: 1.2, ce: 8.7, hv: 2 },
      outro:  { n: '延奏·移宫换羽', ty: 'outro', m: 300, t: 0, tag: ['outro'], buff: [{ id: 'ygong0', n: '移宫换羽待命', to: 'team', d: 20, hide: 1, mods: {} }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'echo', 'b14', 'flow1', 'hfeath', 'fall', 'bloom', 'lib', 'flow2', 'hazure', 'outro'],
    gear: { weapon: '天之苍苍', set: '羽落空尘之歌', echo: '千傀重楼', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 72, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'heavy' },
  },
  suisui: {
    name: '穗穗', el: '冷凝', weapon: '音感仪', hp: 16712, atk: 287, def: 1099,
    node: { hp: .12 }, passive: {},
    acts: {
      intro:  { n: '变奏·泠泠漱玉声', ty: 'intro', base: 'hp', m: 28.63, mods: { cr: .8, 'el:冷凝': 2.4 }, t: 1, ce: 37.6, tag: ['intro', 'heal'], ch: 1 },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      e:      { n: '共鸣技能·濯雨时', ty: 'skill', m: [11.93 * 6, 71.58], t: .6, ce: 7.2, cd: 6, tag: ['cast'] },
      b14:    { n: '濯雨时·普攻 1-4', ty: 'basic', m: [19.57 * 4, 31.81 * 3, 15.91 * 4, 13.76 * 12, 159.05], t: 2.85, ce: 28.4, uses: 4, ch: 1 },
      /* 无变奏起手：浣尘时攒【水云息】（上限 120，共鸣技能·浣尘时 +40），满了用醒春潮进入濯雨时（醒春潮冷却 15 秒，和共鸣技能不共用） */
      b0:     { n: '普攻·浣尘时 1-4', ty: 'basic', m: [63.15, 61 * 2, 41.8 * 2 + 55.74, 79.53 + 15.91 * 5], t: 2.6, ce: 26, uses: 4 },
      e0:     { n: '共鸣技能·浣尘时', ty: 'skill', m: 23.86 * 6, t: .6, ce: 7.2, cd: 6 },
      wake:   { n: '共鸣技能·醒春潮', ty: 'skill', base: 'hp', m: 28.63, mods: { cr: .8, 'el:冷凝': 2.4 }, t: 1, ce: 20, cd: 15, tag: ['heal'], ch: 1 },
      lib:    { n: '共鸣解放·山河水境', t: .3, ce: 28, est: 1, cd: 25, tag: ['lib', 'heal'], buff: [{ id: 'shanhe', n: '山河水境', to: 'team', d: 30, hide: 1, capUp2: 1, mods: {} }] },
      outro:  { n: '延奏·渌水盈盈', t: 0, tag: ['outro', 'heal'], mist: 1,
                buff: [{ id: 'lushui', n: '渌水盈盈', to: 'team', d: 30, mods: { dp: .25 } }, { id: 'chongming', n: '重明照影', to: 'team', cond: 'on', d: 24, byEr: ['all', 2, .2, .12], mods: { all: 0 } }],
                tick: { n: '翾舞', ty: 'basic', m: 0, count: 3, gap: 6, ch: 1, back: 1 } },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'e', 'b14', 'echo', 'lib', 'outro'],
    /* 共鸣技能·浣尘时和共鸣技能·濯雨时共用 6 秒冷却，所以开局先打一套濯雨时普攻再放濯雨时共鸣技能 */
    openIn: ['e0', 'b0', 'wake', 'b14', 'e'], openDrop: ['e', 'b14'], openB: 2, openShow: 3,
    gear: { weapon: '栖霞饮露', set: '羽落空尘之歌', echo: '封庭械囿', c4: 'hp', c3a: 'er', c3b: 'er', c1: 'hp', s: { cr: 0, cd: 60, hp: 18, atk: 0, fatk: 0, er: 40, ty: 0 }, sty: 'basic' },
  },
  suoming: {
    name: '锁暝', el: '导电', weapon: '迅刀', hp: 10300, atk: 462, def: 1112,
    node: { atk: .12, cr: .08 }, passive: {},
    resp: 1,
    /* 1 号位按站场主C（禁锁契主）计算；其他位置留着同奏延奏；和“心”同队时轮换出手两次 */
    acts: {
      intro:  { n: '变奏·闪裂', ty: 'basic', m: [110.89 * 2, 36.97 * 4], t: 1.4, ce: 10, tag: ['intro'], buff: [{ id: 'yuzi', n: '雨渍的契约', to: 'self', d: 15, leave: 1, mods: { 'el:导电': .5 } }] },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      lib:    { n: '共鸣解放·瘴锁', ty: 'lib', m: [60.89 * 8, 208.76], t: 0, ce: 20, cd: 25, tag: ['lib'], uni: 1 },
      e:      { n: '拢伞形·破隙', ty: 'skill', m: 106.61, t: .7, ce: -17, cd: 8, tag: ['cast'], lowCon: 1, buff: [{ id: 'jinsuo', n: '禁锁契主', to: 'self', d: 12, leave: 1, mods: { cd: 1 } }] },
      b14:    { n: '解伞形·普攻 1-4', ty: 'basic', m: [65.42, 32.71 * 2, 114.4, 38.14 * 3, 58.64 * 4, 107.25 * 2, 47.67 * 3], mulIf: ['jinsuo', 2], t: 3.8, ce: 80, uses: 4 },
      b2:     { n: '解伞形·普攻 2', ty: 'basic', m: [114.4, 38.14 * 3], mulIf: ['jinsuo', 2], t: .65, ce: 24, uses: 1 },
      whirl:  { key: '长按普攻', n: '旋雷破 1-2', ty: 'basic', m: [73.32 * 3, 36.66 * 2, 56.69 * 5], mulIf: ['jinsuo', 2], t: 2.2, ce: 50, uses: 2 },
      mind:   { key: '共鸣技能', n: '无舍念', ty: 'basic', m: 152.67, t: 1, ce: 0, tag: ['cast'] },
      heart:  { n: '暝伞形·刻心念（长按）', ty: 'basic', m: [155.14 * 6, 620.55, 19.4 * 10, 24.24 * 8], t: 1.95, ce: 40 },
      intro2: { n: '变奏·旋雷破·同奏', ty: 'basic', m: 131.43 * 4, t: 1, ce: 20, tag: ['intro'], resp: 1, buff: [{ id: 'yuzi', n: '雨渍的契约', to: 'self', d: 15, leave: 1, mods: { 'el:导电': .5 } }] },
      whirl2: { n: '旋雷破 2', ty: 'basic', m: 56.69 * 5, mulIf: ['jinsuo', 2], t: .6, ce: 5.8 },
      b34:    { n: '解伞形·普攻 3-4', ty: 'basic', m: [58.64 * 4, 107.25 * 2, 47.67 * 3], mulIf: ['jinsuo', 2], t: 2.65, ce: 12, uses: 2 },
      outro2: { n: '延奏·同奏', t: 0, tag: ['outro'], buff: [{ id: 'smyz2', n: '锁暝延奏·同奏', to: 'next', d: 8, leave: 1, mods: { 'dpel:导电': .2, 'el:导电': .3 }, forId: { hsin: { 'dpel:导电': .2, 'dpty:skill': .25, 'el:导电': .7 } } }],
                tick: { n: '雷痕（协同）', ty: 'lib', m: 59.65, count: 6, coord: 1 } },
      outro:  { n: '延奏', t: 0, tag: ['outro'], buff: [{ id: 'smyz', n: '锁暝延奏', to: 'next', d: 8, leave: 1, mods: { 'dpel:导电': .2 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'echo', 'b14', 'whirl', 'lib', 'mind', 'heart', 'outro2'],
    comboMain: ['intro', 'lib', 'echo', 'e', 'b14', 'b2', 'whirl', 'mind', 'heart', 'outro'],
    comboU1: ['intro', 'lib', 'outro2'], comboU2: ['intro2', 'echo', 'whirl2', 'b34', 'mind', 'heart', 'outro2'],
    gear: { weapon: '沉冥', set: '衔梦照世之心', echo: '共鸣回响·天演溯心', c4: 'cr', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 72, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'basic' },
    gearWith: { hsin: { echo: '绝息魄' } }, /* 和心同队时首位用绝息魄：延奏给心导电加成 */
  },
  hsin: {
    name: '心', el: '导电', weapon: '音感仪', hp: 10300, atk: 462, def: 1112,
    node: { atk: .12, cr: .08 }, passive: {}, resp: 1,
    /* 和锁暝同队时按同奏模态，打两次：先应世相、再照世相。其他队伍按电磁模态一次打完（fl 是附加几层电磁效应，只在电磁模态生效） */
    acts: {
      intro:  { n: '变奏·应世相', ty: 'intro', m: [7.88 * 4, 126.02], t: .75, ce: 14.6, tag: ['intro'], fl: 1 },
      introA: { n: '变奏·应世相·诸相同奏', ty: 'skill', m: [60.59 * 2, 121.18 * 4], t: .75, ce: 13, tag: ['intro'], resp: 2, buff: [{ id: 'chengchao', n: '承潮', to: 'self', d: 8, leave: 1, mods: { atk: .5 } }] },
      introB: { n: '变奏·照世相·诸相同奏', ty: 'skill', m: [157.22 * 4, 15.73, 31.45 * 2, 39.31 * 2], t: 1.55, ce: 23.2, tag: ['intro'], resp: 1, buff: [{ id: 'chengchao', n: '承潮', to: 'self', d: 8, leave: 1, mods: { atk: .5 } }] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      b34:    { n: '应世相·普攻 3-4', ty: 'basic', m: [31.51 * 2, 23.63 * 2, 47.26, 39.72 * 2, 119.15], t: 1.5, ce: 10.2, uses: 2 },
      heavy:  { n: '重击·镇红尘', ty: 'skill', m: [99.32, 24.83 * 6, 993.15], t: 1.8, ce: 8.6, cd: 24, fl: 1 },
      form:   { n: '共鸣解放·转相', t: .5, ce: 0, est: 1, tag: ['lib'], uni: 1, fl: 5, tick: { n: '飞阙（协同）', ty: 'lib', m: 11.37, count: 21, coord: 1 } },
      e2:     { n: '共鸣技能·照世相', ty: 'skill', m: [11.14 * 4, 178.14], t: 1.5, ce: 6.4, cd: 20, tag: ['cast'] },
      c13:    { n: '照世相·普攻 1-3', ty: 'basic', m: [12.55 * 2, 37.65, 20.92 * 2, 34.8 * 2, 9.11 * 4, 18.21 * 2, 27.31 * 4], t: 2, ce: 10.3, uses: 3 },
      link:   { key: '普攻', n: '万阙连衡', ty: 'skill', m: [179.43 * 4, 17.95, 35.89 * 2, 44.86 * 2], t: 1.55, ce: 33.2, cd: 12, tag: ['cast'], fl: 5, heart: 1 },
      p14:    { n: '万阙连衡·普攻 1-4', ty: 'basic', m: [28.86 * 3, 38.23 * 3, 21.35 * 5, 16.64 * 7, 49.9], t: 2.25, ce: 13.7, uses: 4, fl: 5 },
      still:  { n: '重击·镇寰宇', ty: 'skill', m: [27.05 * 4, 973.49], t: 0, ce: 20, cd: 24, fl: 5 },
      lib:    { n: '共鸣解放·万阙垂天', ty: 'skill', m: [80.51, 90.57, 60.38, 100.64, 70.45, 1610.12], t: 0, ce: 20, cd: 25, tag: ['lib'] },
      outro:  { n: '延奏·千灯', ty: 'outro', m: 100, t: 0, tag: ['outro'] },
      outroF: { n: '延奏·千灯（电磁）', ty: 'outro', m: 100, t: 0, tag: ['outro'], buff: [{ id: 'qiandeng', n: '心延奏·导电加深', to: 'team', notSelf: 1, d: 20, mods: { 'dpel:导电': .2 } }] },
      outroB: { n: '延奏·千灯（灯同辉）', ty: 'outro', m: 100, t: 0, tag: ['outro'], buff: [{ id: 'dengtong', n: '灯同辉', to: 'team', notSelf: 1, d: 30, mods: { dp: .2 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'b34', 'heavy', 'form', 'e2', 'c13', 'link', 'p14', 'still', 'lib', 'echo', 'outroF'],
    comboU1: ['introA', 'b34', 'heavy', 'form', 'outro'], comboU2: ['introB', 'p14', 'still', 'lib', 'echo', 'outroB'],
    gear: { weapon: '玉阙玄华', set: '衔梦照世之心', echo: '共鸣回响·天演溯心', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 72, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'skill' },
  },
  lucy: {
    name: '露西', mark1: '西', el: '衍射', weapon: '佩枪', hp: 11025, atk: 425, def: 1149,
    node: { atk: .12, cr: .08 }, passive: { tbb: .1 }, shifts: 1, hack: 1, tune: { n: '骇破响应·数据崩解', m: 1367.75 },
    acts: {
      intro:  { n: '变奏·过时幻觉', ty: 'intro', m: 69.14 * 2, t: .7, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      b24:    { n: '普攻 2-4', ty: 'basic', m: [20.66, 20.05 * 2, 36.06 * 2, 48.08, 31.02, 15.51 * 3, 38.77 * 2], t: 2.4, ce: 16.9, uses: 3 },
      e1:     { n: '有效载荷＋追击', ty: 'basic', m: [20.05, 10.03, 40.09, 10.03, 20.05], t: 1.5, ce: 16, cd: 15, tag: ['cast'], shift: 1 },
      e2:     { n: '脉冲干扰', ty: 'basic', m: [30.86 * 2, 61.72 * 4], t: 2.1, ce: 8, tag: ['cast'] },
      lockd:  { n: '死锁', ty: 'heavy', m: [51.7, 206.77], t: .2, ce: 8, cd: 14, tag: ['cast'], shift: 1, buff: [{ id: 'yasuo', n: '算法压缩', to: 'self', d: 8, mods: { 'el:衍射': .65 } }] },
      single: { n: '重击·单线程＋线程撕裂 2', ty: 'heavy', m: [23.39 * 5, 22.27 * 5], t: 1.3, ce: 13.1, uses: 2 },
      dual:   { n: '重击·双线程', ty: 'heavy', m: 33.41 * 5, t: .8, ce: 8 },
      multi:  { n: '重击·多线程（SQL）', ty: 'heavy', m: 59.65 * 4 * 3.7, t: .9, ce: 8, shift: 1 },
      lib:    { n: '共鸣解放·暗网深潜', ty: 'heavy', m: 1789.29, t: 0, ce: 20, cd: 25, tag: ['lib'], hackHit: 911.83, also: [{ n: '突触熔融 ×2', ty: 'heavy', m: 79.53 * 2 }],
                buff: [{ id: 'yiti', n: '义体故障＋突破协议', to: 'team', d: 30, mods: { fin: .05, dr: .05 } }] },
      outro:  { n: '延奏·反制程序', t: 0, tag: ['outro'], buff: [{ id: 'lxyz', n: '露西延奏', to: 'next', d: 14, leave: 1, mods: { 'dpty:basic': .25 } }, { id: 'fanzhi', n: '反制程序待命', to: 'team', d: 25, hide: 1, mods: {} }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'echo', 'b24', 'tb', 'e1', 'e2', 'lockd', 'single', 'dual', 'multi', 'lib', 'outro'],
    gear: { weapon: '蜃影', set: '碎梦亡鬼之魇', echo: '共鸣回响·梦魇亚当·重锤', c4: 'cr', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 32, cd: 72, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'heavy' },
  },
  rebecca: {
    name: '丽贝卡', el: '导电', weapon: '佩枪', hp: 11600, atk: 400, def: 1173,
    node: { atk: .12, cr: .08 }, passive: { tbb: .1 }, shifts: 1, hack: 1, tune: { n: '骇破响应·熔触', m: 2358.89 },
    acts: {
      intro:  { n: '变奏·呜呼，来发大的！', ty: 'intro', m: [27.04 * 6, 40.56, 67.6], t: 1.2, ce: 10, tag: ['intro'], shift: 1, buff: [LBK, { id: 'xiaohai', n: '小孩子才做选择！', to: 'self', d: 12, mods: { cd: .3, ign: .15 } }] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      b13:    { n: '铁胆·普攻 1-3', ty: 'basic', m: [61.69 * 2, 84.5, 33.77 * 2, 157.57], t: 1.7, ce: 12.8, uses: 3 },
      e:      { n: '有本事来抓我！', ty: 'skill', m: [10.14, 30.42, 40.56 * 4], t: 1, ce: 10, est: 1, tag: ['cast'] },
      heavy:  { n: '重击·哒哒哒！', ty: 'basic', m: [19.89 * 4, 318.1], t: 1.4, ce: 20, shift: 1, buff: [LBK] },
      lib:    { n: '共鸣解放·狂欢时间＋大烟花！', ty: 'basic', m: [24.3 * 4 + 48.6 * 5 + 72.9 * 4, 63.62, 572.58], t: 2.2, ce: 48, est: 1, cd: 25, tag: ['lib'], shift: 1, buff: [{ id: 'kuanghuan', n: '狂欢时间！', to: 'team', d: 30, mods: { atk: .2 } }] },
      outro:  { n: '延奏·浪客羁绊', t: 0, tag: ['outro'],
                buff: [{ id: 'langke', n: '浪客羁绊＋超限', to: 'next', d: 14, leave: 1, mods: { dp: .15 }, ramp: ['dpty:heavy', .025, .35], forId: { lucy: { dp: .15, 'dpty:heavy': .35 } } }],
                tick: { n: '机枪塔', ty: 'basic', m: 5, count: 14 } },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'echo', 'b13', 'e', 'heavy', 'lib', 'outro'],
    gear: { weapon: '碎骨', set: '碎梦亡鬼之魇', echo: '共鸣回响·梦魇亚当·重锤', c4: 'cr', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'basic' },
  },
  lily: {
    name: '莉莉', el: '衍射', weapon: '佩枪', hp: 16712, atk: 287, def: 1100,
    node: { hp: .12 }, passive: {},
    acts: {
      intro:  { n: '变奏·永绽', ty: 'intro', base: 'hp', m: 36.1, erCrit: 1, t: 1.35, ce: 20, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .4, est: 1 },
      /* 变奏后短按普攻接普攻第 3 段：永绽 130＋梦魇调和 130 只有 260 点绮梦香息，要这一段补满 300 才能放编织的梦之魇影 */
      b3:     { n: '普攻 3', ty: 'basic', m: 95.43, t: .55, ce: 3, est: 1 },
      /* 无变奏起手：普攻 1-2 接上面的普攻 3，打满一套普攻 1-3 */
      b12:    { n: '普攻 1-2', ty: 'basic', m: [63.62, 29.15 * 4], t: .9, ce: 5, est: 1 },
      e:      { n: '梦魇调和', ty: 'skill', m: 159.05, t: .5, ce: 8, cd: 13, tag: ['cast'] },
      weave:  { n: '重击·编织的梦之魇影', ty: 'heavy', m: 21.61 * 15, t: 2.7, ce: 30, est: 1, tag: ['heal'], buff: [{ id: 'anhun', n: '安魂待命', to: 'team', d: 30, hide: 1, w: '安魂', mods: {} }, { id: 'anhun3', n: '安魂·声骸技能', to: 'self', d: 30, w: '安魂', mods: { 'ty:echo': .24 } } /* 专武文本：重击治疗时“队伍中的登场角色”获得，这时登场的是莉莉自己 */] },
      finish: { n: '重击·梦之魇影的终结', ty: 'heavy', base: 'hp', m: 35.79, erCrit: 1, t: .3, ce: 25 },
      lib:    { n: '共鸣解放·坠于幻梦摇篮', t: .5, ce: 28, est: 1, cd: 25, tag: ['lib', 'heal'], buff: [{ id: 'yaolan', n: '摇篮的安魂语', to: 'team', d: 25, hide: 1, mods: {} }] },
      outro:  { n: '延奏·盛放的芬芳', t: 0, tag: ['outro'], buff: [{ id: 'shengfen', n: '盛放的芬芳', to: 'team', d: 30, mods: { dp: .25 } },
                { id: 'banbai', n: '斑白眠梦·声骸暴击', to: 'team', cond: 'on', d: 30, byEr: ['crty:echo', 1.9, .143, .1], mods: { 'crty:echo': 0 } }, { id: 'banbai2', n: '斑白眠梦·声骸暴伤', to: 'team', cond: 'on', d: 30, byEr: ['cdty:echo', 1.9, .286, .2], mods: { 'cdty:echo': 0 } },
                /* 同奏部分（按游戏文本）：能响应同奏的登场角色，每层同奏增益加攻击；共鸣效率超出 190% 的部分每 1% 加 0.1%，每层最多 7%，最多 4 层。
                   玩家实测（共鸣效率 236%、3 层）重击伤害 +24.3%，比文本推算高不少，原因未明，暂按文本算 */
                { id: 'banbai3', n: '斑白眠梦·同奏攻击', to: 'team', cond: 'on', d: 30, byEr: ['atk@tz', 1.9, .1, .07], mods: { 'atk@tz': 0 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'b3', 'e', 'weave', 'finish', 'echo', 'lib', 'outro'], openIn: ['b12'],
    gear: { weapon: '安魂', set: '隐世回光', echo: '无归的谬误', c4: 'cd', c3a: 'er', c3b: 'er', c1: 'hp', s: { cr: 0, cd: 60, hp: 18, atk: 0, fatk: 0, er: 40, ty: 0 }, sty: 'heavy' },
    gearWith: { hsin: { set: '茜染怀想之花', echo: '解形煞' }, suoming: { set: '茜染怀想之花', echo: '解形煞' } }, /* 同奏队用茜染怀想之花，首位解形煞 */
  },
  anna: {
    name: '安娜', el: '热熔', weapon: '音感仪', hp: 12237, atk: 375, def: 1198,
    node: { atk: .12, cr: .08 }, passive: { tbb: .1 }, shifts: 1, tune: { n: '震谐响应·裁妄作蕊', m: 2258.94 },
    /* 4.0 新角色（数据来自游戏文本，encore.moe 公开的解包数据）。按共鸣模态·震谐计算（爱弥斯、琳奈、莫宁这类震谐队）：变奏、黯月轮舞第 3、4 段、繁欲烬身、月蚀、大招都会附加【震谐·偏移】，队友谐度破坏时安娜打出震谐响应。恒谐模态要等露希尔等恒谐队友，暂不计算。
       轴：变奏进场 → 妄欲如玫补满欲壑 → 繁欲烬身进入赤月魅影 → 大招（生花：普攻 +40%）→ 黯月轮舞 1-4（第 4 段消耗大招给的 40 层嗜血，延奏时给下一位【浴血】+40%）→ 终幕 → 妄欲·月蚀 → 延奏。
       【浴血】的持有者偏谐值累积效率超过 100% 时谐度破坏增幅最多 +40，这里按有莫宁同队（她提升偏谐值累积效率）时吃满、否则不加。
       月蚀：每轮大招给 40 层、3 名队友响应震谐各 10 层，第 4 段吃掉 40 层后剩约 30 层给月蚀（+60% 伤害加成）。动作时长没有公开帧数，按估计值 */
    acts: {
      intro:   { n: '变奏·荆玫血刑', ty: 'intro', m: [10.03 * 4, 93.61], t: 1.2, ce: 10, est: 1, tag: ['intro'], shift: 1 },
      echo:    { n: '声骸技能', echo: 1, t: .6, est: 1 },
      e:       { n: '妄欲如玫', ty: 'skill', m: [46.56, 69.83], t: .8, ce: 10, cd: 12, est: 1, tag: ['cast'] },
      burst:   { key: '共鸣技能', forte: 1, n: '繁欲烬身', ty: 'skill', m: [21.48, 3.07 * 7, 171.78], t: 1.4, ce: 15, est: 1, tag: ['cast', 'heal'], shift: 1 },
      lib:     { n: '共鸣解放·吻以月色', ty: 'lib', m: 954.29, t: 0, ce: 20, cd: 25, est: 1, tag: ['lib', 'heal'], shift: 1,
                 buff: [{ id: 'shenghua', n: '生花·普攻', to: 'self', d: 8, mods: { 'ty:basic': .4 } }, { id: 'shenghua2', n: '生花·谐度破坏增幅', to: 'self', d: 30, mods: { tbb: .4 } }] },
      b14:     { n: '普攻·黯月轮舞 1-4', ty: 'basic', m: [59.05, 38.83 * 2, 25.89 * 2, 10.98 * 4, 65.85, 9 * 4, 83.92], t: 3.4, ce: 20, est: 1, uses: 4, shift: 2 },
      /* 无变奏起手：瑰染银棘形态的普攻·荆玫序曲＋妄欲如玫攒【欲壑】（每段回多少官方没公布，按一套估） */
      b0:      { n: '普攻·荆玫序曲 1-3', ty: 'basic', m: [38.3, 47.34 + 35.5 * 2, 17.9 * 20], t: 2.4, ce: 15, est: 1 },
      jl:      { key: '共鸣技能', n: '妄欲·荆牢', ty: 'skill', m: [14.54 * 3, 65.42], t: .8, ce: 8, cd: 12, est: 1, tag: ['cast'] },
      fin:     { key: '普攻', n: '黯月轮舞·终幕', ty: 'basic', m: [44.7 * 2, 59.6], t: 1, ce: 8, est: 1 },
      eclipse: { key: '共鸣技能', forte: 1, n: '妄欲·月蚀', ty: 'basic', m: [63.62 * 8, 763.44], mods: { all: .6 }, t: 1.8, ce: 20, cd: 25, est: 1, tag: ['cast'], shift: 1 },
      outro:   { n: '延奏·残香', t: 0, tag: ['outro'], buff: [{ id: 'canxiang', n: '残香', to: 'next', d: 16, leave: 1, mods: { dp: .15 }, ifShift: { dp: .4 }, zx: 1 }, { id: 'yuxue', n: '浴血', to: 'next', d: 16, leave: 1, mods: { all: .4 } }, { id: 'yuxuetb', n: '浴血·谐度破坏增幅', to: 'next', d: 30, mods: {}, withMornye: { tbb: .4 } }] },
      wait:    { n: '等待', t: .5 },
    },
    /* 官方攻略站手法：变奏入场→共鸣技能（变奏 70＋妄欲如玫 30，欲壑刚好满 100）→共鸣解放→繁欲烬身进赤月魅影→妄欲·荆牢→普攻·黯月轮舞 1-4（第 4 段消耗嗜血给下一位增益）→妄欲·月蚀→延奏 */
    combo: ['intro', 'e', 'lib', 'burst', 'jl', 'b14', 'eclipse', 'echo', 'outro'],
    openIn: ['b0', 'e', 'lib', 'burst'], openDrop: ['e', 'lib', 'burst'], openB: 2,
    gear: { weapon: '魇欲', set: '逆光跃彩之约', echo: '海维夏', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'basic' },
  },
  roverE: {
    name: '漂泊者·导电', mark1: '导', same: 'rover', el: '导电', weapon: '迅刀', hp: 10775, atk: 438, def: 1137,
    node: { atk: .12, cr: .08 }, passive: {},
    /* 1 号位长按超负荷进入临界共鸣自己输出，其他位置短按给全队加攻击 */
    acts: {
      intro:  { n: '变奏·不啻惊雷', ty: 'intro', m: [33.41 * 2, 100.21], t: 1.15, ce: 20.8, tag: ['intro'], withHsin: { id: 'chengchao3', n: '心·导电漂泊者联动', to: 'self', d: 30, mods: { 'el:导电': .2 } } },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      e:      { n: '共鸣技能·雷引', ty: 'skill', m: 100.2 * 2, t: .5, ce: 9.8, cd: 10, tag: ['cast'] },
      repel:  { n: '普攻·克敌', ty: 'basic', m: [56.12, 84.17], t: .8, ce: 9.1 },
      b24:    { n: '普攻 2-4', ty: 'basic', m: [26, 39, 13.27 * 7, 72.82, 109.22], t: 2, ce: 22, uses: 3 },
      over:   { key: '共鸣技能', n: '超负荷（短按）', ty: 'skill', m: 1412.58, t: 2.05, ce: 18.3, cd: 25, tag: ['cast'], fl: 10, buff: [{ id: 'chaofuhe', n: '超负荷·全队攻击', to: 'team', d: 20, mods: { atk: .1 } }] },
      hold:   { n: '超负荷（长按）', ty: 'skill', m: 1412.58, t: 2.05, ce: -41.7, cd: 25, tag: ['cast'], fl: 10, buff: [{ id: 'guizhen', n: '临界共鸣', to: 'self', d: 20, leave: 1, mods: { 'ty:skill': .2 } }] },
      thrum:  { n: '千声翻涌 7 段', ty: 'skill', m: [99.12 + 163.53 + 255.14 + 149.76 + 138.3 + 208.38 + 470.68, 39.77 * 7], t: 4.5, ce: 59.5, est: 1, tag: ['cast'] },
      lib:    { n: '共鸣解放·万般皆罔', ty: 'lib', m: 1192.86, t: 0, ce: 20, cd: 25, tag: ['lib'] },
      outro:  { n: '延奏·电髓', t: 0, tag: ['outro'], buff: [{ id: 'diansui', n: '电髓待命', to: 'next', d: 20, leave: 1, hide: 1, mods: {} }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'e', 'repel', 'b24', 'over', 'lib', 'echo', 'outro'],
    comboMain: ['intro', 'e', 'repel', 'b24', 'hold', 'thrum', 'thrum', 'lib', 'echo', 'outro'],
    gear: { seq: 6, weapon: '千古洑流', set: '镜影流电之瞬', echo: '绝息魄', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'skill' },
    gearOther: { el: '导电', set: '轻云出月', echo: '无常凶鹭' },
    gearMain: { set: '衔梦照世之心', echo: '梦魇·朔雷之鳞' },
  },
  roverS: {
    name: '漂泊者·衍射', mark1: '衍', same: 'rover', el: '衍射', weapon: '迅刀', hp: 11400, atk: 375, def: 1368,
    node: { atk: .12, 'el:衍射': .12 }, passive: {},
    acts: {
      intro:  { n: '变奏·震声', ty: 'intro', m: 168.99, t: .95, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      spin:   { n: '浮声千斩·旋音', ty: 'skill', m: [129.08 * 2, 39.77], t: .55, ce: 20, tag: ['cast'], fz: 2, buff: [{ id: 'weiguang', n: '微光·光噪不减层', to: 'team', d: 9, hide: 1, hold: 1, mods: {} }] },
      ring:   { n: '浮声千斩·回声', ty: 'skill', m: [79.53, 159.05], mods: { all: .6 }, t: 1.2, ce: 16 },
      b14:    { n: '普攻 1-4', ty: 'basic', m: [59.15, 76.05, 15.21 * 5, 130.13], t: .95, ce: 16, uses: 4 },
      tune2:  { n: '重击·鸣奏＋余音', ty: 'heavy', m: [76.05, 126.75], t: 1, ce: 9.6, uses: 2, buff: [{ id: 'mizong', n: '缄默倾听', to: 'self', d: 5, mods: { atk: .15 } }] },
      e:      { n: '共鸣技能·浮声千斩', ty: 'skill', m: 236.19, t: .3, ce: 10, cd: 6, tag: ['cast'] },
      lib:    { n: '共鸣解放·轰然回响', ty: 'lib', m: [198.81, 675.96], t: 0, ce: 20, cd: 20, tag: ['lib'], fz: 6 },
      outro:  { n: '延奏·刹那', t: 0, tag: ['outro'] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'spin', 'ring', 'lib', 'b14', 'tune2', 'e', 'echo', 'outro'],
    gear: { seq: 6, weapon: '千古洑流', set: '轻云出月', echo: '无常凶鹭', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'lib' },
  },
  roverH: {
    name: '漂泊者·湮灭', mark1: '湮', same: 'rover', el: '湮灭', weapon: '迅刀', hp: 10825, atk: 412, def: 1258,
    node: { atk: .12, 'el:湮灭': .12 }, passive: {},
    /* 没有公开帧数，时长全部是估计值 */
    acts: {
      intro:  { n: '变奏·化刹', ty: 'intro', m: 198.81, t: 1, ce: 10, est: 1, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      e:      { n: '共鸣技能·行刃', ty: 'skill', m: 286.29 * 2, t: .8, ce: 15, est: 1, cd: 12, tag: ['cast'] },
      b15:    { n: '普攻 1-5', ty: 'basic', m: [56.67, 56.67 * 2, 85, 40.3 * 3, 94.44 * 2], t: 2.8, ce: 16, est: 1, uses: 5 },
      dev:    { n: '重击·灭音', ty: 'heavy', m: 228.14, t: .8, ce: 4, est: 1, buff: [{ id: 'anyong', n: '暗涌状态', to: 'self', d: 15, leave: 1, mods: { 'el:湮灭': .2 } }] },
      life:   { key: '共鸣技能', n: '暗流·破命', ty: 'skill', m: [276.35 * 2, 9.95 * 4], t: .9, ce: 15, est: 1, cd: 12, tag: ['cast'] },
      u15:    { n: '暗流·普攻 1-5', ty: 'basic', m: [56.37, 93.94, 155.67, 37.13 * 3, 111.39, 28.52 * 4, 114.07], t: 3.2, ce: 20, est: 1, uses: 5 },
      thwack: { n: '暗流·重击＋鸣刃', ty: 'heavy', m: [128.83, 126.65, 9.95 * 4], t: 1.2, ce: 5, est: 1, uses: 2 },
      lib:    { n: '共鸣解放·临渊死寂', ty: 'lib', m: 1520.9, t: 0, ce: 20, cd: 16, tag: ['lib'] },
      outro:  { n: '延奏·声之形', t: 0, tag: ['outro'], tick: { n: '湮灭场', ty: 'outro', m: 143.3, count: 3, gap: 2 } },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'e', 'b15', 'dev', 'life', 'u15', 'lib', 'echo', 'outro'],
    comboMain: ['intro', 'e', 'b15', 'dev', 'life', 'echo', 'u15', 'thwack', 'lib', 'outro'],
    gear: { seq: 6, weapon: '千古洑流', set: '轻云出月', echo: '无常凶鹭', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'skill' },
    gearMain: { set: '沉日劫明', echo: '无冠者' },
  },
  roverA: {
    name: '漂泊者·气动', mark1: '气', same: 'rover', el: '气动', weapon: '迅刀', hp: 10775, atk: 437, def: 1136,
    node: { atk: .12 }, passive: {},
    acts: {
      intro:  { n: '变奏·狂岚未尽', ty: 'intro', m: [79.53, 119.29], t: .95, ce: 10, tag: ['intro'], buff: [{ id: 'fengsha', n: '风沙', to: 'self', d: 10, mods: { atk: .2 } }] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      cloud:  { n: '抃风儛润 1-2', ty: 'skill', m: [128.8, 141.47], t: .5, ce: 6.2, tag: ['heal'] },
      e:      { n: '共鸣技能·苍息破象', ty: 'skill', m: [66.44, 99.66], t: .7, ce: 10, cd: 3, tag: ['cast'] },
      sky:    { n: '共鸣技能·碧霄断行', ty: 'skill', m: [23.37 * 3, 105.15], t: .75, ce: 5, cd: 12, tag: ['cast'], convert: 1 },
      air:    { n: '空中攻击', ty: 'basic', m: 140.76, t: .65, ce: 9.6 },
      flow:   { n: '共鸣技能·缥缈无相', ty: 'skill', m: [34.3 * 5, 723.03], t: .7, ce: 40, est: 1, tag: ['cast', 'flow'] },
      lib:    { n: '共鸣解放·万象归墟', ty: 'lib', m: 536.79, t: 0, ce: 20, cd: 24, tag: ['lib', 'heal'] },
      outro:  { n: '延奏·蚀境象', t: 0, tag: ['outro'], buff: [{ id: 'shijing', n: '蚀境象', to: 'team', d: 30, hide: 1, capUp3: 1, mods: {} }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'cloud', 'e', 'cloud', 'sky', 'air', 'flow', 'lib', 'echo', 'outro'],
    gear: { seq: 6, weapon: '血誓盟约', set: '隐世回光', echo: '无归的谬误', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'skill' },
  },
  encore: {
    name: '安可', el: '热熔', weapon: '音感仪', hp: 10512, atk: 425, def: 1246,
    node: { atk: .12, 'el:热熔': .12 }, passive: {},
    acts: {
      intro:  { n: '变奏·咩咩帮手', ty: 'intro', m: 198.81, t: 1, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      e:      { n: '热力羊咩', ty: 'skill', m: 76.61 * 8, t: 1.75, ce: 15, cd: 10, tag: ['cast'], buff: [YANGMIE] },
      e2:     { n: '热情欢迎式', ty: 'skill', m: 339.16, t: .25, ce: 6.5, tag: ['cast'] },
      lib:    { n: '共鸣解放·黑咩大暴走', t: .2, ce: 20, est: 1, cd: 16, tag: ['lib'], buff: [{ id: 'baozou', n: '黑咩大暴走', to: 'self', d: 10, leave: 1, mods: { all: .1 } }] },
      ramp:   { n: '黑咩·狂热', ty: 'skill', m: 63.32 * 4, t: .6, ce: 18, cd: 4, tag: ['cast'], buff: [YANGMIE] },
      c14:    { n: '黑咩·胡闹 1-4', ty: 'basic', m: [90.18 * 2, 56.4 * 3, 65.99 * 4, 194.01 * 3], t: 2.15, ce: 17.6, uses: 4 },
      rupt:   { key: '重击', n: '黑咩·暴走之炎', ty: 'lib', m: [46.42 * 6, 495.21], t: 3.4, ce: 10 },
      outro:  { n: '延奏·热力场', t: 0, tag: ['outro'], tick: { n: '地炎', ty: 'outro', m: 176.76, count: 4, gap: 1.5 } },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'lib', 'ramp', 'c14', 'c14', 'ramp', 'c14', 'rupt', 'echo', 'outro'],
    comboMain: ['intro', 'e', 'echo', 'lib', 'ramp', 'c14', 'c14', 'ramp', 'c14', 'rupt', 'outro'],
    gear: { weapon: '掣傀之手', set: '熔山裂谷', echo: '梦魇·燎照之骑', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'basic' },
  },
  danjin: {
    name: '丹瑾', el: '湮灭', weapon: '迅刀', hp: 9437, atk: 262, def: 1148,
    node: { atk: .12, 'el:湮灭': .12 }, passive: {},
    acts: {
      intro:  { n: '变奏·击雠', ty: 'intro', m: 49.71 * 4, t: 1.35, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .6, est: 1 },
      ero:    { n: '朱蚀 1-2', ty: 'skill', m: [64.12 * 2, 59.65 * 2], t: .9, ce: 0, est: 1, tag: ['cast'], buff: [{ id: 'zhushi', n: '朱蚀之刻', to: 'self', d: 12, mods: { all: .2 } }] },
      b12:    { n: '普攻 1-2', ty: 'basic', m: [57.26, 58.85], t: .35, ce: 2.2, uses: 2 },
      b13:    { n: '普攻 1-3', ty: 'basic', m: [57.26, 58.85, 79.53], t: .55, ce: 3.7, uses: 3 },
      san:    { n: '烬灭 1-3', ty: 'skill', m: [56.07 * 2, 42.95 * 3, 64.42 * 3], t: 1.5, ce: 0, tag: ['cast'], buff: [{ id: 'yichu', n: '满溢', to: 'self', d: 5, mods: { 'ty:heavy': .3 } }] },
      chaos:  { n: '重击·缭乱＋纷落', ty: 'heavy', m: [59.65 * 7, 178.93], t: 1.35, ce: 50, uses: 2 },
      lib:    { n: '共鸣解放·绯刹爆发', ty: 'lib', m: [49.09 * 8, 392.65], t: 0, ce: 20, cd: 16, tag: ['lib'] },
      outro:  { n: '延奏', t: 0, tag: ['outro'], buff: [{ id: 'djyz', n: '丹瑾延奏', to: 'next', d: 14, leave: 1, mods: { 'dpel:湮灭': .23 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'ero', 'b13', 'san', 'chaos', 'lib', 'b12', 'ero', 'b13', 'san', 'chaos', 'echo', 'outro'],
    gear: { weapon: '千古洑流', set: '轻云出月', echo: '无常凶鹭', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'heavy' },
  },
  buling: {
    name: '卜灵', el: '导电', weapon: '音感仪', hp: 10625, atk: 225, def: 1258,
    node: { atk: .12 }, passive: {},
    acts: {
      intro:  { n: '变奏·召灵遣将', ty: 'intro', m: 131.1, t: .7, ce: 10, est: 1, tag: ['intro', 'heal'] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      b14:    { n: '普攻 1-4', ty: 'basic', m: [20.73 * 2, 33.45 * 2, 23.51 * 2, 93.64], t: 2, ce: 20.1, est: 1, uses: 4 },
      b4:     { n: '普攻 4', ty: 'basic', m: 93.64, t: .4, ce: 7.5 },
      e:      { n: '共鸣技能·遁影牵雷', ty: 'skill', m: [58.4, 5.84 * 10], t: .9, ce: 23, cd: 15, tag: ['cast'] },
      h1:     { n: '重击·山雷颐', ty: 'heavy', m: 178.93, t: .7, ce: 0 },
      h2:     { n: '重击·震为雷', ty: 'heavy', m: 0, t: .7, ce: 0, tag: ['heal'] },
      lib:    { n: '共鸣解放·飞雷诀·归一', ty: 'lib', m: 536.79, t: 0, ce: 20, cd: 24, tag: ['lib'], leifa: 24, tick: { n: '五雷荡煞阵', ty: 'lib', m: 19.89, count: 12, gap: 2, fl: 2 } },
      outro:  { n: '延奏·祛祟', t: 0, tag: ['outro', 'heal'], buff: [{ id: 'blyz', n: '卜灵延奏', to: 'team', d: 30, mods: { dp: .15 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'b14', 'e', 'b4', 'h1', 'h2', 'b14', 'lib', 'echo', 'outro'],
    gear: { weapon: '奇幻变奏', set: '隐世回光', echo: '无归的谬误', c4: 'atk', c3a: 'er', c3b: 'er', c1: 'atk', s: { cr: 10, cd: 20, atk: 18, fatk: 80, er: 30, ty: 0 }, sty: 'lib' },
  },
  baizhi: {
    name: '白芷', el: '冷凝', weapon: '音感仪', hp: 12812, atk: 212, def: 1002,
    node: { hp: .12 }, passive: {},
    acts: {
      intro:  { n: '变奏·凝霜', ty: 'intro', m: 79.53, t: .9, ce: 10, tag: ['intro', 'heal'] },
      echo:   { n: '声骸技能', echo: 1, t: .4, est: 1 },
      b14:    { n: '普攻 1-4', ty: 'basic', m: [65.48, 78.57, 13.1 * 7, 78.57], t: 1.05, ce: 18.5, uses: 4 },
      e:      { n: '共鸣技能·应急预案', ty: 'skill', base: 'hp', m: 15.94, t: .45, ce: 34, est: 1, cd: 16, tag: ['cast', 'heal'], skillHeal: 1, buff: [{ id: 'tianlai', n: '天籁', to: 'next', d: 20, mods: { atk: .15 } }] },
      lib:    { n: '共鸣解放·刹那合璧', t: .4, ce: 20, est: 1, cd: 25, tag: ['lib', 'heal'], tick: { n: '频隙回响（协同）', ty: 'lib', base: 'hp', m: 4.07, count: 4, gap: 2.5, coord: 1 } },
      outro:  { n: '延奏·复苏清流', t: 0, tag: ['outro', 'heal'], buff: [{ id: 'bzyz', n: '白芷延奏', to: 'next', d: 30, mods: { dp: .15 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'b14', 'e', 'b14', 'lib', 'echo', 'outro'],
    gear: { weapon: '奇幻变奏', set: '隐世回光', echo: '无归的谬误', c4: 'hp', c3a: 'er', c3b: 'er', c1: 'hp', s: { cr: 0, cd: 40, hp: 18, atk: 0, fatk: 0, er: 40, ty: 0 }, sty: 'lib' },
  },
  yangyang: {
    name: '秧秧', mark1: '秧', el: '气动', weapon: '迅刀', hp: 10200, atk: 250, def: 1099,
    node: { atk: .12, 'el:气动': .12 }, passive: {},
    acts: {
      intro:  { n: '变奏·湛蓝礼赞', ty: 'intro', m: 79.52 * 2, t: .65, ce: 10, tag: ['intro'], buff: [{ id: 'qingfeng', n: '青风之怜', to: 'self', d: 8, mods: { 'el:气动': .08 } }] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      e:      { n: '共鸣技能·流风载域', ty: 'skill', m: [34.53 * 4, 207.19], t: .3, ce: 15, cd: 10, tag: ['cast'] },
      b14:    { n: '普攻 1-4', ty: 'basic', m: [44.73, 59.64, 46.81 * 2, 59.36 * 2, 79.14], t: 1.65, ce: 21.2, uses: 4 },
      feath:  { n: '空中攻击·释羽', ty: 'basic', m: [21.73 * 5, 126.81 * 2], t: 1.6, ce: 43 },
      lib:    { n: '共鸣解放·朔风旋涌', ty: 'lib', m: [46.58 * 12, 372.7], t: 0, ce: 20, cd: 16, tag: ['lib'] },
      outro:  { n: '延奏', t: 0, tag: ['outro'] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'e', 'b14', 'feath', 'lib', 'echo', 'outro'],
    gear: { weapon: '千古洑流', set: '轻云出月', echo: '无常凶鹭', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'lib' },
  },
  aalto: {
    name: '秋水', el: '气动', weapon: '佩枪', hp: 9850, atk: 262, def: 1075,
    node: { atk: .12, 'el:气动': .12 }, passive: {},
    /* 没有公开帧数，时长和协奏都是估计值 */
    acts: {
      intro:  { n: '变奏·佯攻', ty: 'intro', m: 66.27 * 3, t: 1, ce: 10, est: 1, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      e:      { n: '共鸣技能·雾化幻影', ty: 'skill', m: 59.65 * 6, t: .8, ce: 10, est: 1, cd: 10, tag: ['cast'] },
      b15:    { n: '普攻 1-5', ty: 'basic', m: [31.81, 53.02, 47.72 * 2, 50.37 * 2, 179.73], t: 2.8, ce: 25, est: 1, uses: 5 },
      bul:    { n: '雾化子弹 ×6', ty: 'skill', m: 59.65 * 6, t: 1, ce: 10, est: 1 },
      lib:    { n: '共鸣解放·雾里观花', ty: 'lib', m: 397.62, t: 0, ce: 20, est: 1, cd: 20, tag: ['lib'], buff: [{ id: 'xushi', n: '虚实之门', to: 'self', d: 10, mods: { atk: .1 } }] },
      outro:  { n: '延奏·消散的雾', t: 0, tag: ['outro'], buff: [{ id: 'qsyz', n: '秋水延奏', to: 'next', d: 14, leave: 1, mods: { 'dpel:气动': .23 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'e', 'lib', 'b15', 'bul', 'b15', 'echo', 'outro'],
    gear: { weapon: '停驻之烟', set: '轻云出月', echo: '无常凶鹭', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'skill' },
  },
  calcharo: {
    name: '卡卡罗', mark1: '罗', el: '导电', weapon: '长刃', hp: 10500, atk: 437, def: 1185,
    node: { atk: .12, cd: .16 }, passive: {},
    /* 没有公开帧数，时长和协奏都是估计值；一轮打 3 次死告 */
    acts: {
      intro:  { n: '变奏·必要的手段', ty: 'intro', m: 198.81 * 2, t: 1, ce: 10, est: 1, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      e:      { n: '共鸣技能·灭杀指令 1-3', ty: 'skill', m: [51.57 * 2, 68.76, 77.36 * 2, 103.14, 214.87 * 2], t: 2, ce: 15, est: 1, cd: 10, tag: ['cast'] },
      mercy:  { n: '重击·仁慈', ty: 'heavy', m: [39.11 * 8, 78.22], t: 1.1, ce: 15, est: 1, buff: [{ id: 'xuejue', n: '血战觉悟', to: 'self', d: 15, mods: { 'ty:lib': .1 } }] },
      lib:    { n: '共鸣解放·残响弑影', ty: 'lib', m: 596.43, t: 0, ce: 20, cd: 20, est: 1, tag: ['lib'] },
      h15:    { key: '普攻', n: '狂噬影狱 1-5', ty: 'basic', m: [88.07, 35.23 * 2, 52.84 * 2, 163.84, 34.82 * 6, 150.19 * 2], t: 2.4, ce: 8, est: 1, uses: 5 },
      death:  { n: '重击·死告', ty: 'lib', m: [97.77 * 8, 195.53], t: 1.3, ce: 8, est: 1 },
      outro:  { n: '延奏·掠影奇袭', ty: 'outro', m: [195.98, 391.96], t: 0, tag: ['outro'] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'e', 'mercy', 'echo', 'lib', 'h15', 'death', 'h15', 'death', 'h15', 'death', 'outro'],
    gear: { weapon: '苍鳞千嶂', set: '彻空冥雷', echo: '梦魇·云闪之鳞', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'lib' },
  },
  chixia: {
    name: '炽霞', el: '热熔', weapon: '佩枪', hp: 9087, atk: 300, def: 953,
    node: { atk: .12, 'el:热熔': .12 }, passive: {},
    /* 没有公开帧数，时长和协奏都是估计值 */
    acts: {
      intro:  { n: '变奏·堂堂登场', ty: 'intro', m: [49.21 * 2, 24.61 * 4], t: 1, ce: 10, est: 1, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      e:      { n: '共鸣技能·咻咻斗意', ty: 'skill', m: 31.81 * 8, t: .6, ce: 10, est: 1, cd: 9, charge: 2, tag: ['cast'] },
      b14:    { n: '普攻 1-4', ty: 'basic', m: [66.21, 48.32 * 2, 33.55 * 4, 232.61], t: 2.2, ce: 18, est: 1, uses: 4 },
      kaka:   { n: '咔咔压制 ×60', ty: 'skill', m: 19.89 * 60, t: 4, ce: 15, est: 1, tag: ['cast'], buff: [{ id: 'mala', n: '加麻加辣', to: 'self', d: 10, mods: { atk: .3 } }] },
      boom:   { n: '共鸣技能·轰轰', ty: 'skill', m: 437.39, mods: { all: .5 }, t: .8, ce: 5, est: 1 },
      lib:    { n: '共鸣解放·炽烈焰火', ty: 'lib', m: [57.84 * 11, 954.29], t: 0, ce: 20, est: 1, cd: 20, tag: ['lib'] },
      outro:  { n: '延奏·冲击波', ty: 'outro', m: 530, t: 0, tag: ['outro'] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'e', 'e', 'b14', 'kaka', 'boom', 'lib', 'echo', 'b14', 'outro'],
    gear: { weapon: '死与舞', set: '熔山裂谷', echo: '梦魇·燎照之骑', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'skill' },
  },
  jianxin: {
    name: '鉴心', el: '气动', weapon: '臂铠', hp: 14112, atk: 337, def: 1124,
    node: { atk: .12, cr: .08 }, passive: {},
    /* 没有公开帧数，时长和协奏都是估计值 */
    acts: {
      intro:  { n: '变奏·掌息之要', ty: 'intro', m: [33.8 * 3, 67.6], t: 1, ce: 10, est: 1, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      e:      { n: '共鸣技能·降气反击', ty: 'skill', m: 258.73, t: .8, ce: 12, est: 1, cd: 12, tag: ['cast'] },
      b14:    { n: '普攻 1-4', ty: 'basic', m: [69.46, 26.64 * 2, 79.9, 41.75 * 4, 113.4], t: 2.2, ce: 14, est: 1, uses: 4 },
      spiral: { n: '重击·混元气旋', ty: 'heavy', m: [24.86 * 10, 139.17, 377.74, 516.91], t: 4.5, ce: 30, est: 1, tag: ['heal'], shield: 4 },
      lib:    { n: '共鸣解放·涤净力场', ty: 'lib', m: [29.83 * 15, 636.2], mods: { all: .2 }, t: .5, ce: 20, est: 1, cd: 25, tag: ['lib'] },
      outro:  { n: '延奏', t: 0, tag: ['outro'], buff: [{ id: 'jxyz', n: '鉴心延奏', to: 'next', d: 14, leave: 1, mods: { 'dpty:lib': .38 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'e', 'b14', 'spiral', 'lib', 'b14', 'echo', 'outro'],
    gear: { weapon: '擎渊怒涛', set: '轻云出月', echo: '无常凶鹭', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'heavy' },
    gear3: { set: '隐世回光', echo: '无归的谬误' },
  },
  lingyang: {
    name: '凌阳', el: '冷凝', weapon: '臂铠', hp: 10387, atk: 437, def: 1209,
    node: { atk: .12, 'el:冷凝': .12 }, passive: {},
    acts: {
      intro:  { n: '变奏·睡狮蛰醒', ty: 'intro', m: 99.41 * 2, mods: { all: .5 }, t: 1.4, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      e:      { n: '共鸣技能·势式相承', ty: 'skill', m: 132.61, t: .35, ce: 3.3, tag: ['cast'] },
      lib:    { n: '共鸣解放·狮子奋迅', ty: 'lib', m: 397.62, t: 0, ce: 20, cd: 20, tag: ['lib'], buff: [{ id: 'shizi', n: '狮子奋迅', to: 'self', d: 14, mods: { 'el:冷凝': .5 } }] },
      rise:   { n: '重击·纵地金光', ty: 'heavy', m: 172.37, t: .4, ce: 2.6 },
      gy1:    { key: '普攻', n: '摇光金狮舞 1', ty: 'basic', m: [87.08 * 2, 116.11], t: .95, ce: 5.8 },
      gy2:    { key: '普攻', n: '摇光金狮舞 2', ty: 'basic', m: 31.77 * 6, t: .95, ce: 3.8 },
      roam:   { key: '共鸣技能', n: '翻山越涧＋习练', ty: 'skill', m: [82.88 * 2, 248.64], t: .6, ce: 7.6, tag: ['cast'] },
      kick:   { key: '普攻', n: '腿打连环', ty: 'basic', m: [36.03 * 8, 192.15], t: 1.6, ce: 9.6 },
      outro:  { n: '延奏·踏雪点星', ty: 'outro', m: 587.94, t: 0, tag: ['outro'] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'e', 'echo', 'lib', 'rise', 'gy1', 'roam', 'gy2', 'roam', 'gy1', 'roam', 'gy2', 'roam', 'gy1', 'roam', 'kick', 'outro'],
    gear: { weapon: '擎渊怒涛', set: '凝夜白霜', echo: '异构武装', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'skill' },
  },
  lumi: {
    name: '灯灯', el: '导电', weapon: '长刃', hp: 8500, atk: 337, def: 879,
    node: { atk: .12, cr: .08 }, passive: {},
    /* 没有公开帧数，时长和协奏都是估计值 */
    acts: {
      intro:  { n: '变奏·专项派送', ty: 'intro', m: 56.33 * 3, t: 1, ce: 10, est: 1, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      ep:     { key: '共鸣技能', n: '强化·前扑', ty: 'basic', m: 183.31 * 2, t: .9, ce: 12, est: 1, tag: ['cast'], buff: [{ id: 'jiasu', n: '加急件', to: 'self', d: 5, mods: { atk: .1 } }, { id: 'hongdeng', n: '红灯·导电', to: 'self', d: 5, mods: { 'el:导电': .1 } }] },
      red:    { n: '红灯聚光·普攻 1-3＋重击', ty: 'basic', m: [120.25, 138.32, 27.67 * 5, 93.73, 218.69, 88.18 * 2], t: 3.2, ce: 24, est: 1, uses: 4 },
      eb:     { key: '共鸣技能', n: '强化·后撤', ty: 'basic', m: 251.79, t: .8, ce: 12, est: 1, tag: ['cast'], buff: [{ id: 'jiasu', n: '加急件', to: 'self', d: 5, mods: { atk: .1 } }] },
      glare:  { key: '普攻', n: '强光 ×6', ty: 'basic', m: 81.52 * 6, t: 2.2, ce: 22, est: 1, uses: 6 },
      lib:    { n: '共鸣解放·啾啾专送', ty: 'lib', m: 954.29, t: 0, ce: 20, est: 1, cd: 20, tag: ['lib'] },
      outro:  { n: '延奏·强光穿射', ty: 'basic', m: 74.56 * 4, t: 0, tag: ['outro'], buff: [{ id: 'ddyz', n: '灯灯延奏', to: 'next', d: 10, leave: 1, mods: { 'dpty:skill': .38 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'ep', 'red', 'eb', 'lib', 'glare', 'echo', 'outro'],
    gear: { weapon: '浩境粼光', set: '轻云出月', echo: '无常凶鹭', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'basic' },
  },
  taoqi: {
    name: '桃祈', el: '湮灭', weapon: '长刃', hp: 8950, atk: 225, def: 1564,
    node: { def: .152, 'el:湮灭': .12 }, passive: {},
    acts: {
      intro:  { n: '变奏·携攻守阵', ty: 'intro', m: 208.76, t: 1.1, ce: 10, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      tc:     { key: '普攻', n: '御反之隙 1-3', ty: 'basic', base: 'def', m: [86.2, 110.93, 145.41], t: 1.6, ce: 15, uses: 3, shield: 3 },
      e:      { n: '共鸣技能·固若金汤', ty: 'skill', base: 'def', m: 134.92, t: .55, ce: 15, cd: 15, tag: ['cast'], buff: [{ id: 'panyan', n: '磐岩护壁', to: 'team', d: 15, mods: { def: .15 } }] },
      b14:    { n: '普攻 1-4', ty: 'basic', m: [90.15, 84.84, 55.67 * 2, 270.39], t: 2.15, ce: 28.5, uses: 4 },
      lib:    { n: '共鸣解放·不动如山', ty: 'lib', base: 'def', m: 449.71, t: 0, ce: 20, cd: 16, tag: ['lib'] },
      outro:  { n: '延奏', t: 0, tag: ['outro'], buff: [{ id: 'tqyz', n: '桃祈延奏', to: 'next', d: 14, leave: 1, mods: { 'dpty:skill': .38 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'tc', 'e', 'b14', 'lib', 'tc', 'echo', 'outro'],
    gear: { weapon: '异响空灵', set: '轻云出月', echo: '无常凶鹭', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'basic' },
  },
  youhu: {
    name: '釉瑚', el: '冷凝', weapon: '臂铠', hp: 9975, atk: 262, def: 1051,
    node: { atk: .12, cr: .08 }, passive: {},
    /* 没有公开帧数，时长和协奏都是估计值；奇珍赏按四种的平均倍率 */
    acts: {
      intro:  { n: '变奏·遂心匣', ty: 'intro', m: [89.47, 109.35], t: 1, ce: 10, est: 1, tag: ['intro'], buff: [{ id: 'jianlou', n: '捡漏', to: 'self', d: 14, mods: { 'el:冷凝': .15 } }] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      e:      { n: '共鸣技能·匣中问祯', ty: 'skill', m: 156.46, t: .7, ce: 12, est: 1, cd: 10, tag: ['cast', 'heal'], skillHeal: 1 },
      ant:    { key: '普攻', n: '奇珍赏', ty: 'skill', m: 257.6, t: .9, ce: 10, est: 1, tag: ['heal'] },
      frost:  { n: '重击·落霜坠', ty: 'heavy', m: 14.45 * 6, t: 1, ce: 6, est: 1 },
      poem:   { key: '长按普攻', n: '诗中物', ty: 'skill', m: 372.1, mods: { all: .7 }, t: 1.4, ce: 12, est: 1, tag: ['heal'] },
      lib:    { n: '共鸣解放·如意卜', ty: 'lib', m: 327.19, t: 0, ce: 20, est: 1, cd: 20, tag: ['lib'] },
      outro:  { n: '延奏·历久弥珍', t: 0, tag: ['outro'], buff: [{ id: 'yhyz', n: '釉瑚延奏·协同加深', to: 'next', d: 28, mods: { dpco: 1 } }] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'ant', 'e', 'ant', 'lib', 'ant', 'frost', 'ant', 'poem', 'echo', 'outro'],
    gear: { weapon: '呼啸重音', set: '隐世回光', echo: '无归的谬误', c4: 'cr', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'skill' },
  },
  yuanwu: {
    name: '渊武', el: '导电', weapon: '臂铠', hp: 8525, atk: 225, def: 1637,
    node: { def: .152, 'el:导电': .12 }, passive: {},
    /* 没有公开帧数，时长和协奏都是估计值 */
    acts: {
      intro:  { n: '变奏·轰雷', ty: 'intro', base: 'def', m: 63.62, t: 1, ce: 10, est: 1, tag: ['intro'] },
      echo:   { n: '声骸技能', echo: 1, t: .5, est: 1 },
      e:      { n: '共鸣技能·雷之楔', ty: 'skill', base: 'def', m: 23.86, t: .5, ce: 15, est: 1, cd: 3, tag: ['cast'], tick: { n: '雷之楔（协同）', ty: 'skill', base: 'def', m: 7.96, count: 10, gap: 1.2, coord: 1 } },
      up:     { key: '共鸣技能', n: '掀雷＋引爆', ty: 'skill', base: 'def', m: [39.77 * 1.4, 59.65], t: .8, ce: 15, est: 1, tag: ['cast'] },
      b15:    { n: '雷厉风行·普攻 1-5', ty: 'basic', base: 'def', m: [24.56, 25.91 * 2, 10.92 * 2, 16.38 * 2, 11.46 * 5, 16.37 * 3, 32.74], t: 2.4, ce: 20, est: 1, uses: 5 },
      lib:    { n: '共鸣解放·寂土重明', ty: 'lib', base: 'def', m: 174.96 * 2, t: 0, ce: 20, est: 1, cd: 20, tag: ['lib'] },
      outro:  { n: '延奏·落雷', t: 0, tag: ['outro'] },
      wait:   { n: '等待', t: .5 },
    },
    combo: ['intro', 'lib', 'b15', 'b15', 'up', 'echo', 'e', 'outro'],
    gear: { weapon: '袍泽之固', set: '轻云出月', echo: '无常凶鹭', c4: 'cd', c3a: 'el', c3b: 'el', c1: 'atk', s: { cr: 36, cd: 64, atk: 18, fatk: 80, er: 20, ty: 16 }, sty: 'skill' },
  },
};
/* 谐度破坏：3.0 起任何角色都能打，队里有附加“偏移”的角色时默认轴会自动带上一次 */
for (const k in CHARS) CHARS[k].acts.tb = { n: '谐度破坏', t: .8, est: 1, tune: 1 };

/* 武器：atk 90 级攻击，sub 副属性，mods 常驻效果。效果写 1 阶数值，高阶自动换算 */
const QSHAN = { id: 'qingshan', n: '苍鳞', to: 'self', d: 14, max: 2, mods: { 'ty:heavy': .24 } };
const BXJ = { id: 'beixi', n: '悲喜剧', to: 'self', d: 3, mods: { 'ty:heavy': .48 } };
const SYW = { id: 'siwu', n: '死与舞', to: 'self', d: 5, mods: { 'ty:skill': .48 } };
const YANHEN = { id: 'yanhen', n: '焰痕', to: 'self', d: 6, ext: { on: 'heavyDmg', d: 4, n: 1 }, mods: { 'ty:lib': .24 } };
const BUQU = { id: 'buqu', n: '不屈命定', to: 'self', d: 15, mods: { ign: .08, 'dp@er': .2 } };
const QIMING = { id: 'qiming', n: '永远的启明星', to: 'self', d: 8, mods: { 'ign:lib': .32, 'rest:lib': .1 } };
const YICAI = { id: 'yicai', n: '溢彩荧辉·普攻', to: 'self', d: 4, mods: { 'ty:basic': .36 } };
const ZHAORI = { id: 'zhaori', n: '昭日译注·声骸加深', to: 'self', d: 15, mods: { 'dpty:echo': .32 } };
const YUQUE = { id: 'yuque', n: '玉阙玄华', to: 'self', d: 30, mods: { 'dpty:skill': .36, 'rest:skill': .1 } };
const XIANMENG = { id: 'xianmeng', n: '衔梦照世之心', to: 'self', d: 30, mods: { cr: .15, 'el:导电': .225 } };
const QIHANG = { id: 'qihang', n: '长路启航之星', to: 'self', d: 8, mods: { cr: .2, 'el:热熔': .2 } };
const TANQIE = { id: 'tanqie', n: '昙切', to: 'self', d: 15, max: 3, mods: { 'ty:lib': .08 } };
const WANWU = { id: 'wanwu', n: '万物持存·解放', to: 'self', d: 15, mods: { 'ty:lib': .2 } };
const YUMIAN = { id: 'yumian', n: '驭冕·重击', to: 'self', d: 15, mods: { 'ty:heavy': .2 } };
const LIANGYI = { id: 'guangying3', n: '光影双生·无视防御', to: 'self', d: 6, mods: { ign: .08 } };
const WEAPONS = {
  '魇欲': { type: '音感仪', atk: 587, sub: { cr: .243 }, mods: { atk: .12 },
    on: { cast: [{ id: 'yanyu', n: '魇欲·普攻', to: 'self', d: 8, mods: { 'ty:basic': .12 } }], shift: [{ id: 'yanyu2', k: 'zx', n: '魇欲·热熔', to: 'self', d: 30, mods: { 'el:热熔': .24 } }, { id: 'yanyu3', k: 'zx', n: '魇欲·全队伤害', to: 'team', d: 30, mods: { all: .24 } }] } /* k：偏移的种类，zx 是震谐或恒谐，jx 是集谐；热熔加成和全队伤害只认恒谐、震谐，达妮娅拿着不会触发 */ },
  '时和岁稔': { type: '长刃', atk: 587, sub: { cr: .243 }, mods: { all: .12 },
    on: { intro: [{ id: 'suiyun', n: '岁蕴', to: 'self', d: 12, mods: { 'ty:skill': .24 } }],
          cast: [{ id: 'fuze', n: '福泽', to: 'self', d: 12, mods: { 'ty:skill': .24 } }] } },
  '浩境粼光': { type: '长刃', atk: 587, sub: { atk: .364 }, mods: { er: .128 },
    on: { cast: [{ id: 'linguang', n: '粼光', to: 'self', d: 12, max: 3, mods: { 'ty:lib': .07 } }] } },
  '赫奕流明': { type: '迅刀', atk: 587, sub: { cd: .486 }, mods: { atk: .12 }, feather: .04 },
  '千古洑流': { type: '迅刀', atk: 587, sub: { cr: .243 }, mods: { er: .128 },
    on: { cast: [{ id: 'fuliu', n: '洑流', to: 'self', d: 10, max: 2, mods: { atk: .06 } }] } },
  '琼枝冰绡': { type: '音感仪', atk: 500, sub: { cd: .72 }, mods: { atk: .12 },
    on: { cast: [{ id: 'bingxiao', n: '冰绡', to: 'self', d: 6, max: 3, cond: 'on', mods: { 'ty:basic': .12 } }],
          outro: [{ id: 'bingxiao2', n: '冰绡·离场', to: 'self', d: 27, cond: 'off', need: 'bingxiao', mods: { 'ty:basic': .52 } }] } },
  '掣傀之手': { type: '音感仪', atk: 500, sub: { cr: .36 }, mods: { all: .12 },
    on: { skillDmg: [{ id: 'miandian', n: '密电', to: 'self', d: 5, max: 2, mods: { atk: .12 } },
                     { id: 'miandian2', n: '密电·离场', to: 'self', d: 5, cond: 'off', mods: { atk: .12 } }] } },
  '星序协响': { type: '音感仪', ce: ['lib', 8], atk: 412, sub: { er: .77 }, mods: { hp: .12 },
    on: { skillHeal: [{ id: 'xingxu', n: '星序协响', to: 'team', d: 30, mods: { atk: .14 } }] } },
  '苍鳞千嶂': { type: '长刃', atk: 587, sub: { cd: .486 }, mods: { all: .12 },
    on: { intro: [QSHAN], lib: [QSHAN] } },
  '裁春': { type: '迅刀', atk: 587, sub: { cr: .243 }, mods: { atk: .12 },
    on: { basicDmg: [{ id: 'caichun', n: '裁春', to: 'self', d: 14, max: 3, per: 1, mods: { 'ty:basic': .1 } }],
          spend: [{ id: 'caichun2', n: '裁春·消耗协奏', to: 'self', d: 10, leave: 1, mods: { 'ty:basic': .4 } }] } },
  '不灭航路': { type: '迅刀', atk: 412, sub: { er: .77 }, mods: { cr: .08 },
    on: { lib: [{ id: 'bumie', n: '航路·解放', to: 'self', d: 10, mods: { 'ty:basic': .24 } }],
          basicDmg: [{ id: 'bumie2', n: '航路·普攻', to: 'self', d: 4, mods: { 'ty:basic': .24 } }] } },
  '诸方玄枢': { type: '臂铠', atk: 587, sub: { cr: .243 }, mods: { all: .12 },
    on: { lib: [{ id: 'xuanshu', n: '玄枢', to: 'self', d: 8, ext: { on: 'cast', d: 5, n: 3 }, mods: { 'ty:lib': .48 } }] } },
  '悲喜剧': { type: '臂铠', atk: 587, sub: { cr: .243 }, mods: { atk: .12 },
    on: { intro: [BXJ], basicCast: [BXJ] } },
  '擎渊怒涛': { type: '臂铠', atk: 587, sub: { atk: .364 }, mods: { er: .128 },
    on: { skillDmg: [{ id: 'qingyuan', n: '怒涛·普攻', to: 'self', d: 8, mods: { 'ty:basic': .1 } }],
          basicDmg: [{ id: 'qingyuan2', n: '怒涛·技能', to: 'self', d: 8, mods: { 'ty:skill': .1 } }] } },
  '死与舞': { type: '佩枪', atk: 500, sub: { cd: .72 }, mods: { atk: .12 },
    on: { intro: [SYW], lib: [SYW] } },
  '停驻之烟': { type: '佩枪', atk: 587, sub: { cr: .243 }, mods: { er: .128 },
    on: { outro: [{ id: 'tingzhu', n: '停驻之烟', to: 'next', d: 14, mods: { atk: .1 } }] } },
  '华彩乐段': { type: '佩枪', star: 4, atk: 337, sub: { er: .518 }, mods: {}, ce: ['cast', 8] },
  '漪澜浮录': { type: '音感仪', atk: 500, sub: { atk: .539 }, mods: { er: .128 },
    on: { basicDmg: [{ id: 'yilan', n: '漪澜', to: 'self', d: 8, max: 5, per: .5, mods: { 'ty:basic': .032 } }] } },
  '和光回唱': { type: '音感仪', atk: 500, sub: { cr: .36 }, mods: { atk: .12 },
    on: { fzHit: [{ id: 'heguang', n: '和光回唱', to: 'self', d: 6, max: 3, mods: { 'ty:basic': .14, 'ty:heavy': .14 } }],
          outro: [{ id: 'heguang2', n: '和光·光噪加深', to: 'team', d: 30, mods: { 'dpst:fz': .3 } }] } },
  '大海的馈赠': { type: '音感仪', star: 4, atk: 462, sub: { atk: .182 }, mods: {},
    on: { fzHit: [{ id: 'kuizeng', n: '大海的馈赠', to: 'self', d: 6, max: 4, per: 1, mods: { 'el:衍射': .06 } }] } },
  '海的呢喃': { type: '音感仪', atk: 500, sub: { cd: .72 }, mods: { atk: .12 },
    on: { echoCast: [{ id: 'meng2', n: '柔软的梦·第 2 层', to: 'self', d: 10, leave: 1, after: 'meng1', mods: { 'res:湮灭': .12 } },
                     { id: 'meng1', n: '柔软的梦·第 1 层', to: 'self', d: 10, leave: 1, mods: { 'ty:basic': .4 } }] } },
  '焰光裁定': { type: '臂铠', atk: 587, sub: { cd: .486 }, mods: { atk: .12 },
    on: { basicCast: [{ id: 'yanguang', n: '焰光裁定', to: 'self', d: 6, mods: { ign: .08, 'dpst:fz': .5 } }] } },
  '焰痕': { type: '长刃', atk: 587, sub: { cd: .486 }, mods: { atk: .12 },
    on: { intro: [YANHEN], lib: [YANHEN], heavyDmg: [{ id: 'yanhen2', n: '焰痕·全队', to: 'team', d: 30, after: 'yanhen', mods: { 'el:热熔': .24 } }] } },
  '不屈命定之冠': { type: '迅刀', atk: 412, sub: { hp: .722 }, mods: { hp: .12 },
    on: { intro: [BUQU], basicCast: [BUQU] } },
  '林间的咏叹调': { type: '佩枪', atk: 500, sub: { cr: .36 }, mods: { atk: .12 },
    on: { erAdd: [{ id: 'linjian', n: '林间的咏叹调', to: 'self', d: 10, mods: { 'el:气动': .24 } }],
          erHit: [{ id: 'linjian2', n: '咏叹调·减气动抗', to: 'team', d: 20, mods: { 'res:气动': .1 } }] } },
  '赝作的矮星': { type: '音感仪', atk: 500, sub: { cr: .36 }, mods: { atk: .12 }, on: { shift: [{ id: 'aixing', k: 'jx', n: '赝作的矮星·解放', to: 'self', d: 5, mods: { 'ty:lib': .36 } }], fbAdd: [{ id: 'aixing', n: '赝作的矮星·解放', to: 'self', d: 5, mods: { 'ty:lib': .36 } }] },
    onShiftTeam: { id: 'aixing2', k: 'jx', n: '赝作的矮星·攻击', to: 'self', d: 15, mods: { atk: .24 } } },
  '云琅': { type: '迅刀', atk: 500, sub: { cr: .36 }, mods: { atk: .12 },
    on: { shift: [{ id: 'yunlang', k: 'jx', n: '云琅·气动', to: 'self', d: 15, max: 5, mods: { 'el:气动': .112 } }, { id: 'yunlang2', k: 'jx', n: '云琅·无视防御', to: 'self', d: 15, afterMax: 'yunlang', mods: { ign: .1 } }] } },
  '千般渡': { type: '长刃', atk: 412, sub: { hp: .722 }, mods: { all: .12 },
    on: { shield: [{ id: 'chengtian', n: '千般渡·承天', to: 'self', d: 7, max: 6, mods: { cd: .04 } }, { id: 'chengtian2', n: '千般渡·重击暴击', to: 'self', d: 7, afterMax: 'chengtian', mods: { 'crty:heavy': .12 } }, { id: 'chengtian3', n: '千般渡·无视防御', to: 'self', d: 2, mods: { 'ign:heavy': .3 } }] } },
  '天之苍苍': { type: '迅刀', atk: 587, sub: { cr: .243 }, mods: { all: .12 }, on: { hvAdd: [{ id: 'cangcang', n: '天之苍苍', to: 'self', d: 8, mods: { 'dpty:heavy': .36, 'ign:heavy': .12 } }] } },
  '栖霞饮露': { type: '音感仪', ce: ['lib', 8], atk: 412, sub: { er: .77 }, mods: { hp: .12 }, /* 自己附加霜渐得【染雪色】、自己治疗得【生漪】，各 6 秒；两个同时持有时全队攻击 +20%。在场时两样都做过，下次延奏技能再给 6 秒 */
    on: { chAdd: [{ id: 'qixia_f', n: '染雪色', to: 'self', d: 6, mods: {} }, { id: 'qixia_c', n: '附加过霜渐', to: 'self', d: 999, mods: {} }, { id: 'qixia', n: '栖霞饮露·全队攻击', to: 'team', d: 6, mods: { atk: .2 }, all: ['qixia_f', 'qixia_h'] }],
      heal: [{ id: 'qixia_h', n: '生漪', to: 'self', d: 6, mods: {} }, { id: 'qixia_hm', n: '造成过治疗', to: 'self', d: 999, mods: {} }, { id: 'qixia', n: '栖霞饮露·全队攻击', to: 'team', d: 6, mods: { atk: .2 }, all: ['qixia_f', 'qixia_h'] }],
      outro: [{ id: 'qixia', n: '栖霞饮露·全队攻击', to: 'team', d: 6, mods: { atk: .2 }, all: ['qixia_c', 'qixia_hm'], eat: 1 }] } },
  '沉冥': { type: '迅刀', atk: 587, sub: { cr: .243 }, mods: { atk: .12 },
    on: { unison: [{ id: 'chenming', n: '沉冥·导电', to: 'self', d: 30, mods: { 'el:导电': .3 } }, { id: 'jinian', n: '沉冥·羁念', to: 'team', d: 30, mods: { 'el:导电': .24 } }], lowCon: [{ id: 'chenming2', n: '沉冥·怅念', to: 'self', d: 14, leave: 1, clear: ['jinian'], mods: { 'el:导电': .4 } }] } }, /* 获得同奏：自己导电 +30%，全队【羁念】导电 +24%；协奏消耗低于 100 时得【怅念】并移除【羁念】 */
  '玉阙玄华': { type: '音感仪', atk: 587, sub: { cr: .243 }, mods: { all: .12 }, on: { resp: [YUQUE], flAdd: [YUQUE, { id: 'yuque2', n: '玉阙玄华·电磁加深', to: 'team', d: 30, mods: { 'dpst:fl': .3 } }] } },
  '蜃影': { type: '佩枪', atk: 587, sub: { cd: .486 }, mods: { atk: .12 },
    on: { cast: [{ id: 'shenying', n: '蜃影·衍射', to: 'self', d: 14, max: 2, mods: { 'el:衍射': .2 } }], hack: [{ id: 'shenying2', n: '蜃影·重击加深', to: 'self', d: 14, mods: { 'dpty:heavy': .3, 'ign:heavy': .1 } }] } },
  '碎骨': { type: '佩枪', atk: 500, sub: { cd: .72 }, mods: { atk: .12 },
    on: { intro: [{ id: 'suigu', n: '碎骨·普攻', to: 'self', d: 14, mods: { 'ty:basic': .24 } }], hack: [{ id: 'suigu2', n: '碎骨·骇破普攻', to: 'self', d: 14, mods: { 'ty:basic': .12 } }, { id: 'suigu3', n: '碎骨·全队攻击', to: 'team', d: 30, mods: { atk: .24 } }] } },
  '安魂': { type: '佩枪', ce: ['lib', 8], atk: 412, sub: { er: .77 }, mods: { hp: .12 }, on: {} },
  '永远的启明星': { type: '迅刀', atk: 587, sub: { cr: .243 }, mods: { all: .12 }, on: { shift: [{ ...QIMING, k: 'zx' }], fbAdd: [QIMING] } },
  '溢彩荧辉': { type: '佩枪', atk: 587, sub: { cr: .243 }, mods: { atk: .12 },
    on: { intro: [YICAI], basicDmg: [YICAI], shiftBasic: [{ id: 'yicai2', n: '溢彩荧辉·全队伤害', to: 'team', d: 30, max: 3, mods: { all: .08 } }] } },
  '宙算仪轨': { type: '长刃', ce: ['lib', 8], atk: 412, sub: { er: .77 }, mods: { def: .16 },
    on: { field: [{ id: 'yigui', n: '宙算仪轨·全队暴伤', to: 'team', d: 25, mods: { cd: .2 } }] } /* 谐振场每 3 秒治疗一次，按全程覆盖 */ },
  '白昼之脊': { type: '臂铠', atk: 587, sub: { cr: .243 }, mods: { atk: .12 },
    on: { basicDmg: [{ id: 'baizhou', n: '白昼之脊·衍射', to: 'self', d: 4, mods: { 'el:衍射': .2 } }], shift: [{ id: 'baizhou2', k: 'jx', n: '白昼之脊·普攻加深', to: 'self', d: 6, mods: { 'dpty:basic': .2, 'ign:basic': .1 } }] } },
  '昭日译注': { type: '臂铠', atk: 587, sub: { cd: .486 }, mods: { atk: .12 },
    on: { intro: [ZHAORI], echoCast: [ZHAORI], echoDmg: [{ id: 'zhaori2', n: '昭日译注·无视防御', to: 'self', d: 6, mods: { ign: .1 } }] } },
  '存帧': { type: '音感仪', atk: 587, sub: { cr: .243 }, mods: { atk: .12 },
    on: { chAdd: [{ id: 'cunzhen', n: '存帧·冷凝', to: 'self', d: 12, mods: { 'el:冷凝': .3 } }, { id: 'cunzhen2', n: '存帧·全队攻击', to: 'team', d: 30, mods: { atk: .24 } }] } },
  '灼霜': { type: '迅刀', atk: 587, sub: { cr: .243 }, mods: { atk: .12 },
    on: { chAdd: [{ id: 'zhuoshuang', n: '灼霜', to: 'self', d: 6, mods: { 'dpel:冷凝': .28, 'ign:lib': .1 } }, { id: 'zhuoshuang2', n: '灼霜·霜渐加深', to: 'team', d: 6, mods: { 'dpst:ch': .2 } }] } },
  '幽冥的忘忧章': { type: '音感仪', atk: 587, sub: { cr: .243 }, mods: { atk: .12 },
    on: { echoDmg: [{ id: 'wangyou', n: '幽冥的忘忧章', to: 'self', d: 12, mods: { 'ty:skill': .32, 'dpty:echo': .32, ign: .08 } }] } },
  '驭冕铸雷之权': { type: '长刃', atk: 675, sub: { cr: .121 }, mods: { atk: .12 },
    on: { intro: [YUMIAN], cast: [YUMIAN], shield: [{ id: 'yumian2', n: '驭冕·无视防御', to: 'self', d: 7, max: 5, mods: { 'ign:heavy': .072 } }] } },
  '昙切': { type: '长刃', atk: 500, sub: { cr: .36 }, mods: { atk: .12 },
    on: { intro: [TANQIE], hvAdd: [TANQIE], fzAdd: [TANQIE], erAdd: [TANQIE], flAdd: [TANQIE], fbAdd: [TANQIE], chAdd: [TANQIE] },
    onStatus: { need: 'tanqie', buff: { id: 'tanqie2', n: '昙切·全伤害', to: 'self', d: 15, mods: { all: .24 } } } },
  '万物持存的注释': { type: '臂铠', atk: 500, sub: { cr: .36 }, mods: { atk: .12 },
    on: { intro: [WANWU, { id: 'wanwu2', n: '万物持存·无视防御', to: 'self', d: 7, max: 5, add: 5, mods: { 'ign:lib': .072 } }], lib: [WANWU], shield: [{ id: 'wanwu2', n: '万物持存·无视防御', to: 'self', d: 7, max: 5, mods: { 'ign:lib': .072 } }] } },
  '光影双生': { type: '佩枪', atk: 587, sub: { cd: .486 }, mods: { atk: .12 },
    on: { echoDmg: [{ id: 'guangying1', n: '光影双生·重击加深', to: 'self', d: 6, mods: { 'dpty:heavy': .24 } }, { ...LIANGYI, after: 'guangying2' }],
          heavyDmg: [{ id: 'guangying2', n: '光影双生·声骸加深', to: 'self', d: 6, mods: { 'dpty:echo': .24 } }, { ...LIANGYI, after: 'guangying1' }] } },
  '裁竹': { type: '迅刀', atk: 587, sub: { cr: .243 }, mods: { atk: .12 },
    on: { echoCast: [{ id: 'jiezhu', n: '解竹', to: 'self', d: 12, max: 2, leave: 1, mods: { 'ty:heavy': .3 } }],
          intro: [{ id: 'caizhu', n: '裁竹·全队声骸技能', to: 'team', d: 30, mods: { 'ty:echo': .2 } }] } },
  '奇幻变奏': { type: '音感仪', star: 4, atk: 337, sub: { er: .518 }, mods: {}, ce: ['cast', 8] },
  /* ---- 以下是常驻、四星和三星武器。star 没写的都是五星 ---- */
  '永续坍缩': { type: '迅刀', star: 4, atk: 462, sub: { atk: .182 }, mods: {  }, on: { cast: [{ id: 'wq1', n: '永续坍缩', to: 'self', d: 16, mods: { atk: .1 } }] } },
  '风流的寓言诗': { type: '迅刀', star: 4, atk: 462, sub: { atk: .182 }, mods: {  }, on: { negDmg: [{ id: 'wq2', n: '风流的寓言诗', to: 'self', d: 10, max: 4, per: 1, mods: { atk: .04 } }] } },
  '行进序曲': { type: '迅刀', star: 4, atk: 337, sub: { er: .518 }, mods: {  }, ce: ['cast', 8] },
  '暗夜迅刀·黑闪': { type: '迅刀', star: 3, atk: 325, sub: { atk: .243 }, mods: {  }, on: { intro: [{ id: 'wq3', n: '暗夜迅刀·黑闪', to: 'self', d: 10, mods: { atk: .08 } }] } },
  '远行者迅刀·旅迹': { type: '迅刀', star: 3, atk: 300, sub: { er: .323 }, mods: {  } },
  '血誓盟约': { type: '迅刀', atk: 587, sub: { er: .388 }, mods: {  }, on: { heal: [{ id: 'wq4', n: '血誓盟约', to: 'self', d: 6, mods: { 'ty:skill': .1 } }], flow: [{ id: 'wq5', n: '血誓盟约·气动加深', to: 'team', d: 30, cond: 'on', mods: { 'dpel:气动': .1 } }] } },
  '镭射切变': { type: '迅刀', atk: 587, sub: { er: .388 }, mods: { atk: .12 }, on: { strainDmg: [{ id: 'wq6', n: '镭射切变', to: 'self', d: 3, mods: { 'ty:skill': .24 } }] } },
  '不归孤军': { type: '迅刀', star: 4, atk: 412, sub: { atk: .303 }, mods: {  }, on: { intro: [{ id: 'wq7', n: '不归孤军', to: 'self', d: 15, mods: { atk: .15 } }] } },
  '翼锋': { type: '迅刀', star: 4, atk: 412, sub: { cr: .202 }, mods: {  }, on: { lib: [{ id: 'wq8', n: '翼锋', to: 'self', d: 15, mods: { atk: .072, 'ty:lib': .108 } }] } },
  '飞景': { type: '迅刀', star: 4, atk: 387, sub: { atk: .364 }, mods: {  }, on: { cast: [{ id: 'wq9', n: '飞景', to: 'self', d: 10, mods: { 'ty:basic': .2, 'ty:heavy': .2 } }] } },
  '西升': { type: '迅刀', star: 4, atk: 412, sub: { atk: .303 }, mods: {  }, on: { intro: [{ id: 'wq10', n: '西升（平均层数）', to: 'self', d: 12, mods: { atk: .07 } }] } },
  '心之锚': { type: '迅刀', star: 4, atk: 462, sub: { atk: .182 }, mods: {  }, on: { anyDmg: [{ id: 'wq11', n: '心之锚', to: 'self', d: 3, max: 10, per: 1, leave: 1, mods: { atk: .02 } }, { id: 'xinmao2', n: '心之锚·暴击', to: 'self', d: 3, leave: 1, afterMax: 'wq11', mods: { cr: .06 } }] } },
  '瞬斩刀-18型': { type: '迅刀', star: 4, atk: 387, sub: { atk: .364 }, mods: {  } },
  '戍关迅刀·镇海': { type: '迅刀', star: 3, atk: 300, sub: { hp: .303 }, mods: { 'ty:skill': .12 } },
  '源能迅刀·测贰': { type: '迅刀', star: 3, atk: 325, sub: { atk: .243 }, mods: {  } },
  '凋亡频移': { type: '长刃', star: 4, atk: 462, sub: { atk: .182 }, mods: {  }, on: { cast: [{ id: 'wq12', n: '凋亡频移', to: 'self', d: 16, mods: { atk: .1 } }] } },
  '容赦的沉思录': { type: '长刃', star: 4, atk: 462, sub: { atk: .182 }, mods: {  }, on: { negDmg: [{ id: 'wq13', n: '容赦的沉思录', to: 'self', d: 10, max: 4, per: 1, mods: { atk: .04 } }] } },
  '异响空灵': { type: '长刃', star: 4, atk: 337, sub: { er: .518 }, mods: {  }, ce: ['cast', 8] },
  '暗夜长刃·玄明': { type: '长刃', star: 3, atk: 325, sub: { atk: .243 }, mods: {  }, on: { intro: [{ id: 'wq14', n: '暗夜长刃·玄明', to: 'self', d: 10, mods: { atk: .08 } }] } },
  '远行者长刃·辟路': { type: '长刃', star: 3, atk: 300, sub: { er: .323 }, mods: {  } },
  '源能机锋': { type: '长刃', atk: 587, sub: { cd: .486 }, mods: { atk: .12 }, on: { strainDmg: [{ id: 'wq15', n: '源能机锋', to: 'self', d: 3, mods: { 'ty:lib': .24 } }] } },
  '金穹': { type: '长刃', star: 4, atk: 412, sub: { cd: .405 }, mods: {  }, on: { lib: [{ id: 'wq16', n: '金穹', to: 'self', d: 15, mods: { atk: .072, 'ty:heavy': .108 } }] } },
  '纹秋': { type: '长刃', star: 4, atk: 412, sub: { cr: .202 }, mods: {  }, on: { basicDmg: [{ id: 'wq17', n: '纹秋', to: 'self', d: 7, max: 5, per: 1, mods: { atk: .04 } }], heavyDmg: [{ id: 'wq17', n: '纹秋', to: 'self', d: 7, max: 5, per: 1, mods: { atk: .04 } }] } },
  '重破刃-41型': { type: '长刃', star: 4, atk: 412, sub: { er: .323 }, mods: { atk: .12 } },
  '永夜长明': { type: '长刃', star: 4, atk: 337, sub: { def: .615 }, mods: {  }, on: { intro: [{ id: 'wq18', n: '永夜长明', to: 'self', d: 15, mods: { atk: .08, def: .15 } }] } },
  '东落': { type: '长刃', star: 4, atk: 412, sub: { atk: .303 }, mods: {  }, on: { cast: [{ id: 'wq19', n: '东落（平均层数）', to: 'self', d: 12, mods: { atk: .075 } }] } },
  '钧天正音': { type: '长刃', star: 3, atk: 300, sub: { atk: .303 }, mods: {  }, ce: ['intro', 4] },
  '源能长刃·测壹': { type: '长刃', star: 3, atk: 300, sub: { def: .384 }, mods: {  } },
  '戍关长刃·定军': { type: '长刃', star: 3, atk: 325, sub: { atk: .243 }, mods: { 'ty:basic': .12, 'ty:heavy': .12 } },
  '尘云旋臂': { type: '臂铠', star: 4, atk: 462, sub: { atk: .182 }, mods: {  }, on: { cast: [{ id: 'wq20', n: '尘云旋臂', to: 'self', d: 16, mods: { atk: .1 } }] } },
  '酩酊的英雄志': { type: '臂铠', star: 4, atk: 462, sub: { atk: .182 }, mods: {  }, on: { negDmg: [{ id: 'wq21', n: '酩酊的英雄志', to: 'self', d: 10, max: 4, per: 1, mods: { atk: .04 } }] } },
  '呼啸重音': { type: '臂铠', star: 4, atk: 337, sub: { er: .518 }, mods: {  }, ce: ['cast', 8] },
  '暗夜臂铠·夜芒': { type: '臂铠', star: 3, atk: 325, sub: { atk: .243 }, mods: {  }, on: { intro: [{ id: 'wq22', n: '暗夜臂铠·夜芒', to: 'self', d: 10, mods: { atk: .08 } }] } },
  '远行者臂铠·破障': { type: '臂铠', star: 3, atk: 325, sub: { def: .307 }, mods: {  } },
  '脉冲协臂': { type: '臂铠', atk: 587, sub: { cr: .243 }, mods: { atk: .12 }, on: { strainDmg: [{ id: 'wq23', n: '脉冲协臂', to: 'self', d: 3, mods: { 'ty:basic': .24 } }] } },
  '凌空': { type: '臂铠', star: 4, atk: 412, sub: { cd: .405 }, mods: {  }, on: { lib: [{ id: 'wq24', n: '凌空', to: 'self', d: 15, mods: { atk: .072, 'ty:lib': .108 } }] } },
  '袍泽之固': { type: '臂铠', star: 4, atk: 337, sub: { def: .615 }, mods: {  }, on: { intro: [{ id: 'wq25', n: '袍泽之固', to: 'self', d: 15, mods: { 'ty:lib': .2 } }] } },
  '钢影拳-21丁型': { type: '臂铠', star: 4, atk: 387, sub: { er: .388 }, mods: {  } },
  '骇行': { type: '臂铠', star: 4, atk: 412, sub: { atk: .303 }, mods: {  }, on: { lib: [{ id: 'wq26', n: '骇行', to: 'self', d: 25, mods: { atk: .09, def: .09 } }] } },
  '金掌': { type: '臂铠', star: 4, atk: 412, sub: { cr: .202 }, mods: {  }, on: { cast: [{ id: 'wq27', n: '金掌', to: 'self', d: 15, mods: { 'ty:lib': .18 } }] } },
  '戍关臂铠·拔山': { type: '臂铠', star: 3, atk: 300, sub: { def: .384 }, mods: { 'ty:lib': .12 } },
  '源能臂铠·测肆': { type: '臂铠', star: 3, atk: 300, sub: { cd: .405 }, mods: {  } },
  '悖论喷流': { type: '佩枪', star: 4, atk: 462, sub: { atk: .182 }, mods: {  }, on: { cast: [{ id: 'wq28', n: '悖论喷流', to: 'self', d: 16, mods: { atk: .1 } }] } },
  '叙别的罗曼史': { type: '佩枪', star: 4, atk: 462, sub: { atk: .182 }, mods: {  }, on: { negDmg: [{ id: 'wq29', n: '叙别的罗曼史', to: 'self', d: 10, max: 4, per: 1, mods: { atk: .04 } }] } },
  '暗夜佩枪·暗星': { type: '佩枪', star: 3, atk: 325, sub: { atk: .243 }, mods: {  }, on: { intro: [{ id: 'wq30', n: '暗夜佩枪·暗星', to: 'self', d: 10, mods: { atk: .08 } }] } },
  '远行者佩枪·洞察': { type: '佩枪', star: 3, atk: 300, sub: { atk: .303 }, mods: {  } },
  '相位涟漪': { type: '佩枪', atk: 587, sub: { cd: .486 }, mods: { atk: .12 }, on: { teamTune: [{ id: 'wq31', n: '相位涟漪', to: 'self', d: 14, mods: { all: .2 } }] } },
  '飞逝': { type: '佩枪', star: 4, atk: 412, sub: { atk: .303 }, mods: {  } },
  '穿击枪-26型': { type: '佩枪', star: 4, atk: 387, sub: { atk: .364 }, mods: { atk: .12 } },
  '阳焰': { type: '佩枪', star: 4, atk: 412, sub: { cr: .202 }, mods: {  }, on: { basicDmg: [{ id: 'wq32', n: '阳焰', to: 'self', d: 7, max: 4, per: 1, mods: { atk: .022, 'ty:heavy': .022 } }], heavyDmg: [{ id: 'wq32', n: '阳焰', to: 'self', d: 7, max: 4, per: 1, mods: { atk: .022, 'ty:heavy': .022 } }] } },
  '奔雷': { type: '佩枪', star: 4, atk: 387, sub: { atk: .364 }, mods: {  }, on: { basicDmg: [{ id: 'wq33', n: '奔雷', to: 'self', d: 10, max: 3, per: 1, mods: { 'ty:skill': .07 } }], heavyDmg: [{ id: 'wq33', n: '奔雷', to: 'self', d: 10, max: 3, per: 1, mods: { 'ty:skill': .07 } }] } },
  '无眠烈火': { type: '佩枪', star: 4, atk: 412, sub: { atk: .303 }, mods: {  }, on: { intro: [{ id: 'wq34', n: '无眠烈火', to: 'self', d: 15, mods: { 'ty:skill': .2 } }] } },
  '戍关佩枪·平云': { type: '佩枪', star: 3, atk: 300, sub: { atk: .303 }, mods: { 'ty:skill': .12 } },
  '源能佩枪·测叁': { type: '佩枪', star: 3, atk: 325, sub: { atk: .243 }, mods: {  } },
  '核熔星盘': { type: '音感仪', star: 4, atk: 462, sub: { atk: .182 }, mods: {  }, on: { cast: [{ id: 'wq35', n: '核熔星盘', to: 'self', d: 16, mods: { atk: .1 } }] } },
  '虚饰的华尔兹': { type: '音感仪', star: 4, atk: 462, sub: { atk: .182 }, mods: {  }, on: { negDmg: [{ id: 'wq36', n: '虚饰的华尔兹', to: 'self', d: 10, max: 4, per: 1, mods: { atk: .04 } }] } },
  '暗夜矩阵·暝光': { type: '音感仪', star: 3, atk: 325, sub: { atk: .243 }, mods: {  }, on: { intro: [{ id: 'wq37', n: '暗夜矩阵·暝光', to: 'self', d: 10, mods: { atk: .08 } }] } },
  '远行者矩阵·探幽': { type: '音感仪', star: 3, atk: 300, sub: { er: .323 }, mods: {  } },
  '玻色星仪': { type: '音感仪', atk: 525, sub: { er: .388 }, mods: { atk: .12 }, on: { teamTune: [{ id: 'wq38', n: '玻色星仪', to: 'self', d: 14, mods: { atk: .12, 'ty:basic': .12 } }] } },
  '清音': { type: '音感仪', star: 4, atk: 412, sub: { cr: .202 }, mods: {  }, on: { lib: [{ id: 'wq39', n: '清音', to: 'self', d: 15, mods: { atk: .15 } }] } },
  '渊海回声': { type: '音感仪', star: 4, atk: 337, sub: { er: .518 }, mods: {  } },
  '异度': { type: '音感仪', star: 4, atk: 412, sub: { hp: .303 }, mods: {  } },
  '今州守望': { type: '音感仪', star: 4, atk: 387, sub: { atk: .364 }, mods: {  }, on: { intro: [{ id: 'wq40', n: '今州守望', to: 'self', d: 15, mods: { atk: .08, hp: .1 } }] } },
  '曜光': { type: '音感仪', star: 4, atk: 412, sub: { cd: .405 }, mods: {  }, on: { cast: [{ id: 'wq41', n: '曜光', to: 'self', d: 10, mods: { atk: .09, 'ty:basic': .09 } }] } },
  '鸣动仪-25型': { type: '音感仪', star: 4, atk: 337, sub: { er: .518 }, mods: {  }, on: { cast: [{ id: 'wq42', n: '鸣动仪-25型', to: 'self', d: 10, mods: { atk: .12 } }] } },
  '戍关音感仪·留光': { type: '音感仪', star: 3, atk: 325, sub: { atk: .243 }, mods: { 'ty:basic': .12, 'ty:heavy': .12 } },
  '源能音感仪·测五': { type: '音感仪', star: 3, atk: 300, sub: { hp: .303 }, mods: {  } },
};
/* 专属武器 */
const SIG = { anna: '魇欲', jinhsi: '时和岁稔', zhezhi: '琼枝冰绡', changli: '赫奕流明', shorekeeper: '星序协响', jiyan: '苍鳞千嶂', xiangli: '诸方玄枢', yinlin: '掣傀之手', camellya: '裁春', roccia: '悲喜剧', carlotta: '死与舞', phoebe: '和光回唱', zani: '焰光裁定', cantarella: '海的呢喃', brant: '不灭航路', lupa: '焰痕', cartethyia: '不屈命定之冠', ciaccona: '林间的咏叹调', phrolova: '幽冥的忘忧章', augusta: '驭冕铸雷之权', iuno: '万物持存的注释', galbrena: '光影双生', qiuyuan: '裁竹', chisa: '昙切', lynae: '溢彩荧辉', mornye: '宙算仪轨', aemeath: '永远的启明星', luuk: '白昼之脊', sigrika: '昭日译注', lucilla: '存帧', hiyuki: '灼霜', denia: '赝作的矮星', qingxiao: '云琅', jingran: '千般渡', xuanling: '天之苍苍', suisui: '栖霞饮露', suoming: '沉冥', hsin: '玉阙玄华', lucy: '蜃影', rebecca: '碎骨', lily: '安魂', roverA: '血誓盟约' };


/* 合鸣：mods 为 2 件套，on 为 5 件套（默认穿满 5 件）。pair：只有 3 件套效果，另外两件按自身属性的 2 件套（10%）计算 */
const SETS = {
  '血棘权欲之路': { mods: { 'el:热熔': .1 }, on: { outro: [{ id: 'xueji', n: '血棘权欲之路', to: 'next', d: 15, leave: 1, mods: { atk: .4 } }] } }, /* 5 件：被治疗并附加恒谐·偏移后延奏，下一位变奏登场攻击 +40% */
  '心怀明日之誓': { mods: { heal: .1 }, on: { heal: [{ id: 'xinhuai', n: '心怀明日之誓', to: 'team', d: 30, byEr: ['all', 0, .1, .25], mods: { all: 0 } }] } }, /* 5 件：治疗队友并损失生命后，全队伤害按自身共鸣效率提升（每 0.1% 加 0.01%，上限 25%） */
  '浮星祛暗': { mods: { 'el:衍射': .1 }, on: { intro: [{ id: 'fuxing', n: '浮星祛暗', to: 'self', d: 15, mods: { 'el:衍射': .3 } }] } },
  '熔山裂谷': { mods: { 'el:热熔': .1 }, on: { cast: [{ id: 'rongshan', n: '熔山裂谷', to: 'self', d: 15, mods: { 'el:热熔': .3 } }] } },
  '凝夜白霜': { mods: { 'el:冷凝': .1 }, on: { basicHeavy: [{ id: 'ningye', n: '凝夜白霜', to: 'self', d: 15, max: 3, mods: { 'el:冷凝': .1 } }] } },
  '隐世回光': { mods: {}, on: { heal: [{ id: 'yinshi', n: '隐世回光', to: 'team', d: 30, mods: { atk: .15 } }] } },
  '轻云出月': { mods: { er: .1 }, on: { outro: [{ id: 'qingyun', n: '轻云出月', to: 'next', d: 15, mods: { atk: .225 } }] } },
  '啸谷长风': { mods: { 'el:气动': .1 }, on: { intro: [{ id: 'xiaogu', n: '啸谷长风', to: 'self', d: 15, mods: { 'el:气动': .3 } }] } },
  '彻空冥雷': { mods: { 'el:导电': .1 }, on: { cast: [{ id: 'chekong1', n: '彻空冥雷·技能', to: 'self', d: 15, mods: { 'el:导电': .15 } }], heavyCast: [{ id: 'chekong2', n: '彻空冥雷·重击', to: 'self', d: 15, mods: { 'el:导电': .15 } }] } },
  '沉日劫明': { mods: { 'el:湮灭': .1 }, on: { basicHeavy: [{ id: 'chenri', n: '沉日劫明', to: 'self', d: 15, max: 4, mods: { 'el:湮灭': .075 } }] } },
  '幽夜隐匿之帷': { mods: { 'el:湮灭': .1 }, outroHit: { n: '幽夜隐匿之帷', el: '湮灭', m: 480 }, on: { outro: [{ id: 'youye', n: '幽夜隐匿之帷', to: 'next', d: 15, mods: { 'el:湮灭': .15 } }] } },
  '凌冽决断之心': { mods: { 'ty:skill': .12 }, on: { cast: [{ id: 'linglie1', n: '凌冽·冷凝', to: 'self', d: 15, mods: { 'el:冷凝': .225 } }], lib: [{ id: 'linglie2', n: '凌冽·技能', to: 'self', d: 5, max: 2, mods: { 'ty:skill': .18 } }] } },
  '此间永驻之光': { mods: { 'el:衍射': .1 }, on: { fzAdd: [{ id: 'yongzhu', n: '此间永驻之光', to: 'self', d: 15, mods: { cr: .2 } }], fz10: [{ id: 'yongzhu2', n: '永驻·10 层光噪', to: 'self', d: 15, mods: { 'el:衍射': .15 } }] } },
  '愿戴荣光之旅': { mods: { 'el:气动': .1 }, on: { erHit: [{ id: 'rongguang', n: '愿戴荣光之旅', to: 'self', d: 10, mods: { cr: .1, 'el:气动': .3 } }] } },
  '流云逝尽之空': { mods: { 'el:气动': .1 }, on: { erAdd: [{ id: 'liuyun', n: '流云逝尽之空', to: 'team', d: 20, mods: { 'el:气动': .15 } }, { id: 'liuyun2', n: '流云·自身', to: 'self', d: 20, mods: { 'el:气动': .15 } }] } },
  '无惧浪涛之勇': { mods: { er: .1, atk: .15 }, er250: .3, on: {} },
  '奔狼燎原之焰': { mods: { 'el:热熔': .1 }, on: { lib: [{ id: 'benlang', n: '奔狼燎原', to: 'team', d: 35, mods: { 'el:热熔': .15 } }, { id: 'benlang2', n: '奔狼·解放', to: 'self', d: 35, mods: { 'ty:lib': .2 } }] } },
  '碎梦亡鬼之魇': { pair: 2, one: 1, mods: {}, on: { hack: [{ id: 'suimeng', n: '碎梦亡鬼之魇', to: 'self', d: 15, mods: { 'ty:basic': .35, 'ty:heavy': .35 } }] } },
  '剪心辑梦之影': { mods: { atk: .1 }, on: { shift: [{ id: 'jianxin', n: '剪心辑梦·谐度增幅', to: 'team', d: 30, mods: { tbb: .2 } }] } },
  /* 高天共奏之曲：2 件共鸣效率 +10%；5 件协同攻击伤害 +80%，协同攻击命中且暴击时登场角色攻击 +20%（4 秒） */
  '高天共奏之曲': { mods: { er: .1, co: .8 }, coAtk: .2 },
  '清邪荡煞之心': { mods: { 'el:气动': .1 }, on: { shift: [{ id: 'qingxie', n: '清邪荡煞之心', to: 'self', d: 15, mods: { cd: .2, 'el:气动': .3 } }] } },
  '冥途夜行之灯': { mods: { hp: .1 }, on: { shield: [{ id: 'mingtu', n: '冥途夜行·暴击', to: 'self', d: 5, max: 4, mods: { cr: .05 } }, { id: 'mingtu2', n: '冥途夜行·热熔', to: 'self', d: 5, afterMax: 'mingtu', mods: { 'el:热熔': .15 } }] } },
  '羽落空尘之歌': { mods: { er: .1 }, on: { hvAdd: [{ id: 'yuluo', n: '玄翎之羽', to: 'self', d: 15, mods: { cr: .2, 'ty:heavy': .35 } }], chAdd: [{ id: 'yuluo2', n: '重明之羽', to: 'team', d: 10, byEr: ['atk', 0, .1, .25], mods: { atk: 0 } }] } },
  '衔梦照世之心': { mods: { 'el:导电': .1 }, on: { unison: [XIANMENG], flAdd: [XIANMENG] } },
  /* 斑驳粉饰之沫：附加聚爆效应时自身热熔 +10%（15 秒），期间延奏让下一位变奏登场角色热熔 +25%（15 秒） */
  '斑驳粉饰之沫': { mods: { 'el:热熔': .1 }, on: { fbAdd: [{ id: 'banbo', n: '斑驳粉饰·自身', to: 'self', d: 15, mods: { 'el:热熔': .1 } }], outro: [{ id: 'banbo2', n: '斑驳粉饰·下一位热熔', to: 'next', d: 15, after: 'banbo', mods: { 'el:热熔': .25 } }] } },
  '镜影流电之瞬': { mods: { 'el:导电': .1 }, on: { flAdd: [{ id: 'jingying', n: '镜影流电·自身', to: 'self', d: 15, mods: { 'el:导电': .1 } }], outro: [{ id: 'jingying2', n: '镜影流电·下一位导电', to: 'next', d: 15, after: 'jingying', mods: { 'el:导电': .25 } }] } },
  '茜染怀想之花': { mods: {}, on: { heal: [{ id: 'qianran', n: '茜染怀想之花', to: 'team', d: 30, mods: { atk: .1, 'atk@uni': .15 } }] } }, /* 获得或响应同奏的角色攻击再 +15% */
  '逆光跃彩之约': { mods: { 'el:衍射': .1 }, on: { outro: [{ id: 'niguang', n: '逆光跃彩之约', to: 'next', d: 15, leave: 1, mods: { atk: .15, 'atk@tbb': .3 } }] } },
  '流金溯真之式': { mods: { 'el:衍射': .1 }, on: { basicDmg: [{ id: 'liujin', n: '流金溯真之式', to: 'self', d: 5, max: 3, mods: { 'el:衍射': .1 } }], lib: [{ id: 'liujin2', n: '流金·解放时普攻加成', to: 'self', d: .1, after: 'liujin', mods: { 'ty:basic': .4 } }] } },
  '雪落无声之愿': { mods: { 'el:冷凝': .1 }, on: { chAdd: [{ id: 'xueluo', n: '雪落·冷凝', to: 'self', d: 15, mods: { 'el:冷凝': .1 } }], libDmg: [{ id: 'xueluo2', n: '雪落·暴击', to: 'self', d: 6, mods: { cr: .25 } }], outro: [{ id: 'xueluo3', n: '雪落·下一位冷凝', to: 'next', d: 15, unless: 'xueluo2', after: 'xueluo', mods: { 'el:冷凝': .25 } }] } },
  '长路启航之星': { mods: { 'el:热熔': .1 }, on: { shift: [QIHANG], fbAdd: [QIHANG] } },
  '星构寻辉之环': { mods: {}, on: { field: [{ id: 'xinggou', n: '星构寻辉之环', to: 'team', d: 25, mods: { atk: .25 } }] } },
  '听唤语义之愿': { mods: { 'el:气动': .1 }, on: { echoDmg: [{ id: 'tinghuan', n: '听唤语义之愿', to: 'self', d: 5, mods: { 'crty:echo': .2, 'el:气动': .15 } }] } },
  '失序彼岸之梦': { pair: 1, mods: {}, only: { phrolova: { cr: .2, 'ty:echo': .35 } }, on: {} },
  '荣斗铸锋之冠': { pair: 1, mods: {}, on: { shield: [{ id: 'rongdou', n: '荣斗铸锋之冠', to: 'self', d: 4, max: 5, mods: { atk: .06, cd: .04 } }] } },
  '焚羽猎魔之影': { pair: 1, mods: {}, on: {
    echoDmg: [{ id: 'fenyu1', n: '焚羽·重击暴击', to: 'self', d: 6, mods: { 'crty:heavy': .2 } }, { id: 'fenyu3', n: '焚羽·热熔', to: 'self', d: 6, after: 'fenyu2', mods: { 'el:热熔': .16 } }],
    heavyDmg: [{ id: 'fenyu2', n: '焚羽·声骸暴击', to: 'self', d: 6, mods: { 'crty:echo': .2 } }, { id: 'fenyu3', n: '焚羽·热熔', to: 'self', d: 6, after: 'fenyu1', mods: { 'el:热熔': .16 } }] } },
  '息界同调之律': { pair: 1, mods: {}, on: { echoCast: [{ id: 'xijie', n: '息界·重击', to: 'self', d: 4, mods: { 'ty:heavy': .3 } }] },
    teamEcho: { id: 'xijie2', n: '息界·全队声骸技能', to: 'team', d: 30, max: 4, mods: { 'ty:echo': .04 } } },
  '命理崩毁之弦': { pair: 1, mods: {}, on: { hvAdd: [{ id: 'mingli', n: '命理崩毁之弦', to: 'self', d: 5, mods: { atk: .2, 'ty:lib': .3 } }] } },
};

/* 首位声骸 */
const ECHOES = {
  '沉舰圣女': { el: '气动', m: 218.88, cd: 20, mods: { 'el:气动': .12, 'ty:basic': .12 } }, /* 4.0 新声骸，带血棘权欲之路；首位加成按游戏文本是气动伤害和普攻伤害 */
  '失航机鲨': { el: '热熔', m: [24.06 * 8, 45.01], cd: 20 }, /* 4.0 新声骸，带心怀明日之誓 */
  '角': { el: '衍射', m: [48.64, 19.46 * 5, 48.64 * 2], cd: 20,
    buff: [{ id: 'guangyin', n: '光阴之祝', to: 'self', d: 15, mods: { 'ty:skill': .16 } }],
    tick: { n: '光阴之祝（光雷）', ty: 'skill', el: '衍射', m: 16, count: 15 } },
  '梦魇·燎照之骑': { el: '热熔', m: 405, cd: 25, mods: { 'el:热熔': .12, 'ty:skill': .12 } },
  '辉萤军势': { el: '冷凝', m: [200.16, 200.16, 266.88], cd: 20,
    buff: [{ id: 'huiying', n: '辉萤军势', to: 'self', d: 15, add: 3, max: 3, mods: { 'el:冷凝': .04, 'ty:skill': .04 } }] },
  '梦魇·飞廉之猩': { el: '气动', m: [164.16, 21.89 * 5], cd: 20, mods: { 'el:气动': .12, 'ty:heavy': .12 } },
  '梦魇·云闪之鳞': { el: '导电', m: 405, cd: 25, mods: { 'el:导电': .12, 'ty:lib': .12 } },
  '梦魇·朔雷之鳞': { el: '导电', m: 405, cd: 25, mods: { 'el:导电': .12, 'ty:skill': .12 } },
  '罗蕾莱': { el: '湮灭', m: 405, cd: 25, mods: { 'el:湮灭': .12, 'ty:basic': .12 } },
  '无冠者': { el: '湮灭', m: [134.08 * 2, 100.56 * 2, 67.04 * 3], cd: 20, buff: [{ id: 'wuguan', n: '无冠者', to: 'self', d: 15, mods: { 'el:湮灭': .12, 'ty:skill': .12 } }] },
  '梦魇·无常凶鹭': { el: '湮灭', m: 405, cd: 25, mods: { 'el:湮灭': .12, 'ty:heavy': .12 } },
  '异构武装': { el: '冷凝', m: 405, cd: 25, mods: { 'el:冷凝': .12, 'ty:skill': .12 } },
  '梦魇·哀声鸷': { el: '衍射', m: 273.6, cd: 20, fzMul: 2, mods: { 'el:衍射': .12 } },
  /* 荣光节使（3 费）：跃起砸地 118.80% 衍射伤害，并生成 4 道【凛冽裁决】各 59.40%；首位装配时自身衍射伤害 +12%、重击伤害 +12% */
  '荣光节使': { el: '衍射', m: [118.8, 59.4 * 4], cd: 20, mods: { 'el:衍射': .12, 'ty:heavy': .12 } },
  '叹息古龙': { el: '热熔', m: 36.81 * 5, cd: 25, mods: { 'el:热熔': .12, 'ty:basic': .12 } },
  '荣耀狮像': { el: '热熔', m: [82.08, 191.52], cd: 20, mods: { 'el:热熔': .12, 'ty:lib': .12 } },
  '共鸣回响·芙露德莉斯': { el: '气动', m: [27.36 * 8, 136.68], cd: 20, mods: { 'el:气动': .1 }, extra: { cartethyia: { 'el:气动': .1 } } },
  '无常凶鹭': { el: '湮灭', m: 310.56, cd: 20,
    buff: [{ id: 'xionglu0', n: '凶鹭待命', to: 'self', d: 15, hide: 1, mods: {} }],
    onOutro: { need: 'xionglu0', buff: { id: 'xionglu', n: '无常凶鹭', to: 'next', d: 15, mods: { all: .12 } } } },
  '梦魇·赫卡忒': { el: '湮灭', m: 152.39 * 3, cd: 25, mods: { 'el:湮灭': .12, 'ty:echo': .2 } },
  /* 赫卡忒（高天共奏之曲）：召唤 3 个冥月侍女，旋刃每段 45.59%（段数未公开，按 3 段算）；首位装配时自身协同攻击伤害 +40% */
  '赫卡忒': { el: '湮灭', m: 45.59 * 3, cd: 20, mods: { co: .4 } },
  '伪作的神王': { el: '导电', m: 55.35 * 4, cd: 8, introHit: 405, mods: { 'el:导电': .12, 'ty:heavy': .12 } },
  '海之女': { el: '气动', m: [13.68 * 10, 164.16], cd: 20, mods: { 'el:气动': .12, 'ty:lib': .12 } },
  '共鸣回响·梦魇亚当·重锤': { m: 273.6, cd: 20, mods: {}, extra: { lucy: { cr: .15 }, rebecca: { cr: .15 } } },
  '天傀劫煞': { el: '气动', m: 405, cd: 25, mods: { 'el:气动': .1 }, self: { on: ['shift'], b: { id: 'tiankui', n: '天傀劫煞', to: 'self', d: 15, mods: { 'el:气动': .1 } } } },
  '万囮牢·朽躯': { el: '热熔', base: 'hp', m: [10.2, .37 * 19], cd: 20, mods: { 'el:热熔': .12, 'ty:heavy': .12 } },
  '千傀重楼': { el: '湮灭', m: [109.44, 41.04 * 4], cd: 20, mods: { 'el:湮灭': .12, 'ty:heavy': .12 } },
  /* 封庭械囿（4 费，羽落空尘之歌）：猛击 237.60% 冷凝伤害；首位装配时自身治疗效果加成 +10%（不影响伤害，这里没有算治疗） */
  '封庭械囿': { el: '冷凝', m: 237.6, cd: 20, mods: {} },
  '共鸣回响·天演溯心': { el: '导电', m: [27.36 * 4, 164.16], cd: 20, mods: { 'el:导电': .1 }, self: { on: ['unison', 'flAdd'], b: { id: 'tianyan', n: '天演溯心', to: 'self', d: 30, mods: { 'el:导电': .1 } } } },
  /* 迷胧幻蛾（3 费）：衍射伤害；使用后 15 秒内延奏，下一位变奏登场角色攻击 +12%（库街区 wiki） */
  '迷胧幻蛾': { el: '衍射', m: 405, cd: 25, buff: [{ id: 'milong0', n: '迷胧幻蛾待命', to: 'self', d: 15, hide: 1, mods: {} }],
    onOutro: { need: 'milong0', buff: { id: 'milong', n: '迷胧幻蛾', to: 'next', d: 15, mods: { atk: .12 } } } },
  /* 共鸣回响·达妮娅（4 费）：热熔伤害；使用后 15 秒内延奏，下一位变奏登场角色热熔伤害加成 +12% */
  '共鸣回响·达妮娅': { el: '热熔', m: 273.6, cd: 20, buff: [{ id: 'dnecho0', n: '共鸣回响·达妮娅待命', to: 'self', d: 15, hide: 1, mods: {} }],
    onOutro: { need: 'dnecho0', buff: { id: 'dnecho', n: '共鸣回响·达妮娅', to: 'next', d: 15, mods: { 'el:热熔': .12 } } } },
  /* 格洛犸图（3 费）：践踏 273.60% 冷凝伤害；使用后 15 秒内延奏，下一位变奏登场角色冷凝伤害加成 +12%（encore.moe 官方文本） */
  '格洛犸图': { el: '冷凝', m: 273.6, cd: 20, buff: [{ id: 'gelou0', n: '格洛犸图待命', to: 'self', d: 15, hide: 1, mods: {} }],
    onOutro: { need: 'gelou0', buff: { id: 'gelou', n: '格洛犸图', to: 'next', d: 15, mods: { 'el:冷凝': .12 } } } },
  '海维夏': { el: '衍射', m: 27.36 * 10, cd: 20, buff: [{ id: 'haiweixia0', n: '海维夏待命', to: 'self', d: 15, hide: 1, mods: {} }],
    onOutro: { need: 'haiweixia0', buff: { id: 'haiweixia', n: '海维夏', to: 'next', d: 15, mods: { all: .1 } } } },
  '解形煞': { el: '热熔', m: 273.6, cd: 20, mods: { er: .1 } }, /* 茜染怀想之花套的首位声骸：佩戴者共鸣效率 +10% */
  /* 3C 首位声骸。两把同时装配时冷却 8 秒、可存 2 次，渊陨重锋改算衍射。渊陨重锋是 5 秒内连射，每发 2.01%，发数没有公开，按每秒 10 发估 */
  '双极·星升辉铳': { el: '衍射', m: 80.51 * 2, cd: 8, mods: { 'el:衍射': .12, 'ty:basic': .12 } },
  '双极·渊陨重锋': { el: '导电', m: 2.01 * 50, cd: 8, mods: { 'el:导电': .12, 'ty:basic': .12 } },
  '绝息魄': { el: '导电', m: 91.18 * 3, cd: 20, mods: {}, buff: [{ id: 'juexi0', n: '绝息魄待命', to: 'self', d: 15, hide: 1, mods: {} }],
    onOutro: { need: 'juexi0', buff: { id: 'juexi', n: '绝息魄', to: 'next', d: 15, mods: { 'el:导电': .12 } } } },
  '炉芯机骸': { el: '热熔', m: 351, cd: 20, mods: { er: .1 } },
  '辛吉勒姆': { el: '热熔', m: [68.4, 205.2], cd: 20, mods: {}, extra: { aemeath: { 'ty:lib': .25 } } },
  '无铭探索者': { el: '气动', m: 273.6, cd: 20, mods: { 'el:气动': .12, 'ty:echo': .2 } },
  '共鸣回响·鸣式·虚造神型': { el: '冷凝', m: [21.88 * 5, 164.16], cd: 20, mods: { 'el:冷凝': .12, 'ty:lib': .12 } },
  '蚀脊龙': { el: '热熔', m: 273.6, cd: 20, mods: { 'el:热熔': .12, 'ty:echo': .2 } },
  '共鸣回响·芬莱克': { el: '气动', m: 273.6, cd: 20, mods: { 'el:气动': .12, 'ty:heavy': .12 } },
  '共鸣回响·鸣式·利维亚坦': { el: '湮灭', m: 131.04 * 2, cd: 25, mods: { 'el:湮灭': .12, 'ty:lib': .12 },
    tick: { n: '坍缩核心', ty: 'echo', el: '湮灭', m: 24.57, count: 8, gap: .5, hvMul: 2 } },
  '鸣钟之龟': { el: '冷凝', m: 145.92, base: 'def', cd: 20,
    buff: [{ id: 'mingzhong', n: '鸣钟之盾', to: 'team', cond: 'on', d: 15, mods: { all: .1 } }] },
  '无归的谬误': { el: '衍射', m: 15.86, base: 'hp', cd: 20,
    buff: [{ id: 'miuwu', n: '无归的谬误', to: 'team', d: 20, mods: { atk: .1 } },
           { id: 'miuwu2', n: '谬误·共鸣效率', to: 'self', d: 20, hide: 1, mods: { er: .1 } }] },
};
/* 需要变身的声骸：放在延奏前，切人后会自己在场上放完，只占一点点出手时间 */
for (const k of ['梦魇·燎照之骑', '辉萤军势', '梦魇·云闪之鳞', '梦魇·朔雷之鳞', '罗蕾莱', '无冠者', '无常凶鹭', '梦魇·无常凶鹭', '异构武装', '叹息古龙', '伪作的神王', '炉芯机骸', '迷胧幻蛾', '天傀劫煞', '梦魇·赫卡忒']) ECHOES[k].tf = 1;

/* 5 星满级声骸主词条 */
const MAIN = {
  c4: { cr: ['暴击 22%', { cr: .22 }], cd: ['暴击伤害 44%', { cd: .44 }], atk: ['攻击 33%', { atk: .33 }], hp: ['生命 33%', { hp: .33 }], def: ['防御 41.8%', { def: .418 }], heal: ['治疗 26.4%', { heal: .264 }] },
  c3: { el: ['属性伤害 30%', { EL: .3 }], atk: ['攻击 30%', { atk: .3 }], er: ['共鸣效率 32%', { er: .32 }], hp: ['生命 30%', { hp: .3 }], def: ['防御 38%', { def: .38 }] },
  c1: { atk: ['攻击 18% ×2', { atk: .36 }], hp: ['生命 22.8% ×2', { hp: .456 }], def: ['防御 18% ×2', { def: .36 }] },
  flat: { atk: 350, hp: 4560 },
};

/* 首次打开时的队伍 */
const DEFAULT_TEAM = ['jinhsi', 'zhezhi', 'verina'];

/* 角色定位。一名角色可以出现在多个列表里，这样的角色放哪个位置都行。
   推荐配队：1 号位主 C，2 号位副 C 或辅助，3 号位生存或辅助 */
/* 高链主C：这些角色平时是副C，到这个链数后站 1 号位、自己是全队伤害最高，且队伍 DPS 不低于他当队友时最强队伍的 80%（按模型算） */
const MAIN_AT = { ciaccona: 1, qiuyuan: 3, lupa: 3, iuno: 3, chisa: 3, denia: 3, rebecca: 3, lynae: 5, zhezhi: 6, yinlin: 6, roccia: 6, cantarella: 6, lucilla: 6 };
const ROLES = {
  main: ['hsin', 'lucy', 'xuanling', 'qingxiao', 'jingran', 'suoming', 'aemeath', 'hiyuki', 'sigrika', 'luuk', 'jinhsi', 'camellya', 'xiangli', 'jiyan', 'carlotta', 'zani', 'cartethyia', 'phrolova', 'augusta', 'galbrena', 'changli', 'phoebe', 'brant', 'roverE', 'roverH', 'encore', 'calcharo', 'lingyang', 'chixia'],
  sub: ['anna', 'zhezhi', 'changli', 'mortefi', 'yinlin', 'sanhua', 'roccia', 'phoebe', 'cantarella', 'brant', 'lupa', 'ciaccona', 'phrolova', 'iuno', 'qiuyuan', 'chisa', 'lynae', 'lucilla', 'denia', 'rebecca', 'suoming', 'roverE', 'roverS', 'roverH', 'danjin', 'encore', 'yangyang', 'aalto', 'chixia', 'jianxin', 'lumi', 'taoqi', 'yuanwu'],
  heal: ['verina', 'shorekeeper', 'brant', 'cantarella', 'chisa', 'mornye', 'suisui', 'lily', 'buling', 'baizhi', 'roverA', 'roverS', 'youhu', 'jianxin'],
};

/* 立绘：把你有权使用的图片放进 art 文件夹，在下面的大括号里每行登记一张，所有访客都能看到。
   格式：'角色中文名': 'art/文件名',   例如：
   '爱弥斯': 'art/爱弥斯.png',
   '琳奈': 'art/琳奈.jpg',
   角色名要和页面上显示的完全一样（如“秧秧·玄翎”“漂泊者·衍射”），文件名大小写和扩展名也要完全一致。
   没登记的角色显示属性底图；访客自己导入的图只存在他自己的浏览器里 */
const ART = {
  anna: 'art/anna.webp', // 安娜
  hsin: 'art/hsin.webp', // 心
  danjin: 'art/danjin.webp', // 丹瑾
  rebecca: 'art/rebecca.webp', // 丽贝卡
  qiuyuan: 'art/qiuyuan.webp', // 仇远
  jinhsi: 'art/jinhsi.webp', // 今汐
  lingyang: 'art/lingyang.webp', // 凌阳
  chisa: 'art/chisa.webp', // 千咲
  buling: 'art/buling.webp', // 卜灵
  calcharo: 'art/calcharo.webp', // 卡卡罗
  cartethyia: 'art/cartethyia.webp', // 卡提希娅
  yinlin: 'art/yinlin.webp', // 吟霖
  galbrena: 'art/galbrena.webp', // 嘉贝莉娜
  cantarella: 'art/cantarella.webp', // 坎特蕾拉
  ciaccona: 'art/ciaccona.webp', // 夏空
  augusta: 'art/augusta.webp', // 奥古斯塔
  shorekeeper: 'art/shorekeeper.webp', // 守岸人
  encore: 'art/encore.webp', // 安可
  iuno: 'art/iuno.webp', // 尤诺
  brant: 'art/brant.webp', // 布兰特
  phrolova: 'art/phrolova.webp', // 弗洛洛
  jiyan: 'art/jiyan.webp', // 忌炎
  zhezhi: 'art/zhezhi.webp', // 折枝
  sanhua: 'art/sanhua.webp', // 散华
  jingran: 'art/jingran.webp', // 景燃
  taoqi: 'art/taoqi.webp', // 桃祈
  camellya: 'art/camellya.webp', // 椿
  lucilla: 'art/lucilla.webp', // 洛瑟菈
  qingxiao: 'art/qingxiao.webp', // 清宵
  yuanwu: 'art/yuanwu.webp', // 渊武
  roccia: 'art/roccia.webp', // 洛可可
  carlotta: 'art/carlotta.webp', // 珂莱塔
  roverE: 'art/roverE.webp', // 漂泊者·导电
  roverA: 'art/roverA.webp', // 漂泊者·气动
  roverS: 'art/roverE.webp', // 漂泊者·衍射（没有单独的图，和导电共用）
  roverH: 'art/roverE.webp', // 漂泊者·湮灭（没有单独的图，和导电共用）
  lumi: 'art/lumi.webp', // 灯灯
  chixia: 'art/chixia.webp', // 炽霞
  aemeath: 'art/aemeath.webp', // 爱弥斯
  lynae: 'art/lynae.webp', // 琳奈
  baizhi: 'art/baizhi.webp', // 白芷
  xiangli: 'art/xiangli.webp', // 相里要
  aalto: 'art/aalto.webp', // 秋水
  yangyang: 'art/yangyang.webp', // 秧秧
  xuanling: 'art/xuanling.webp', // 秧秧·玄翎
  suisui: 'art/suisui.webp', // 穗穗
  hiyuki: 'art/hiyuki.webp', // 绯雪
  verina: 'art/verina.webp', // 维里奈
  lily: 'art/lily.webp', // 莉莉
  mornye: 'art/mornye.webp', // 莫宁
  mortefi: 'art/mortefi.webp', // 莫特斐
  phoebe: 'art/phoebe.webp', // 菲比
  sigrika: 'art/sigrika.webp', // 西格莉卡
  zani: 'art/zani.webp', // 赞妮
  denia: 'art/denia.webp', // 达妮娅
  youhu: 'art/youhu.webp', // 釉瑚
  jianxin: 'art/jianxin.webp', // 鉴心
  suoming: 'art/suoming.webp', // 锁暝
  changli: 'art/changli.webp', // 长离
  luuk: 'art/luuk.webp', // 陆·赫斯
  lupa: 'art/lupa.webp', // 露帕
  lucy: 'art/lucy.webp', // 露西
};

/* 理想副词条：每名角色保持默认的有效副词条条数（约 17 条），按所在最强队伍的总 DPS 重新分配。
   每条按平均档计：暴击 8.4、暴伤 16.8、攻击 9、生命 9、固定攻击 45、共鸣效率 9.6、类型伤害 9；同一属性最多 5 条，共鸣效率不少于默认。
   由 subopt.js 生成。没列出的角色（多为纯辅助）怎么分对队伍几乎没影响 */
const IDEAL = {
  jinhsi: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  zhezhi: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  changli: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  jiyan: { cr: 42, cd: 84, atk: 45, er: 19.2 },
  mortefi: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  xiangli: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  yinlin: { cr: 33.6, cd: 84, atk: 36, er: 19.2 },
  camellya: { cr: 33.6, cd: 84, atk: 45, er: 19.2 },
  sanhua: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  roccia: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  carlotta: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  phoebe: { cr: 42, cd: 84, atk: 27, er: 19.2 },
  zani: { cr: 33.6, cd: 84, atk: 45, er: 19.2 },
  cantarella: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  brant: { cr: 42, cd: 84, er: 48, ty: 9 },
  lupa: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  cartethyia: { cr: 42, cd: 84, er: 19.2, hp: 27 },
  ciaccona: { cr: 42, cd: 84, atk: 27, er: 28.8 },
  phrolova: { cr: 42, cd: 84, atk: 36 },
  augusta: { cr: 42, cd: 84, atk: 27, er: 9.6, ty: 18 },
  iuno: { cr: 33.6, cd: 84, atk: 18, er: 19.2, ty: 27 },
  galbrena: { cr: 42, cd: 84, atk: 45, er: 19.2 },
  qiuyuan: { cr: 42, cd: 84, atk: 27, er: 28.8 },
  chisa: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  lynae: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  aemeath: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  luuk: { cr: 42, cd: 84, atk: 45, er: 19.2 },
  sigrika: { cr: 33.6, cd: 84, atk: 18, er: 48 },
  lucilla: { cr: 42, cd: 84, atk: 36 },
  hiyuki: { cr: 42, cd: 84, atk: 9, er: 19.2, ty: 27 },
  denia: { cr: 42, cd: 84, er: 19.2, ty: 36 },
  qingxiao: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  jingran: { cr: 42, cd: 84, er: 19.2, hp: 27 },
  xuanling: { cr: 42, cd: 84, atk: 27, er: 19.2, ty: 9 },
  suoming: { cr: 25.2, cd: 84, atk: 45, er: 19.2, ty: 9 },
  hsin: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  lucy: { cr: 33.6, cd: 84, atk: 45, er: 19.2 },
  rebecca: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  roverE: { cr: 33.6, cd: 84, atk: 45, er: 19.2 },
  roverS: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  roverH: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  roverA: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  encore: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  danjin: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  yangyang: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  aalto: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  calcharo: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  chixia: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  jianxin: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  lingyang: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  lumi: { cr: 42, cd: 84, atk: 27, er: 19.2, ty: 9 },
  taoqi: { cr: 42, cd: 84, er: 19.2, ty: 36 },
  youhu: { cr: 42, cd: 84, atk: 36, er: 19.2 },
  yuanwu: { cr: 42, cd: 84, er: 19.2, ty: 36 },
};
for (const k in IDEAL) CHARS[k].ideal = IDEAL[k];

/* 有图标的武器（图片在 wpn/ 文件夹，文件名就是武器名） */
const WIMG = new Set(["魇欲", "万物持存的注释", "不屈命定之冠", "不归孤军", "不灭航路", "东落", "云琅", "今州守望", "停驻之烟", "光影双生", "凋亡频移", "凌空", "千古洑流", "千般渡", "华彩乐段", "叙别的罗曼史", "呼啸重音", "和光回唱", "大海的馈赠", "天之苍苍", "奇幻变奏", "奔雷", "存帧", "安魂", "宙算仪轨", "容赦的沉思录", "尘云旋臂", "幽冥的忘忧章", "异响空灵", "异度", "心之锚", "悖论喷流", "悲喜剧", "掣傀之手", "擎渊怒涛", "无眠烈火", "时和岁稔", "昙切", "星序协响", "昭日译注", "曜光", "林间的咏叹调", "栖霞饮露", "核熔星盘", "死与舞", "永夜长明", "永续坍缩", "永远的启明星", "沉冥", "浩境粼光", "海的呢喃", "清音", "渊海回声", "源能机锋", "溢彩荧辉", "漪澜浮录", "灼霜", "焰光裁定", "焰痕", "玉阙玄华", "玻色星仪", "琼枝冰绡", "白昼之脊", "相位涟漪", "瞬斩刀-18型", "碎骨", "穿击枪-26型", "纹秋", "翼锋", "脉冲协臂", "苍鳞千嶂", "虚饰的华尔兹", "蜃影", "血誓盟约", "行进序曲", "袍泽之固", "裁春", "裁竹", "西升", "诸方玄枢", "赝作的矮星", "赫奕流明", "酩酊的英雄志", "重破刃-41型", "金掌", "金穹", "钢影拳-21丁型", "镭射切变", "阳焰", "风流的寓言诗", "飞景", "飞逝", "驭冕铸雷之权", "骇行", "鸣动仪-25型"]);

/* 终焉矩阵本期规则（每期都会换，换期后改这里）。数字整理自游戏公告和攻略站，只用数字和事实 */
const MATRIX = {
  name: '心明魇灭', ver: '4.0', end: '4.4 版本结束', phase: '第一阶段',
  /* 四种增幅回路，每队选一种，次数不限（S3 第一阶段，玩家截图） */
  buffs: {
    gen: { n: '通用强化', d: '敌人受到最终伤害 +20%，受到共鸣技能最终伤害再 +20%' },
    neg: { n: '异常效应强化', d: '角色附加异常效应时，目标受到最终伤害 +25%（30 秒）；敌人受到的聚爆效应伤害最终 +80%' },
    base: { n: '基础伤害强化', d: '获得护盾时最终伤害 +25%（2 秒）；声骸技能最终伤害 +65%；响应同奏时最终伤害 +25%（30 秒）' },
    sp: { n: '特殊回路·算力支援', d: '敌人受到伤害最终 +45%；要额外选 3 名共鸣者提供支援，他们的疲劳值全部清空' },
    tune: { n: '谐度破坏强化', d: '附加谐度·偏移时全队最终伤害 +25%（30 秒）；附加恒谐·偏移时全队 +20%、自身再 +30%（30 秒）；附加震谐·偏移时自身最终伤害 +30%（30 秒）' },
  },
  /* 特殊回路：算力支援，代替通常回路；每次要牺牲 3 名共鸣者（疲劳值清空），本期共 2 次 */
  special: { v: .45, cost: 3, uses: 2 },
  /* 本期强化共鸣者（折枝、菲比、洛可可已按游戏内截图核对，其余数值暂沿用上一期）：fin 是自身最终伤害；team 是放共鸣解放后给全队的加成（按常驻算） */
  boost: {
    jinhsi: { fin: .25 }, changli: { fin: .25 }, jiyan: { fin: .25 }, xiangli: { fin: .25 }, camellya: { fin: .25 }, carlotta: { fin: .25 }, brant: { fin: .25 }, cantarella: { fin: .25 },
    zhezhi: { fin: .2, team: { 'ty:skill': .3 }, t: '全队共鸣技能伤害 +30%' }, yinlin: { fin: .2, team: { 'ty:lib': .3 }, t: '全队共鸣解放伤害 +30%' },
    roccia: { fin: .2, team: { 'el:湮灭': .2 }, t: '全队湮灭伤害 +20%' }, phoebe: { fin: .2, team: { 'el:衍射': .2 }, t: '全队衍射伤害 +20%' },
  },
  /* 可以上场 2 次的角色（其他角色 1 次）；武器不能在两队之间共用
     危机特勤：每个阶段系统指定 1 名角色额外 +1 点疲劳值，第一阶段是丽贝卡；莉莉、穗穗、莫宁本期 2 点（玩家确认）；守岸人、维里奈、白芷为通用辅助 */
  vigor2: ['rebecca', 'lily', 'suisui', 'mornye', 'shorekeeper', 'verina', 'baizhi'],
  bosses: [
    { n: '无常凶鹭', res: '湮灭', t: '被附加恒谐·偏移时受到最终伤害 +30%（30 秒）；角色受到治疗后 5 秒内对它的最终伤害 +10%（本站按队里有奶妈就算满）', healUp: .1 },
    { n: '海维夏', res: '衍射', t: '受到震谐伤害最终 +100%；处于震谐·偏移时被谐度破坏命中，受到最终伤害 +15%（15 秒，本站按一半时间生效算）', fit: 'tune', rupUp: 1, zxTb: .075 },
    { n: '飞廉之猩', res: '气动', t: '受到伤害 -20%；每次被谐度破坏后受到伤害 +12.5%，持续到战斗结束，最多 4 层', fit: 'tune', dr: .2, tb: .25 },
    { n: '天演溯心', res: '导电', t: '附近角色响应同奏时叠【悖谬】，每层受到最终伤害 +15%，最多 2 层；2 层时全属性抗性变为 0（本站按同奏队吃满算）', fit: 'base', tzUp: .3 },
    { n: '矩阵奇藏', res: '', t: '全属性抗性相同，伤害积分 ×1.1；S3 限定：击败另加 1000 积分' },
  ],
  /* 奇点扩张血量：第 1～9 轮按玩家提供的本期血量表核对（第 1、2 轮固定；第 3 轮 5 只都是 23266827；
     第 4 轮起每只 BOSS 比上一只多基础血量的 5%，比上期高 20%）；
     第 3 轮普通 BOSS 基础血量 23266826，第 4 轮起每只 BOSS 比上一只多 5%（跨轮累加）；
     积分 = 打掉的血量 × 系数（每只 BOSS 取整），矩阵奇藏击杀另加 1000 分。轮次积分系数 ×1.00 / ×1.15 / ×1.25（游戏内说明） */
  /* BOSS 等级：第一轮 100 级，第二轮 110 级，第三轮起 120 级 */
  lv: [100, 110, 120],
  score: { hp: [[7296274, 8025902], [11449980, 15307638]], base: 23266826.4, step: .05, coef: [[.000834, .000918], [.00096, .001055], [.001043, .001147]], kill: 1000, res: 40, gap: 3, waves: [2, 3, 4, 6, 9], teams: [3, 4, 6] },
  /* 本期任务（游戏内原文）。新阶段会加挑战任务，照着往下加就行：
     waves：整场累计击败 w 波；carry：有 teams 支队伍在第 R 轮起各击败 k 波；pts：带 who 里任一角色的队伍单场拿 p 分；sum：整个周期累计 w 波 */
  data: [100, 250, 400, 600, 800], phases: 5,
  tasks: [
    { id: 'mimic', g: '循环任务', n: '在奇点扩张中，击败 1 次矩阵奇藏', pt: 60, t: 'waves', w: 5 },
    { id: 'w8', g: '循环任务', n: '在奇点扩张中，击败 8 个波次敌人', pt: 50, t: 'waves', w: 8 },
    { id: 'two', g: '循环任务', n: '在奇点扩张中，存在 2 支在轮次 2 后击败 2 个波次敌人的队伍', pt: 50, t: 'carry', teams: 2, k: 2, R: 2 },
    { id: 'four', g: '挑战任务', n: '在奇点扩张中，在轮次 2 后使用一支队伍击败 4 个波次敌人', pt: 25, t: 'carry', teams: 1, k: 4, R: 2 },
    { id: 'anna', g: '挑战任务', n: '单场战斗携带露希尔或安娜的队伍获得 18000 奇点扩张积分', pt: 25, t: 'pts', who: ['anna'], p: 18000, lack: '你还没有安娜。露希尔 4.0 下半期才开放，等拿到其中一个再做。' },
    { id: 'boost', g: '挑战任务', n: '单场战斗携带强化共鸣者的队伍获得 5000 奇点扩张积分', pt: 25, t: 'pts', who: 'boost', p: 5000, lack: '你还没有本期的强化共鸣者。' },
    { id: 'w50', g: '挑战任务', n: '本周期在奇点扩张中，累积击败 50 波次敌人', pt: 25, t: 'sum', w: 50 },
  ],
  rules: ['每队 2 分钟，按造成的伤害计分', '同一个角色只能上场 1 次（上面列出的角色 2 次），武器不能在两队之间共用', '每队开打前选 1 种增幅回路，次数不限', '奇点扩张：上场队伍不限，5 只 BOSS 打完一轮后会以更多血量再来一轮','阶段奖励看击败了几波敌人（1 只 BOSS 算 1 波）：击败 2、3、4 波，再有 3 支、4 支队伍各击败 1 波，就能领满星声；6 波、9 波和 6 支队伍各击败 1 波另给材料和称号', '每个 BOSS 抗一种属性，打它时避开对应属性的主力输出', '轮次积分系数：第 1 轮 ×1.00，第 2 轮 ×1.15，第 3 轮及以后 ×1.25', '击败 BOSS 后当前队伍全员免疫伤害且不会被打断，持续 15 秒', '危机特勤：每个阶段系统指定 1 名角色额外获得 1 点疲劳值（第一阶段：丽贝卡）', '特殊回路·算力支援：敌人受到伤害最终 +45%，代替通常回路；使用时要额外选 3 名共鸣者提供支援，他们的疲劳值全部清空；本期共可使用 2 次', '本周期第二阶段新增隧铠编队，可以选隧铠进行矩阵战斗（本站暂不计算）'],
};

/* 逆境深塔·深境区（中间的深境之塔）。每月更新一次，数据来自社区实测记录（ゲームウィズ、アラおじ），改期时照着改这里
   res：各属性抗性（%）。敌人基础抗性 20%，同属性 60%，再加上深境干扰的 ±10%
   allRes：全属性抗性再 +x，敌人身上有异常效应或谐度·偏移时解除；cd：暴击伤害 +x；fin：敌人受到最终伤害 +x
   tzEl：响应同奏的角色该属性伤害 +v（20 秒）；rup：震谐伤害最终伤害 +x；introBasic：变奏后普攻最终伤害 +x（20 秒）；hvSelf：附加虚湮效应的角色最终伤害 +x（30 秒） */
const TOWER = {
  name: '逆境深塔·深境区', ver: '3.8', end: '2027 年 1 月 4 日 03:59（服务器时间）', lv: 100,
  rules: ['深境区分左中右三座塔，各 4 层：左边残响之塔、右边回音之塔敌人 70～90 级，中间深境之塔敌人全是 100 级', '每名共鸣者在深境区共有 10 点疲劳度，三座塔共用：左右两塔第 1～4 层分别消耗 1、2、3、4 点，深境之塔每层消耗 5 点；疲劳度不会自动恢复，重置该层进度会返还', '打满三座塔一共要 40 点，一般需要 4 支队伍：一队打完左塔 4 层，一队打完右塔 4 层，另外两队各打深境之塔 2 层', '不同队伍之间武器和声骸可以共用', '星数按通关时剩余时间算：左右两塔第 1、2 层剩 90 / 150 秒以上、第 3、4 层剩 120 / 180 秒以上；深境之塔第 1、2 层剩 90 / 150 / 180 秒以上，第 3、4 层剩 60 / 120 / 150 秒以上'],
  /* 左右两塔只算第 4 层（90 级，前 3 层敌人 70～80 级，同一队打第 4 层的队伍通常可以顺手打完） */
  sides: [
    { id: 'L', n: '残响之塔（左）', foe: '聚械机偶', el: '导电', lv: 90, t: '敌人气动抗性 -10%；角色造成伤害时无视目标 25% 防御；敌人有异常效应时受到伤害加深 20%',
      res: { 衍射: 20, 热熔: 20, 导电: 60, 湮灭: 20, 冷凝: 20, 气动: 10 }, env: { mods: { ign: .25 }, negDeep: .2 } },
    { id: 'R', n: '回音之塔（右）', foe: '无常凶鹭', el: '湮灭', lv: 90, t: '敌人冷凝抗性 -10%；角色施放变奏技能时攻击 +20%（15 秒）；施放共鸣技能时共鸣解放伤害 +30%（5 秒），重复触发刷新',
      res: { 衍射: 20, 热熔: 20, 导电: 20, 湮灭: 60, 冷凝: 10, 气动: 20 }, env: { on: { intro: [{ id: 'twr1', n: '深境干扰·变奏攻击', to: 'self', d: 15, mods: { atk: .2 } }], skill: [{ id: 'twr2', n: '深境干扰·共鸣解放', to: 'self', d: 5, mods: { 'ty:lib': .3 } }] } } },
  ],
  floors: [
    { n: '第 1 层', foe: '芙露德莉斯', el: '气动', t: '敌人导电、湮灭抗性 -10%，冷凝、气动抗性 +10%；暴击伤害 +25%；响应同奏的角色导电伤害 +30%（20 秒）',
      res: { 衍射: 20, 热熔: 20, 导电: 10, 湮灭: 10, 冷凝: 30, 气动: 70 }, cd: .25, tzEl: { el: '导电', v: .3 } },
    { n: '第 2 层', foe: '异构武装等，全部是冷凝属性', el: '冷凝', t: '同第 1 层',
      res: { 衍射: 20, 热熔: 20, 导电: 10, 湮灭: 10, 冷凝: 70, 气动: 30 }, cd: .25, tzEl: { el: '导电', v: .3 } },
    { n: '第 3 层', foe: '辉萤军势等，全部是冷凝属性', el: '冷凝', t: '开战 60 秒后敌人受到的最终伤害逐渐提升（每 5 秒 +5%，最多 60%）；敌人全属性抗性 +15%，敌人有异常效应或处于谐度·偏移时解除；敌人受到最终伤害 +20%，震谐伤害最终伤害 +100%，变奏后普攻最终伤害 +50%（20 秒），附加虚湮效应的角色最终伤害 +45%（30 秒）',
      res: { 衍射: 20, 热熔: 20, 导电: 20, 湮灭: 20, 冷凝: 60, 气动: 20 }, allRes: .15, fin: .2, rup: 1, introBasic: .5, hvSelf: .45 },
    { n: '第 4 层', foe: '无归的谬误、辛吉勒姆（衍射属性）', el: '衍射', t: '同第 3 层',
      res: { 衍射: 60, 热熔: 20, 导电: 20, 湮灭: 20, 冷凝: 20, 气动: 20 }, allRes: .15, fin: .2, rup: 1, introBasic: .5, hvSelf: .45 },
  ],
};

/* 主流配队：社区攻略和强度榜里公认的标准阵容（3.8，2026-12 整理），和计算器算出的 DPS 最高队伍不一定一样。
   来源：WuWa Wiki 队伍强度榜、Game8、Prydwen、TapTap 一图流等。第一位是主C */
const META = [
  ['hsin', 'suoming', 'lily'], ['hsin', 'suoming', 'shorekeeper'], ['hsin', 'roverE', 'suisui'],
  ['qingxiao', 'denia', 'mornye'], ['jingran', 'iuno', 'shorekeeper'], ['hiyuki', 'lucilla', 'chisa'], ['xuanling', 'chisa', 'suisui'],
  ['aemeath', 'lynae', 'mornye'], ['aemeath', 'anna', 'mornye'], ['sigrika', 'qiuyuan', 'shorekeeper'], ['luuk', 'denia', 'mornye'], ['lucy', 'rebecca', 'mornye'],
  ['cartethyia', 'ciaccona', 'chisa'], ['augusta', 'iuno', 'shorekeeper'], ['galbrena', 'lupa', 'mornye'], ['phrolova', 'cantarella', 'shorekeeper'],
  ['zani', 'phoebe', 'shorekeeper'], ['carlotta', 'zhezhi', 'shorekeeper'], ['jinhsi', 'zhezhi', 'shorekeeper'], ['brant', 'lupa', 'changli'],
  ['changli', 'brant', 'lupa'], ['camellya', 'sanhua', 'shorekeeper'], ['jiyan', 'mortefi', 'verina'], ['xiangli', 'yinlin', 'verina'],
  ['encore', 'sanhua', 'verina'], ['calcharo', 'yinlin', 'verina'],
];
/* 2.0 版本以前实装的共鸣者（1.0～1.4）：深塔左右两塔前三层推荐优先用他们单人打 */
const PRE2 = ['jiyan', 'calcharo', 'encore', 'lingyang', 'yinlin', 'verina', 'jianxin', 'roverS', 'roverH', 'chixia', 'sanhua', 'baizhi', 'yangyang', 'aalto', 'danjin', 'mortefi', 'taoqi', 'yuanwu', 'jinhsi', 'changli', 'zhezhi', 'xiangli', 'shorekeeper', 'youhu', 'camellya', 'lumi'];
/* 3 号位候选：主力输出自己能回血（如布兰特）时，3 号位不必再放奶妈 */
/* 主C判定：1 号位伤害最高；或者 1 号位和伤害最高的人都是主C／副C两用角色（如布兰特和长离），且 1 号位伤害不低于最高者的 75% */
const FLEX = ROLES.main.filter(k => ROLES.sub.includes(k));
const LEAD = (ids, by) => { const mx = Math.max(...by), i = by.indexOf(mx); return i === 0 || FLEX.includes(ids[0]) && FLEX.includes(ids[i]) && by[0] >= mx * .75; };
const Y3 = m => ROLES.heal.includes(m) ? [...new Set(ROLES.heal.concat(ROLES.sub))] : ROLES.heal;
/* 招式的按键类型和是否属于共鸣回路（从各角色官方技能说明提取：共鸣技能、共鸣解放的技能名，以及共鸣回路一节写到的招式）。[按键, 回路 1/0]，按键为空表示说明里没写 */
const SKN = {"jinhsi":{"流光夕影":["共鸣技能",0],"神霓飞芒":["共鸣技能",0],"移岁诛邪":["共鸣解放",0],"万物一心":["",1],"乘岁凌霄":["",1],"惊龙破空":["共鸣技能",1],"同奏":["",1]},"zhezhi":{"以形写神":["共鸣技能",0],"虚实境趣":["共鸣解放",0],"墨鹤":["共鸣解放",0],"妙笔丹青":["",1],"鹤影":["",1],"构形":["重击",1],"神来之笔":["共鸣技能",1],"极意·神来之笔":["共鸣技能",1]},"changli":{"赫羽三相":["共鸣技能",0],"心眼·劫":["共鸣技能",0],"心眼·征":["普攻",0],"心眼·冲":["普攻",0],"离火照丹心":["共鸣解放",0],"焰羽":["共鸣解放",0],"焚身以火":["重击",1]},"verina":{"扩繁试验":["共鸣技能",0],"草木生长":["共鸣解放",0],"光合标记":["共鸣解放",0],"星星花绽放":["空中攻击",1]},"shorekeeper":{"混沌理论":["共鸣技能",0],"终末回环":["共鸣解放",0],"浅析星域":["共鸣解放",0],"深潜星域":["共鸣解放",0],"解限星域":["共鸣解放",0],"群星漫响":["",1],"耀星·蝶":["",1],"演绎":["",1],"衍变":["",1]},"jiyan":{"枪扫风定":["共鸣技能",0],"苍躣八荒·谋定":["共鸣解放",0],"破阵状态":["共鸣解放",0],"破阵之枪":["重击",0],"苍龙破阵":["",1],"苍躣八荒·后动":["共鸣解放",1]},"mortefi":{"激昂变奏":["共鸣技能",0],"暴烈终曲":["共鸣解放",0],"浮翼狂想":["共鸣解放",0],"加强音":["共鸣解放",0],"怒火赋格":["共鸣技能",1]},"xiangli":{"基本推衍":["共鸣技能",0],"思维矩阵":["共鸣解放",0],"察类明故":["",1],"应刃":["共鸣技能",1],"万方法则":["共鸣技能",1],"解裂重构":["空中攻击",1]},"yinlin":{"磁殛咆哮":["共鸣技能",0],"磁殛状态":["共鸣技能",0],"磁殛爆发":["共鸣技能",0],"召雷磁爆":["共鸣技能",0],"破天雷灭击":["共鸣解放",0],"千面魅影":["",1],"缚罪标记":["",1],"惩罚印记":["",1],"审判值":["",1]},"camellya":{"盛放与凋零的轮舞":["共鸣技能",0],"红椿盛绽":["共鸣技能",0],"盛绽状态":["共鸣技能",0],"芳华绽烬":["共鸣解放",0],"植物性宇宙":["",1],"一日花":["",1]},"sanhua":{"朔雪永冻":["共鸣技能",0],"焦瞑冻土":["共鸣解放",0],"无明心音":["",1],"爆裂":["重击",1],"冰绽":["",1],"冰痕区域扩大规则":["",1]},"roccia":{"高难度设计":["共鸣技能",0],"即兴喜剧，开场":["共鸣解放",0],"道具师的自我修养":["",1],"飞跃幻想":["",1],"幻想照进现实":["普攻",1]},"carlotta":{"暴力美学":["共鸣技能",0],"变彩":["共鸣技能",0],"示我璀璨":["共鸣技能",0],"新浪潮时代":["共鸣解放",0],"解离":["共鸣解放",0],"枪花轮舞":["共鸣解放",0],"死兆":["共鸣解放",0],"致死以终":["共鸣解放",0],"艺间巡礼":["",1],"揭幕者":["",1]},"phoebe":{"追寻光芒之所":["共鸣技能",0],"启明之誓愿":["共鸣解放",0],"交错星辉的祝祷":["",1]},"zani":{"无眠守望":["共鸣技能",0],"晨昏交替之时":["共鸣解放",0],"黯夜将明":["",1]},"cantarella":{"幽影共舞":["共鸣技能",0],"翩跹":["共鸣技能",0],"斑驳幻梦":["共鸣技能",0],"迷梦":["共鸣技能",0],"海面之下":["共鸣解放",0],"陷溺":["共鸣解放",0],"弥漫":["共鸣解放",0],"溟海苏生":["",1],"迷离获取途径":["",1],"颤栗获取途径":["",1],"感知汲取":["",1]},"brant":{"起锚！":["共鸣技能",0],"直到世界尽头":["共鸣解放",0],"海中戏剧":["",1]},"lupa":{"围猎":["共鸣技能",0],"凶噬":["共鸣技能",0],"荣光欢酣于火":["共鸣解放",0],"追猎":["共鸣解放",0],"破敌":["共鸣技能",0],"赛点沸腾":["共鸣解放",0],"焰狼宣告":["",1],"燃旗":["",1],"狼舞的决意":["共鸣技能",1],"狼舞的决意·极":["共鸣技能",1]},"cartethyia":{"此剑以人之名":["共鸣技能",0],"听骑士从心祈愿":["共鸣解放",0],"化身·卡提希娅":["共鸣解放",0],"化身·芙露德莉斯":["共鸣解放",0],"看潮怒风哮之刃":["共鸣解放",0],"暴风雨":["",1],"芙露德莉斯":["闪避反击",1],"上挑攻击·芙露德莉斯":["",1],"此剑为潮浪之意":["共鸣技能",1],"凭风斩浪破敌":["共鸣技能",1]},"ciaccona":{"谐律速奏":["共鸣技能",0],"歌者的三重华彩":["共鸣解放",0],"演绎状态":["共鸣解放",0],"交响诗·主音":["共鸣解放",0],"风与诗乐的交响":["",1],"四拍重奏":["重击",1]},"phrolova":{"稍纵即逝的梦呓":["共鸣技能",0],"往日深渊的圆舞曲":["共鸣解放",0],"指挥状态":["共鸣解放",0],"赫卡忒":["普攻",0],"强化攻击·弦乐·赫卡忒":["共鸣解放",0],"强化攻击·管乐·赫卡忒":["共鸣解放",0],"强化攻击·彩乐·赫卡忒":["共鸣解放",0],"谢幕":["共鸣解放",0],"新世界狂想曲":["",1],"亡与死的乐章":["普攻",1],"永不消逝的梦呓":["共鸣技能",1]},"augusta":{"斩锋":["共鸣技能",0],"至日的征伐":["共鸣解放",0],"誓锋不殒":["共鸣解放",0],"赫日威临":["共鸣解放",0],"赫日威临·烈阳":["共鸣解放",0],"赫日威临·不朽者之肃":["共鸣解放",0],"王之界域":["共鸣解放",0],"曜阳如我":["",1],"不败恒阳·迅击":["闪避反击",1],"不败恒阳·跃空":["共鸣技能",1],"不败恒阳·落袭":["共鸣技能",1]},"iuno":{"先觉赋格":["共鸣技能",0],"原初的律动":["共鸣技能",0],"告终的喧响":["共鸣技能",0],"未终的喧响":["共鸣技能",0],"越限的弦引":["共鸣技能",0],"溺失月海":["共鸣解放",0],"于盈亏间涨落":["",1],"月相流转":["",1],"月相流转·弦月":["",1],"月相流转·新月":["",1],"至臻的完满":["重击",1],"满月领域":["",1],"苍白死光的祝颂":["",1],"灵性":["",1]},"galbrena":{"边缘翼动":["共鸣技能",0],"迫近":["共鸣技能",0],"恶翼扬升":["共鸣技能",0],"炼净":["共鸣解放",0],"超阈限":["",1],"恶魔位格":["",1],"炽天猎杀":["普攻",1],"炼羽裁决":["重击",1],"火狱暴雨":["空中攻击",1],"罪业当涤":["闪避反击",1],"掠袭":["共鸣技能",1],"地狱穿行":["",1],"内燃烧":["",1]},"qiuyuan":{"穿林打叶":["共鸣技能",0],"不辞远":["共鸣技能",0],"万钧一断":["共鸣解放",0],"裁竹为锋":["",1],"答剑·质黑相青":["普攻",1],"竹照":["",1],"淋漓醉墨":["",1]},"chisa":{"碎面构图":["共鸣技能",0],"解弦之眼":["共鸣技能",0],"齿轨轮回":["共鸣技能",0],"即刻·归无":["共鸣解放",0],"万缕·汇终":["共鸣解放",0],"解弦视界·万理归尘":["",1],"虚湮之线":["",1],"电锯模式":["",1],"锯环·疾攻":["",1],"电锯模式·闪避反击":["",1],"锯环·终结":["",1],"命弦·掠行":["",1]},"lynae":{"琳奈式创想":["共鸣技能",0],"爆炸喷涂":["共鸣解放",0],"向着多彩的明天！":["普攻",0],"色光混合律":["",1],"「光学取样」阶段":["",1],"绮彩巡游":["",1],"幻光折跃":["普攻",1],"虹彩飞溅":["普攻",1],"视觉冲击":["普攻",1],"共鸣模态":["",1]},"mornye":{"解算":["共鸣技能",0],"期望误差":["共鸣技能",0],"最优求解":["共鸣技能",0],"分布式阵列":["共鸣技能",0],"临界协议":["共鸣解放",0],"强谐振场":["共鸣解放",0],"质能等价":["",1],"基准模式":["",1],"位势转换":["重击",1],"谐振场":["",1],"反演":["重击",1],"观测标记":["",1],"干涉标记":["",1],"视域":["",1],"震谐响应·粒子射流":["",1]},"aemeath":{"共赴长航":["共鸣技能",0],"构型切换":["共鸣技能",0],"合击·突刺·兵装融合":["共鸣技能",0],"合击·突刺·启明之音":["共鸣技能",0],"机兵":["普攻",0],"飞至启明之时":["共鸣解放",0],"星辉破界而来·过载":["共鸣解放",0],"星屑共振":["共鸣解放",0],"星辉破界而来·于此释放":["共鸣解放",0],"星辉破界而来·终结":["共鸣解放",0],"为寂静赋形":["",1],"光翼共奏之时":["",1],"光翼共奏·降临":["共鸣技能",1],"光翼共奏·登台":["共鸣技能",1],"共鸣模态":["",1],"震谐响应·星爆":["",1],"流光突进":["",1]},"luuk":{"所有陨落在此重逢":["共鸣技能",0],"流金回潮":["共鸣技能",0],"斩杀日冕":["共鸣技能",0],"斩杀日冕·环":["共鸣技能",0],"斩杀日冕·破":["共鸣技能",0],"斩杀日冕·曜":["共鸣技能",0],"流金贯行":["普攻",0],"日髓阵列":["共鸣技能",0],"终局之释义":["共鸣技能",0],"于永冻中释义":["共鸣解放",0],"自霜中诞生的火光":["",1],"判决大地裂响":["空中攻击",1],"黄金的裁量":["",1],"黄金诊律":["",1],"日辉庇覆":["",1],"光雨裁下":["",1],"日髓碎刃":["",1]},"sigrika":{"罗伊近身格斗技":["共鸣技能",0],"嘭嘭！":["共鸣技能",0],"大嘭嘭！":["共鸣技能",0],"日灵帮帮忙":["共鸣技能",0],"如那期望般！":["共鸣解放",0],"专注":["共鸣解放",0],"在那浩瀚中":["",1],"符语本源":["重击",1],"符语爆破":["",1],"符语链刃":["",1],"符语日灵":["",1],"「天赋？」":["",1],"我即语义":["",1]},"lucilla":{"幻象定帧":["共鸣技能",0],"补光":["共鸣技能",0],"追光":["共鸣技能",0],"历历在目":["共鸣解放",0],"溯念留形":["普攻",0],"断舍离":["共鸣解放",0],"追忆":["空中攻击",0],"记忆宫殿":["",1],"既视感":["",1],"胶卷":["",1],"变焦":["",1],"遗忘":["",1],"走马观花":["",1]},"hiyuki":{"霜罚":["共鸣技能",0],"常世身":["共鸣技能",0],"霜罚·白玉切":["共鸣技能",0],"霜罚·落华":["共鸣技能",0],"预求我身":["共鸣解放",0],"预求我身·见心":["共鸣解放",0],"预求我身·归刃":["共鸣解放",0],"万世霜天":["",1],"霜冻效应":["",1],"居合架势":["",1],"居合":["普攻",1],"心念":["",1],"寒意":["",1],"武霜·居合":["",1],"淬寒·枯霜":["",1],"锻雪·归刃":["",1]},"denia":{"泡沫蜜饵":["共鸣技能",0],"拟态泡泡·布景之形":["共鸣技能",0],"轻唤·幻灭之形":["共鸣技能",0],"放逐·幻灭之形":["共鸣技能",0],"帷幕终景":["共鸣解放",0],"帷幕终景·布景之形":["共鸣解放",0],"帷幕终景·幻灭之形":["共鸣解放",0],"熵变强化·幻灭之形":["共鸣解放",0],"熵变强化·布景之形":["共鸣解放",0],"“天衣无缝”":["",1],"蚀域":["",1],"共鸣模态·聚爆":["",1],"共鸣模态·集谐":["",1]},"qingxiao":{"浮声一刹":["共鸣技能",0],"浮声一刹·行罚":["共鸣技能",0],"浮声一刹·凌霄":["共鸣技能",0],"天光云影沧澜兴":["共鸣解放",0],"无相心剑":["",1],"昙体仙身":["闪避反击",1],"天钧荡煞·昙体仙身":["重击",1],"心识锁定":["",1],"天心空明":["",1],"护体剑光":["",1],"御剑飞行":["",1],"清绝剑遁":["",1]},"jingran":{"撞煞":["共鸣技能",0],"阴蚀骨":["共鸣技能",0],"阳焚身":["共鸣技能",0],"破秽":["共鸣技能",0],"黄泉渡":["共鸣技能",0],"往生送":["共鸣技能",0],"万鬼同葬":["共鸣解放",0],"行途":["共鸣解放",0],"荧惑":["共鸣解放",0],"逆渡三途":["",1],"炁机斡旋":["",1],"劫魄":["重击",1],"踏罡":["重击",1],"幽而复明":["",1],"阳变阴合":["",1]},"xuanling":{"羽拭苍锋":["共鸣技能",0],"剑式切换":["共鸣技能",0],"剑式切换·苍":["共鸣技能",0],"剑式切换·羽":["共鸣技能",0],"裁羽寂万音":["共鸣解放",0],"万声浮道":["",1],"剑式流转·苍":["共鸣技能",1],"剑式流转·羽":["共鸣技能",1],"苍剑式":["重击",1],"羽剑式":["重击",1],"释羽风落":["空中攻击",1],"聆风祀声":["",1],"羽誓":["",1],"迭音":["",1]},"suisui":{"翠落画屏":["共鸣技能",0],"浣尘时":["共鸣技能",0],"醒春潮":["共鸣技能",0],"润物":["共鸣技能",0],"濯雨时":["重击",1],"康衢之谣":["共鸣解放",0],"穗摇金":["",1],"闪避·拨云雾见":["",1],"重明枕露":["",1],"飞燕裁风":["",1]},"suoming":{"拢伞形·破隙":["共鸣技能",0],"解伞形·赤芒瞬闪":["共鸣技能",0],"暝伞形·重锁狱瘴":["共鸣解放",0],"凄雨瘴雷":["共鸣解放",0],"囚执化念":["",1],"拢伞形·锁妄念":["共鸣技能",1],"解伞形·无舍念":["共鸣技能",1],"暝伞形·刻心念":["普攻",1],"同奏":["",1],"响应同奏":["",1],"同奏增益":["",1]},"hsin":{"踏月归心":["共鸣技能",0],"应世相":["共鸣技能",0],"照世相":["共鸣技能",0],"引枢作清辉":["共鸣解放",0],"转相":["共鸣解放",0],"万阙垂天":["共鸣解放",0],"敕令":["共鸣解放",0],"心相心生":["共鸣解放",0],"借相·应世":["共鸣解放",0],"借相·照世":["共鸣解放",0],"诸相心生":["",1],"应世相·步红尘":["重击",1],"照世相·临寰宇":["重击",1],"照世相·万阙连衡":["共鸣技能",1],"统御众机":["",1],"共鸣模态·同奏":["",1],"共鸣模态·电磁":["",1],"同奏":["",1],"响应同奏":["",1],"同奏增益":["",1]},"lucy":{"协议突破":["共鸣技能",0],"有效载荷":["共鸣技能",0],"脉冲干扰":["共鸣技能",0],"死锁":["共鸣技能",0],"网络行者":["共鸣解放",0],"欺骗程式·集群入侵":["共鸣解放",0],"欺骗程式·义体故障":["共鸣解放",0],"欺骗程式·突破协议":["共鸣解放",0],"欺骗程式·突触熔融":["共鸣解放",0],"欺骗程式·运动失能":["共鸣解放",0],"欺骗程式·武装故障":["共鸣解放",0],"欺骗程式·赛博精神病":["共鸣解放",0],"暗网深潜":["共鸣解放",0],"黑墙深度":["",1],"云端接口":["",1],"骇破响应·数据崩解":["",1]},"rebecca":{"战术性调整":["共鸣技能",0],"来发大的！":["共鸣技能",0],"有本事来抓我！":["共鸣技能",0],"狂欢时间！":["共鸣解放",0],"大烟花！":["共鸣解放",0],"我要认真了！":["",1],"该用这个了！":["",1],"骇破·偏移":["",1],"骇破响应·熔触":["",1],"哒哒哒！·猎手":["重击",1],"砰砰砰！·铁胆":["重击",1],"小孩子才做选择！":["",1]},"lily":{"幻梦调和":["共鸣技能",0],"梦魇调和":["共鸣技能",0],"美梦调和":["共鸣技能",0],"坠于幻梦摇篮":["共鸣解放",0],"梦乡":["共鸣解放",0],"摇篮的安魂语":["共鸣解放",0],"梦芳":["共鸣解放",0],"花满梦土":["",1],"绮梦香息":["",1],"梦铃的祷声":["",1],"编织的梦之童话":["重击",1],"梦之童话的落幕":["重击",1],"编织的梦之魇影":["重击",1],"梦之魇影的终结":["重击",1],"斑白眠梦":["",1],"梦之庇佑":["",1],"祈梦之愿":["",1]},"anna":{"妄欲如玫":["共鸣技能",0],"吻以月色":["共鸣解放",0],"血月哀歌":["",1]},"roverE":{"雷引":["共鸣技能",0],"最终战略":["共鸣解放",0],"天机万象":["",1],"超负荷":["",1],"临界共鸣":["",1]},"roverS":{"浮声千斩":["共鸣技能",0],"回响奏鸣":["共鸣解放",0],"回响奏鸣（强化）":["共鸣解放",0],"万物微尘":["",1],"浮声千斩·旋音":["共鸣技能",1],"浮声千斩·回声":["普攻",1],"浮声千斩·回声（强化）":["共鸣技能",1]},"roverH":{"行刃":["共鸣技能",0],"临渊死寂":["共鸣解放",0],"永夜开明":["",1],"灭音":["",1]},"roverA":{"裂象":["共鸣技能",0],"苍息破象":["共鸣技能",0],"碧霄断行":["共鸣技能",0],"抃风儛润":["空中攻击",1],"缥缈无相":["共鸣技能",1]},"encore":{"热力羊咩":["共鸣技能",0],"热情欢迎式":["共鸣技能",0],"黑咩大暴走":["共鸣解放",0],"黑咩·胡闹":["普攻",0],"黑咩·重击":["共鸣解放",0],"黑咩·狂热":["共鸣技能",0],"黑咩·闪避反击":["共鸣解放",0],"黑白羊咩":["",1],"白咩·失控之炎":["共鸣解放",1],"黑咩·暴走之炎":["共鸣解放",1]},"danjin":{"朱华残章":["共鸣技能",0],"赤华":["共鸣技能",0],"朱蚀":["共鸣技能",0],"朱蚀之刻":["共鸣技能",0],"烬灭":["共鸣技能",0],"绯红绽放":["共鸣解放",0],"丹心昭瑾":["",1],"缭乱":["重击",1],"纷落":["重击",1]},"buling":{"遁影牵雷":["共鸣技能",0],"飞雷诀":["共鸣解放",0],"雷炁化生":["",1],"飞雷诀·归一":["",1]},"baizhi":{"应急预案":["共鸣技能",0],"刹那合弥":["共鸣解放",0],"频隙回响":["共鸣解放",0],"溯生环复":["",1],"忧昙":["",1],"念意":["",1]},"yangyang":{"流风载域":["共鸣技能",0],"朔风旋涌":["共鸣解放",0],"覆声裁羽":["",1],"风袭":["重击",1],"释羽":["空中攻击",1]},"aalto":{"移位戏法":["共鸣技能",0],"雾化幻影":["共鸣技能",0],"雾化子弹":["共鸣技能",0],"雾里观花":["共鸣解放",0],"雾色掩护":["",1],"迷雾潜行":["",1]},"calcharo":{"灭杀指令":["共鸣技能",0],"幻影蚀刻":["共鸣解放",0],"杀戮武装":["共鸣解放",0],"猎犬剑技·狂噬影狱":["普攻",0],"猎杀使命":["",1],"「仁慈」":["重击",1],"「死告」":["重击",1]},"chixia":{"咻咻斗意":["共鸣技能",0],"炽烈焰火":["共鸣解放",0],"英魂炽火流":["",1],"咔咔压制":["共鸣技能",1],"轰轰":["共鸣技能",1]},"jianxin":{"静气循行":["共鸣技能",0],"行气反击":["共鸣技能",0],"降气反击":["共鸣技能",0],"涤净力场":["共鸣解放",0],"混元气旋":["重击",1]},"lingyang":{"冲掌·势式相承":["共鸣技能",0],"惊跃·郁怒追逃":["共鸣技能",0],"奋进·狮子奋迅，俱足万行":["共鸣解放",0],"狮子奋迅":["共鸣解放",0],"形神合一":["",1],"起势·纵地金光":["重击",1],"登楼·尾坠千斤":["空中攻击",1],"行狮":["",1]},"lumi":{"灯光探照":["共鸣技能",0],"啾啾专送":["共鸣解放",0],"信号闪耀":["",1]},"taoqi":{"固若金汤":["共鸣技能",0],"磐岩护壁":["共鸣技能",0],"不动如山":["共鸣解放",0],"攻防转换":["",1],"御反之隙":["",1]},"youhu":{"匣中问祯":["共鸣技能",0],"如意卜":["共鸣解放",0],"诗中物":["",1]},"yuanwu":{"拳震凌武":["共鸣技能",0],"雷之楔":["共鸣技能",0],"雷池":["共鸣技能",0],"寂土重明":["共鸣解放",0],"沉雷藏锋":["",1],"万壑雷":["",1],"掀雷":["",1],"雷厉风行":["",1]}};
/* 四星共鸣者（其余都是五星）；矩阵配队底部列出没上场的五星角色时用 */
/* 共鸣解放放完后多少都有硬直（0.6～1 秒），时停类大招也一样：不足 0.8 秒的按 0.8 秒算。重击·枯霜等收尾大招同理 */
for (const c of Object.values(CHARS)) for (const [k, a] of Object.entries(c.acts)) if (((a.tag || []).includes('lib') || /^共鸣解放/.test(a.n || '') || ['重击·枯霜', '重击·天钧荡煞', '重击·镇寰宇'].includes(a.n)) && !(a.t >= .8)) a.t = .8;
const FOUR = ['mortefi', 'sanhua', 'danjin', 'buling', 'baizhi', 'yangyang', 'aalto', 'chixia', 'lumi', 'taoqi', 'youhu', 'yuanwu'];
/* 实测站场时间（秒，熟练后的循环）：按 arabwuwa.com 公开的逐队伍实测轴长校准，默认轴按这个时间等比缩放每个动作。没有实测的角色不写，用动作时间直接相加 */
const FIELD = { lynae: 7.3, chisa: 7.07, shorekeeper: 5.5, sanhua: 5.53, buling: 6.21, roverS: 4.66, yinlin: 5, phoebe: 8.24, lucilla: 7.4, hiyuki: 11.67, luuk: 12.3, lucy: 11.37, iuno: 8.21, carlotta: 12.27, roccia: 6.67, xiangli: 13.1, jianxin: 10.96, brant: 7.87, zani: 12.7, denia: 6.35, rebecca: 7.87, qiuyuan: 6.96, mortefi: 6.06, zhezhi: 6.8, roverA: 6.3, verina: 4.5, suisui: 6.26, cantarella: 7.98, lupa: 8.03, galbrena: 13.04, sigrika: 12.75, augusta: 11.58, camellya: 16.96, changli: 11.98, ciaccona: 6.86, jinhsi: 12.04, mornye: 5.86, xuanling: 11.33, aemeath: 12.33, qingxiao: 12.7, jingran: 13.3, jiyan: 12.31, cartethyia: 13.99, phrolova: 11.24 };
/* 谐度破坏放在主C 的哪个动作后面（默认是共鸣解放后）：偏谐值上一轮就攒满了，什么时候打由玩家决定，这里写的是比默认位置更好的 */
const TBAT = { xuanling: 'flow1', hiyuki: 'b15', galbrena: 'b23', sigrika: 'eluc', xiangli: 'e', changli: 'jie', jinhsi: 'intro' };
if (typeof module !== 'undefined') module.exports = { FIELD, TBAT, SKN, FOUR, META, PRE2, TOWER, Y3, LEAD, FLEX, CHARS, WEAPONS, SETS, ECHOES, MAIN, DEFAULT_TEAM, ROLES, MAIN_AT, ART, VERSION, SIG, MATRIX, WIMG };
