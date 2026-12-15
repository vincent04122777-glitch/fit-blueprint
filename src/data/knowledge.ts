import { UserProfile, WeightLog } from '../engine/types';

export interface PresetProfileItem {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  highlightNote: string;
  profile: UserProfile;
  sampleLogs: WeightLog[];
}

function daysAgoStr(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export const PRESET_PROFILES: PresetProfileItem[] = [
  {
    id: 'office_male_cut',
    badge: '默认示例 · 上班族',
    title: '74kg 久坐上班族减脂',
    subtitle: '28岁男 · 175cm · 74kg · 晚饭后健身房3练',
    highlightNote: '展示标准科学减脂、全身3练高频分化与免称油实用模式',
    profile: {
      name: '小李（久坐上班族）',
      sex: 'male',
      age: 28,
      heightCm: 175,
      weightKg: 74,
      waistCm: 86,
      goal: 'cut',
      activityLevel: 'sedentary',
      trainingPlace: 'gym',
      experience: 'novice',
      daysPerWeek: 3,
      trainingTime: 'post_dinner',
      mealPattern: '4meals',
      focus: 'balanced',
      healthTag: 'normal',
      simpleEstimateMode: false,
      cardioActivityId: 'walk_brisk',
      cardioMinutesPerWeek: 90,
      calorieAdjustmentKcal: 0,
      threeDaySplitPreference: 'full_body',
    },
    sampleLogs: [
      { id: 's1', date: daysAgoStr(20), weightKg: 75.4, waistCm: 87.5 },
      { id: 's2', date: daysAgoStr(17), weightKg: 75.0 },
      { id: 's3', date: daysAgoStr(14), weightKg: 75.2 },
      { id: 's4', date: daysAgoStr(11), weightKg: 74.6, waistCm: 86.8 },
      { id: 's5', date: daysAgoStr(8), weightKg: 74.9 },
      { id: 's6', date: daysAgoStr(5), weightKg: 74.2 },
      { id: 's7', date: daysAgoStr(2), weightKg: 74.3 },
      { id: 's8', date: daysAgoStr(0), weightKg: 74.0, waistCm: 86.0 },
    ],
  },
  {
    id: 'female_skinnyfat_recomp',
    badge: '女性塑形 · 防REDs',
    title: '52kg 女性泡芙人塑形/身体重组',
    subtitle: '26岁女 · 162cm · 52kg · 腰围79cm · 上下肢4练',
    highlightNote: '展示 BMI 正常但腰高比偏高时的“身体重组”与 REDs 安全护栏',
    profile: {
      name: '小陈（泡芙人塑形）',
      sex: 'female',
      age: 26,
      heightCm: 162,
      weightKg: 52,
      waistCm: 79,
      goal: 'recomp',
      activityLevel: 'light',
      trainingPlace: 'gym',
      experience: 'novice',
      daysPerWeek: 4,
      trainingTime: 'pre_dinner',
      mealPattern: '4meals',
      focus: 'glutes_legs',
      healthTag: 'normal',
      simpleEstimateMode: false,
      cardioActivityId: 'walk_incline_5',
      cardioMinutesPerWeek: 90,
      calorieAdjustmentKcal: 0,
      threeDaySplitPreference: 'full_body',
    },
    sampleLogs: [
      { id: 'f1', date: daysAgoStr(18), weightKg: 52.3, waistCm: 80.2 },
      { id: 'f2', date: daysAgoStr(14), weightKg: 52.0 },
      { id: 'f3', date: daysAgoStr(10), weightKg: 52.4 },
      { id: 'f4', date: daysAgoStr(6), weightKg: 51.9, waistCm: 79.4 },
      { id: 'f5', date: daysAgoStr(3), weightKg: 52.2 },
      { id: 'f6', date: daysAgoStr(0), weightKg: 52.0, waistCm: 79.0 },
    ],
  },
  {
    id: 'obese_gout_nolift',
    badge: '大体重 · 高尿酸护膝',
    title: '98kg 大体重高尿酸无力训减脂',
    subtitle: '34岁男 · 176cm · 98kg · 痛风史 · 快走+单车',
    highlightNote: '展示去脂锚定蛋白（不虚高）、低嘌呤蛋白优选与大体重亚线性有氧',
    profile: {
      name: '大张（大体重减脂）',
      sex: 'male',
      age: 34,
      heightCm: 176,
      weightKg: 98,
      waistCm: 103,
      goal: 'cut',
      activityLevel: 'sedentary',
      trainingPlace: 'none',
      experience: 'novice',
      daysPerWeek: 0,
      trainingTime: 'none',
      mealPattern: '3meals',
      focus: 'minimal_preserve',
      healthTag: 'hyperuricemia',
      simpleEstimateMode: false,
      cardioActivityId: 'spin_mod',
      cardioMinutesPerWeek: 150,
      calorieAdjustmentKcal: 0,
      threeDaySplitPreference: 'full_body',
    },
    sampleLogs: [
      { id: 'o1', date: daysAgoStr(21), weightKg: 100.2, waistCm: 105.0 },
      { id: 'o2', date: daysAgoStr(17), weightKg: 99.6 },
      { id: 'o3', date: daysAgoStr(14), weightKg: 99.3 },
      { id: 'o4', date: daysAgoStr(10), weightKg: 98.9, waistCm: 104.0 },
      { id: 'o5', date: daysAgoStr(6), weightKg: 98.4 },
      { id: 'o6', date: daysAgoStr(3), weightKg: 98.2 },
      { id: 'o7', date: daysAgoStr(0), weightKg: 98.0, waistCm: 103.0 },
    ],
  },
];

export interface TheoryUpdateItem {
  id: number;
  category: '能量代谢' | '营养餐次' | '训练解剖';
  title: string;
  commonMyth: string;
  issueReason: string;
  newEvidence: string;
  appImplementation: string;
}

export const THEORY_UPDATES: TheoryUpdateItem[] = [
  {
    id: 1,
    category: '能量代谢',
    title: '固定 “无运动耗能 = BMR ÷ 0.7” 改为分级 NEAT + 自适应校准',
    commonMyth: '许多传统健身表格与粗略公式假设所有人基础代谢固定占总消耗的 70%（隐含 PAL = 1.43）。',
    issueReason: '忽略日常步数与非运动活动产热（NEAT）的巨大差异：2000 步久坐族与 12000 步活跃族每日相差 400–800 kcal。',
    newEvidence: '人体活动水平（PAL）与日步数强相关，需按真实日常活动分层并结合实测体重变化闭环修正。',
    appImplementation: '拆分为 4 档日常活动系数（1.25–1.65），并用连续 2 周 7 日均线做 TDEE 自适应微调。',
  },
  {
    id: 2,
    category: '能量代谢',
    title: '一刀切 ×0.64（36% 纸面缺口）升级为分级缺口 + REDs 安全底线锁',
    commonMyth: '部分减脂食谱对所有人群一律按 TDEE × 0.8 × 0.8 = 0.64 折算，导致 50kg 女性算到仅吃 1100–1250 kcal。',
    issueReason: '小体重与偏瘦人群极易跌入低能量可用性（EA < 30 kcal/kg FFM），引发激素紊乱、停经、脱发与暴食反弹。',
    newEvidence: '2023 IOC 国际奥委会 REDs 共识（Mountjoy et al., BJSM）明确提出必须保护最低能量可用性底线。',
    appImplementation: '肥胖/超重/正常体脂分别使用 23%/18%/14% 科学缺口并内置 BMR & 30 kcal/kg FFM 强制安全底线锁。',
  },
  {
    id: 3,
    category: '能量代谢',
    title: '有氧与酒水“100 大卡换 100 大卡”引入 28% 能量代偿修正',
    commonMyth: '传统热量核算按严格线性累加，默认有氧烧 100 大卡就能完整多吃 100 大卡或完全抵消饮酒热量。',
    issueReason: '现实中很多执行者“加了有氧也加了饭”，体重却突然进入平台期。',
    newEvidence: 'Careau & Pontzer 等（Current Biology, 2021, n=1754）发现人类运动后基础与背景耗能平均下调代偿约 28%，纸面烧 100 大卡净增仅 ~72 大卡。',
    appImplementation: '有氧置换饮食与饮酒对冲默认按 72% 净增消耗计算，页面同时透明展示纸面消耗与真实有效消耗。',
  },
  {
    id: 4,
    category: '能量代谢',
    title: '采用 2024 Adult Compendium 净 MET 与单调递增亚线性大体重修正',
    commonMyth: '老式有氧换算表沿用 2011 Compendium 总 MET（未扣静息1.0），且 80kg 以上线性递减系数在 115–120kg 容易出现平顶甚至倒降。',
    issueReason: '与 BMR 重复计算静息耗能，且体重过大时线性折减数学斜率变负违背物理常识。',
    newEvidence: 'Herrmann 等（Journal of Sport and Health Science, 2024）发布新版成人与 60+ 老年物理活动能量消耗指南。',
    appImplementation: '全面切换至 2024 实测 MET，统一用 Net MET = MET − 1，并用严格单调递增的亚线性幂律公式修正大体重。',
  },
  {
    id: 5,
    category: '能量代谢',
    title: '纯 BMI 终点与“代谢损坏论”升级为 BMI+腰高比 + Diet Break',
    commonMyth: '传统减脂思路常仅凭 BMI 决定减到何时，并认为少吃多动会“永久损害基础代谢”。',
    issueReason: 'BMI 识别不出正常体重但内脏脂肪高的“泡芙人”；现代医学确认并不存在永久坏掉的代谢，只有可逆的代谢适应。',
    newEvidence: '腰高比（WHtR < 0.5）比 BMI 更能反映中心性脂肪；间歇性饮食休息（Diet Break）有助于代谢与激素回弹。',
    appImplementation: '联合 BMI + WHtR + 体脂估算评估终点，并提示每连续减脂 8–12 周安排 1–2 周维持热量休息期。',
  },
  {
    id: 6,
    category: '营养餐次',
    title: '破除“练后半小时冲高胰岛素/练后禁蔬菜/果糖禁忌”旧教条',
    commonMyth: '传统健美饮食常要求练后半小时必吃快碳、练后餐少吃后吃蔬菜以免压制胰岛素，并把水果排除出练后碳水。',
    issueReason: '属于早期运动营养迷思，过分放大了胰岛素对普通人增肌与减脂的急性决定作用。',
    newEvidence: '临床代谢研究表明胰岛素对肌蛋白合成（MPS）是“允许性”而非“剂量驱动性”：20–40g 蛋白本身的胰岛素反应已足以最大化 MPS，且练后合成窗口宽达 4–6 小时。',
    appImplementation: '练后仍保留高碳水提升恢复体验，但允许正常吃蔬菜和水果，专注全天总量与先菜后饭的血糖平稳收益。',
  },
  {
    id: 7,
    category: '营养餐次',
    title: '肥胖蛋白去脂锚定 + 脂肪动态配额 + 破除 5 餐蛋白上限论',
    commonMyth: '传统算表常按总体重乘算蛋白、对减脂男女写死 50g/60g 脂肪，并要求 5 餐每顿 20% 均分蛋白。',
    issueReason: '105kg 肥胖人士按总体重算需要 210g 蛋白吃不下；45kg 女性写死 50g 脂肪则直接挤爆全天碳水。',
    newEvidence: 'Trommelen 等（Cell Reports Medicine, 2023）证实单餐大剂量（100g）蛋白可被人体持续吸收利用超 12 小时，无所谓 25–30g 吸收上限。',
    appImplementation: 'BMI>25 采用去脂锚定体重算蛋白、脂肪按 0.7–1.0 g/kg 动态调节，并自由支持 3 餐 / 4 餐 / 5 餐 / 16+8。',
  },
  {
    id: 8,
    category: '营养餐次',
    title: '纠偏高尿酸/痛风“红肉嘌呤低于禽肉”的常见误解',
    commonMyth: '民间健身饮食常见说法称“猪牛羊嘌呤较低，高尿酸人群应优先吃牛肉、少吃鸡肉”。',
    issueReason: '食品成分测定表明，去皮鸡胸肉（~130–185 mg/100g）与普通瘦牛肉（~100–190 mg/100g）同属中高嘌呤肉类，不存在牛肉明显低嘌呤一说。',
    newEvidence: '风湿病营养共识推荐以鸡蛋、低脂乳品、乳清蛋白及大豆制品作为低嘌呤蛋白主力，肉类注重控总份量与焯水弃汤。',
    appImplementation: '高尿酸标签下自动限定蛋白上限（≤1.6 g/kg 锚定体重）并引导用蛋奶/蛋白粉/北豆腐替代部分瘦肉。',
  },
  {
    id: 9,
    category: '营养餐次',
    title: '明确“身体重组（增肌减脂同时进行）”适用人群',
    commonMyth: '传统健身观点往往全盘否定同时增肌减脂，认为日常训练只能非增即减、二选一。',
    issueReason: '导致大量正常 BMI 但体脂偏高的“泡芙人”盲目纯减脂越减越松垮，或新手不敢同步开展力量训练。',
    newEvidence: 'Barakat et al. (2020) 综述证实：新手、停训恢复者、高体脂及“泡芙人”在维持热量+高蛋白+渐进抗阻下可高效同步降脂涨肌。',
    appImplementation: '正式将「身体重组」独立为与减脂、增肌并列的第三大目标模式，并在检测到泡芙人画像时智能推荐。',
  },
  {
    id: 10,
    category: '训练解剖',
    title: '用 MED（1–2 天全身）与高频上下肢替代“不满 3 练不如放弃”',
    commonMyth: '传统训练建议常称“每周力训长期低于 3 次就放弃力训”，且 3–4 天多采用单部位一周一练分化。',
    issueReason: '劝退了大量高强度工作/带娃群体，且单部位一练一次堆 15–20 组导致后半程全是垃圾容量。',
    newEvidence: 'Iversen (2021) 与 Androulakis-Korakakis (2024) 证实每周 1–2 次、每肌群 4 组高质量训练即可获 60%–80% 保肌与力量收益；Pelland (2024/2025) 证实同容量拆分至每周 2 频更优。',
    appImplementation: '1–2 天自动生成 45 分钟 MED 全身计划，3 天默认全身 3 练（保留推拉腿切换），4 天生成黄金上下肢分化。',
  },
  {
    id: 11,
    category: '训练解剖',
    title: '用 RIR 1–2 次余力 + 拉伸位优选动作替代无脑做到力竭',
    commonMyth: '部分老派练法主张除深蹲卧推外一律每组做到力竭（0 RIR），且未区分动作生物力学张力位。',
    issueReason: '减脂期恢复力低，每组做到力竭累积高额中枢与关节疲劳且容易动作变形。',
    newEvidence: 'Robinson et al. (2024, Sports Medicine) 证实留 1–2 次余力（RIR 1–2）已能取得近乎满分的肌肥大收益；Maeo/Wolf 等证实拉伸位负荷动作增肌更高效。',
    appImplementation: '训练表内嵌 RIR 指导、双进阶自动加重规则，并标注坐姿腿弯举、过头臂屈伸、上斜弯举等 🔥 拉伸位动作。',
  },
  {
    id: 12,
    category: '训练解剖',
    title: '破除女性少练胸腹刻板限制，明确中低强度有氧不干扰增肌',
    commonMyth: '旧式健身观念常建议女性少练甚至跳过练胸与练腹、只用轻重量；同时认为增肌或大体重应禁止有氧。',
    issueReason: '女性相对增肌潜力与男性相近，不练胸与核心反易引发含胸驼背与下背不适；增肌期适度有氧利于血管密度与恢复。',
    newEvidence: 'Schumann et al. (2022) 荟萃分析证实中低强度 Zone 2 有氧（与力训隔开）不干扰力量与肌肥大。',
    appImplementation: '用个人审美/功能目标（全身均衡/臀腿/倒三角/极简保肌）替代性别限制，并给出 WHO 心肺基线步数建议。',
  },
];

export interface QaItem {
  id: number;
  category: '执行落地' | '外食避坑' | '体重心态' | '特殊人群';
  q: string;
  a: string;
}

export const CURATED_QA: QaItem[] = [
  {
    id: 1,
    category: '执行落地',
    q: '难道要一辈子拿个电子秤称重吃饭吗？生重和熟重怎么区分？',
    a: '不需要！只要求在刚开始的 5–7 天称量你日常最常吃的 3–5 种主食和瘦肉（就像刚学做菜时用几次量勺后就能凭手感拿捏一样），建立对“150g 熟米饭有多大一碗、120g 熟瘦肉有多少块”的体积感后，就可以收起秤轻松执行。注意：米饭/面条/肉类生熟吸水缩水差异大，本网站换算器已写明生重与熟重；燕麦片/麸皮一律按干重；玉米/红薯/土豆生熟相差很小无需纠结。',
  },
  {
    id: 2,
    category: '执行落地',
    q: '为什么不能直接用普通美食热量 App 查菜肴热量？',
    a: '单一食材（如白米饭、生鸡胸、水煮蛋）查 App 很准；但中餐混合菜肴（如宫保鸡丁、鱼香肉丝、牛肉面、盖浇饭）各家厨师放油量差异高达 3–5 倍，任何 App 上的成品菜热量都是瞎猜。所以用我们的「主食精准定量 + 瘦肉定量 + 排除高脂肉和极度吸油菜」比去猜菜肴总热量可靠得多。',
  },
  {
    id: 3,
    category: '外食避坑',
    q: '上班吃食堂或点外卖，瘦肉总不够或者只有肥肉菜怎么办？',
    a: '① 外卖选单点主食+明确纯瘦肉的菜（如跷脚牛肉选纯瘦、白切鸡剥皮、清汤牛肉麻辣烫、蒸鱼/白灼虾），避开盖饭炒饭和浓酱沙拉；② 如果餐馆瘦肉实在不够（通常一人份炒菜肉不超过 80–100g，仅 20g 蛋白），最省钱便捷的补救是用「乳清蛋白粉（1勺 ≈ 24g 蛋白）」或自备电商真空即食鸡胸条、无皮酱鸡腿、低糖牛肉干来补足全天蛋白。',
  },
  {
    id: 4,
    category: '体重心态',
    q: '前两三天突然涨了 1 斤多，或者刚开始按方案吃体重不降反升是怎么回事？',
    a: '每天脂肪最大变化也只有 30–50g（不到一两），你在秤上看到的几百克到 1–2 kg 波动 95% 来自：① 肠道未排出的食物重量（食糜需 1–4 天排出）；② 盐分、生理期或熬夜导致的储水；③ 如果你之前长期极低热量节食，突然吃回正常碳水后，肌糖原充盈会正常带入 0.5–1.5 kg 水分（肌肉饱满了但不是长脂肪）；④ 刚开始吃肌酸也会在 2–4 周内给肌肉蓄水 1–2 kg。所以务必只用「7 日移动均值」按 1–2 周跨度对比！',
  },
  {
    id: 5,
    category: '体重心态',
    q: '家用体脂秤或健身房体测仪测的体脂率和肌肉量准吗？',
    a: '生物电阻抗（BIA）受体内水分、出汗、喝水、刚吃完饭影响极大，单次甚至同天早晚都能差出 3%–5% 体脂，只能当参考不能较真。真正可靠的减脂进度指标只有三个：14 天体重移动均值、晨起肚脐水平腰围（cm）、以及紧身裤子/镜面变化。',
  },
  {
    id: 6,
    category: '执行落地',
    q: '减脂期很饿怎么办？我需要吃“放纵餐”吗？',
    a: '先做对这三步饥饿感立刻减半：① 把面条、米线、面包换成饱腹感极高的米饭、燕麦麸皮、蒸土豆、蒸红薯、甜玉米；② 午晚正餐先吃一大盘绿叶蔬菜再吃肉和饭；③ 保证瘦肉吃够，餐间喝无糖气泡水或吃黄瓜圣女果。本方案每餐都有饭有瘦肉炒菜并不苦行，一般不需要刻意“放纵”；若参加亲友聚餐，正常吃瘦肉与常规体积主食，避开肥肉、油炸和糕点甜品即可，不算破坏计划。',
  },
  {
    id: 7,
    category: '特殊人群',
    q: '练力量那天没按固定时间练（比如临时从晚上改到了中午）怎么调整吃饭？',
    a: '只需要把「练前垫底小碳水」和「练后主力大餐」这两个角色跟着你的训练时间移动即可（回到顶部“基础评估”改一下训练时段，本页面会自动重排全部餐次克数），只要一天总的碳水、蛋白、脂肪达标，局部时间变化毫无影响。',
  },
];

export interface AnatomyRow {
  joint: '肩关节' | '肘关节' | '肩胛骨' | '髋关节' | '膝关节' | '踝关节';
  motion: string;
  plainDesc: string;
  muscles: string;
  sampleExercises: string;
}

export const ANATOMY_REFERENCE: AnatomyRow[] = [
  {
    joint: '肩关节',
    motion: '肩屈（向前抬臂）',
    plainDesc: '大臂从身体后/下方向正前方抬起',
    muscles: '三角肌前束、胸大肌上束、肱二头肌（辅助）',
    sampleExercises: '前平举、上斜卧推、推举',
  },
  {
    joint: '肩关节',
    motion: '肩伸（向后下压臂）',
    plainDesc: '大臂在矢状面由前上方拉向后下方',
    muscles: '背阔肌、大圆肌、三角肌后束、肱三头肌长头、下胸（初段）',
    sampleExercises: '直臂下压、窄握下拉、单臂哑铃划船',
  },
  {
    joint: '肩关节',
    motion: '肩外展（向侧抬臂）',
    plainDesc: '大臂从身体两侧向正外方抬起',
    muscles: '三角肌中束、冈上肌',
    sampleExercises: '绳索/哑铃侧平举、推举',
  },
  {
    joint: '肩关节',
    motion: '肩内收（向内夹臂）',
    plainDesc: '大臂从头顶侧上方沿冠状面向身体两侧夹回',
    muscles: '背阔肌、大圆肌、胸大肌中下束',
    sampleExercises: '宽握高位下拉、引体向上、龙门架下夹胸',
  },
  {
    joint: '肩关节',
    motion: '肩水平外展',
    plainDesc: '大臂抬平在水平面由前向后打开',
    muscles: '三角肌后束、冈下肌、中斜方/菱形肌（伴随）',
    sampleExercises: '蝴蝶机反向飞鸟、面拉、宽肘划船',
  },
  {
    joint: '肩关节',
    motion: '肩水平内收',
    plainDesc: '大臂抬平在水平面由外向胸前抱合',
    muscles: '胸大肌中上束、三角肌前束',
    sampleExercises: '平板/上斜卧推、蝴蝶机夹胸',
  },
  {
    joint: '肘关节',
    motion: '肘屈',
    plainDesc: '手臂打直 → 折叠',
    muscles: '肱二头肌、肱肌、肱桡肌',
    sampleExercises: '上斜哑铃弯举、牧师椅弯举、锤式弯举',
  },
  {
    joint: '肘关节',
    motion: '肘伸',
    plainDesc: '手臂折叠 → 打直',
    muscles: '肱三头肌（过头位尤其强化长头拉伸）',
    sampleExercises: '绳索过头臂屈伸、直杆下压、各类推举卧推',
  },
  {
    joint: '肩胛骨',
    motion: '后缩/下沉/上旋',
    plainDesc: '肩胛骨向脊柱夹紧 / 下沉远离耳朵 / 抬手配合上旋',
    muscles: '中下斜方肌、菱形肌、前锯肌',
    sampleExercises: '胸托划船（后缩）、高位下拉起手沉肩（下沉）',
  },
  {
    joint: '髋关节',
    motion: '髋伸',
    plainDesc: '躯干与大腿从折叠髋部 → 站直挺髋',
    muscles: '臀大肌、腘绳肌（腿后侧）',
    sampleExercises: '罗马尼亚硬拉、杠铃/器械臀冲、深蹲起立段',
  },
  {
    joint: '膝关节',
    motion: '膝伸',
    plainDesc: '小腿与大腿从折叠 → 伸直',
    muscles: '股四头肌（大腿前侧，含股直肌）',
    sampleExercises: '哈克深蹲、倒蹬机、坐姿器械腿屈伸',
  },
  {
    joint: '膝关节',
    motion: '膝屈',
    plainDesc: '小腿向大腿后侧折叠勾起',
    muscles: '腘绳肌（坐姿体前倾预拉长更高效）、腓肠肌',
    sampleExercises: '坐姿器械腿弯举、俯卧腿弯举',
  },
  {
    joint: '踝关节',
    motion: '足跖屈',
    plainDesc: '踮起脚尖，脚背与小腿打开角度',
    muscles: '腓肠肌（直膝）、比目鱼肌（屈膝）',
    sampleExercises: '站姿提踵（底端停顿2秒充分拉伸）、坐姿提踵',
  },
];
