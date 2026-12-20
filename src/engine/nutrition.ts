import { calcCardioKcal, getCardioById } from './cardio';
import {
  ActivityLevel,
  MealPattern,
  MealSlot,
  NutritionPlan,
  NutritionPlanOptions,
  TrainingTimeSlot,
  UserProfile,
} from './types';

const NEAT_MULTIPLIER: Record<ActivityLevel, number> = {
  sedentary: 1.25, // 日常 <4000 步 / 伏案办公
  light: 1.38,     // 日常 5000-7500 步 / 轻度走动
  moderate: 1.50,  // 日常 8000-10000 步 / 站立服务业
  active: 1.65,    // 日常 >12000 步 / 体力劳动
};

function getStrengthKcalPerSession(profile: UserProfile): number {
  if (profile.trainingPlace === 'none' || profile.daysPerWeek <= 0) return 0;
  const table =
    profile.sex === 'male'
      ? { novice: 150, intermediate: 200, advanced: 250 }
      : { novice: 100, intermediate: 150, advanced: 200 };
  return table[profile.experience];
}

function classifyBmi(bmi: number): '偏瘦' | '正常' | '超重' | '肥胖' {
  if (bmi < 18.5) return '偏瘦';
  if (bmi < 24) return '正常';
  if (bmi < 28) return '超重';
  return '肥胖';
}

function estimateBodyFatPct(profile: UserProfile, bmi: number, whtr?: number): number {
  // Deurenberg 基础公式 + 腰高比融合修正（当腰围存在时大幅提升对“泡芙人”与高肌肉者的识别力）
  const sexFlag = profile.sex === 'male' ? 1 : 0;
  const deurenberg = 1.2 * bmi + 0.23 * profile.age - 10.8 * sexFlag - 5.4;
  let bf = deurenberg;
  if (whtr && whtr > 0.3 && whtr < 0.85) {
    const whtrBased =
      profile.sex === 'male'
        ? 19 + (whtr - 0.5) * 90
        : 27 + (whtr - 0.49) * 90;
    bf = deurenberg * 0.45 + whtrBased * 0.55;
  }
  const minBf = profile.sex === 'male' ? 7 : 14;
  const maxBf = profile.sex === 'male' ? 48 : 52;
  return Number(Math.min(maxBf, Math.max(minBf, bf)).toFixed(1));
}

interface MealBlueprint {
  id: string;
  label: string;
  roleLabel: string;
  carbPct: number;
  proteinPct: number;
  isPostWorkout?: boolean;
  isPreWorkout?: boolean;
  isSnack?: boolean;
}

function getTrainingMealBlueprints(
  timeSlot: TrainingTimeSlot,
  mealPattern: MealPattern
): MealBlueprint[] {
  if (mealPattern === 'if168') {
    // 16+8 限时进食窗口：依据 Trommelen 2023（单餐大剂量蛋白可持续吸收 >12h），无需强迫早起喝蛋白
    const isMorning = timeSlot === 'early_morning' || timeSlot === 'late_morning' || timeSlot === 'pre_lunch';
    if (isMorning) {
      return [
        { id: 'm1', label: '① 窗口首餐（练后正餐）', roleLabel: '高碳高蛋白恢复餐', carbPct: 45, proteinPct: 45, isPostWorkout: true },
        { id: 'm2', label: '② 加餐（窗口中段）', roleLabel: '垫肚子稳血糖', carbPct: 15, proteinPct: 15, isSnack: true },
        { id: 'm3', label: '③ 晚餐（窗口末餐）', roleLabel: '收口均衡正餐', carbPct: 40, proteinPct: 40 },
      ];
    }
    return [
      { id: 'm1', label: '① 午餐（窗口首餐）', roleLabel: '练前储能正餐', carbPct: 35, proteinPct: 35, isPreWorkout: true },
      { id: 'm2', label: '② 练前小加餐', roleLabel: '轻量垫肚子', carbPct: 15, proteinPct: 15, isPreWorkout: true, isSnack: true },
      { id: 'm3', label: '③ 练后晚餐（窗口末餐）', roleLabel: '训练后恢复大餐', carbPct: 50, proteinPct: 50, isPostWorkout: true },
    ];
  }

  if (mealPattern === '3meals') {
    if (timeSlot === 'early_morning' || timeSlot === 'late_morning' || timeSlot === 'pre_lunch') {
      return [
        { id: 'm1', label: '① 早餐', roleLabel: timeSlot === 'pre_lunch' ? '晨起均衡餐' : '练前轻量垫底', carbPct: 25, proteinPct: 25, isPreWorkout: timeSlot !== 'pre_lunch' },
        { id: 'm2', label: '② 午餐', roleLabel: '练后核心主餐', carbPct: 45, proteinPct: 40, isPostWorkout: true },
        { id: 'm3', label: '③ 晚餐', roleLabel: '均衡收口餐', carbPct: 30, proteinPct: 35 },
      ];
    }
    if (timeSlot === 'post_lunch') {
      return [
        { id: 'm1', label: '① 早餐', roleLabel: '上午均衡餐', carbPct: 25, proteinPct: 25 },
        { id: 'm2', label: '② 午餐', roleLabel: '练前垫底餐', carbPct: 30, proteinPct: 30, isPreWorkout: true },
        { id: 'm3', label: '③ 晚餐', roleLabel: '练后恢复大餐', carbPct: 45, proteinPct: 45, isPostWorkout: true },
      ];
    }
    return [
      { id: 'm1', label: '① 早餐', roleLabel: '均衡启动餐', carbPct: 25, proteinPct: 25 },
      { id: 'm2', label: '② 午餐', roleLabel: timeSlot === 'pre_dinner' ? '练前能量储备' : '日间均衡餐', carbPct: 30, proteinPct: 35 },
      { id: 'm3', label: '③ 晚餐 / 练后餐', roleLabel: '练后重点恢复餐', carbPct: 45, proteinPct: 40, isPostWorkout: true },
    ];
  }

  if (mealPattern === '4meals') {
    switch (timeSlot) {
      case 'early_morning':
      case 'late_morning':
        return [
          { id: 'm1', label: '① 早餐（练前）', roleLabel: '练前轻量碳蛋', carbPct: 20, proteinPct: 20, isPreWorkout: true },
          { id: 'm2', label: '② 午餐（练后）', roleLabel: '练后主力大餐', carbPct: 40, proteinPct: 35, isPostWorkout: true },
          { id: 'm3', label: '③ 晚餐', roleLabel: '普通正餐', carbPct: 30, proteinPct: 30 },
          { id: 'm4', label: '④ 零食/夜宵', roleLabel: '高蛋白防饿加餐', carbPct: 10, proteinPct: 15, isSnack: true },
        ];
      case 'pre_lunch':
        return [
          { id: 'm1', label: '① 早餐', roleLabel: '普通正餐', carbPct: 25, proteinPct: 25 },
          { id: 'm2', label: '② 练前加餐', roleLabel: '练前小碳水垫底', carbPct: 15, proteinPct: 10, isPreWorkout: true, isSnack: true },
          { id: 'm3', label: '③ 午餐（练后）', roleLabel: '练后主力大餐', carbPct: 35, proteinPct: 35, isPostWorkout: true },
          { id: 'm4', label: '④ 晚餐', roleLabel: '普通正餐', carbPct: 25, proteinPct: 30 },
        ];
      case 'post_lunch':
        return [
          { id: 'm1', label: '① 早餐', roleLabel: '普通正餐', carbPct: 20, proteinPct: 20 },
          { id: 'm2', label: '② 午餐（练前）', roleLabel: '练前适度垫底', carbPct: 20, proteinPct: 25, isPreWorkout: true },
          { id: 'm3', label: '③ 练后加餐/提前晚餐', roleLabel: '练后高碳补给', carbPct: 35, proteinPct: 30, isPostWorkout: true },
          { id: 'm4', label: '④ 晚餐/晚间', roleLabel: '均衡收口', carbPct: 25, proteinPct: 25 },
        ];
      case 'pre_dinner':
        return [
          { id: 'm1', label: '① 早餐', roleLabel: '普通正餐', carbPct: 20, proteinPct: 25 },
          { id: 'm2', label: '② 午餐', roleLabel: '普通正餐', carbPct: 25, proteinPct: 30 },
          { id: 'm3', label: '③ 练前加餐', roleLabel: '下午练前小碳水', carbPct: 15, proteinPct: 10, isPreWorkout: true, isSnack: true },
          { id: 'm4', label: '④ 晚餐（练后）', roleLabel: '练后主力恢复餐', carbPct: 40, proteinPct: 35, isPostWorkout: true },
        ];
      case 'post_dinner':
      case 'night':
      default:
        return [
          { id: 'm1', label: '① 早餐', roleLabel: '普通正餐', carbPct: 20, proteinPct: 25 },
          { id: 'm2', label: '② 午餐', roleLabel: '普通正餐', carbPct: 25, proteinPct: 25 },
          { id: 'm3', label: '③ 晚餐（练前）', roleLabel: '练前垫底不过饱', carbPct: 20, proteinPct: 25, isPreWorkout: true },
          { id: 'm4', label: '④ 练后加餐', roleLabel: '练后便携恢复', carbPct: 35, proteinPct: 25, isPostWorkout: true },
        ];
    }
  }

  // 5meals 五餐精细分配模板（含练前/练后独立加餐）
  switch (timeSlot) {
    case 'early_morning':
      return [
        { id: 'm1', label: '① 早餐（练前）', roleLabel: '练前轻量启动', carbPct: 15, proteinPct: 20, isPreWorkout: true },
        { id: 'm2', label: '② 练后餐', roleLabel: '练后集中恢复', carbPct: 35, proteinPct: 25, isPostWorkout: true },
        { id: 'm3', label: '③ 午餐', roleLabel: '普通正餐', carbPct: 20, proteinPct: 20 },
        { id: 'm4', label: '④ 晚餐', roleLabel: '普通正餐', carbPct: 20, proteinPct: 20 },
        { id: 'm5', label: '⑤ 零食/夜宵', roleLabel: '高蛋白防饿垫腹', carbPct: 10, proteinPct: 15, isSnack: true },
      ];
    case 'late_morning':
      return [
        { id: 'm1', label: '① 早餐（练前）', roleLabel: '练前轻量启动', carbPct: 20, proteinPct: 20, isPreWorkout: true },
        { id: 'm2', label: '② 午餐（练后）', roleLabel: '练后主力恢复', carbPct: 40, proteinPct: 30, isPostWorkout: true },
        { id: 'm3', label: '③ 晚餐', roleLabel: '普通正餐', carbPct: 30, proteinPct: 30 },
        { id: 'm4', label: '④ 零食/夜宵', roleLabel: '高蛋白防饿垫腹', carbPct: 10, proteinPct: 20, isSnack: true },
      ];
    case 'pre_lunch':
      return [
        { id: 'm1', label: '① 早餐', roleLabel: '普通正餐', carbPct: 20, proteinPct: 20 },
        { id: 'm2', label: '② 练前加餐', roleLabel: '练前小碳水垫底', carbPct: 15, proteinPct: 5, isPreWorkout: true, isSnack: true },
        { id: 'm3', label: '③ 午餐（练后）', roleLabel: '练后主力大餐', carbPct: 35, proteinPct: 30, isPostWorkout: true },
        { id: 'm4', label: '④ 晚餐', roleLabel: '普通正餐', carbPct: 20, proteinPct: 25 },
        { id: 'm5', label: '⑤ 零食/夜宵', roleLabel: '高蛋白防饿垫腹', carbPct: 10, proteinPct: 20, isSnack: true },
      ];
    case 'post_lunch':
      return [
        { id: 'm1', label: '① 早餐', roleLabel: '普通正餐', carbPct: 20, proteinPct: 20 },
        { id: 'm2', label: '② 午餐（练前）', roleLabel: '练前垫底', carbPct: 15, proteinPct: 15, isPreWorkout: true },
        { id: 'm3', label: '③ 练后餐', roleLabel: '练后主力恢复', carbPct: 35, proteinPct: 25, isPostWorkout: true },
        { id: 'm4', label: '④ 晚餐', roleLabel: '普通正餐', carbPct: 20, proteinPct: 25 },
        { id: 'm5', label: '⑤ 零食/夜宵', roleLabel: '高蛋白防饿垫腹', carbPct: 10, proteinPct: 15, isSnack: true },
      ];
    case 'pre_dinner':
      return [
        { id: 'm1', label: '① 早餐', roleLabel: '普通正餐', carbPct: 20, proteinPct: 20 },
        { id: 'm2', label: '② 午餐', roleLabel: '普通正餐', carbPct: 20, proteinPct: 25 },
        { id: 'm3', label: '③ 练前加餐', roleLabel: '练前小碳水垫底', carbPct: 15, proteinPct: 5, isPreWorkout: true, isSnack: true },
        { id: 'm4', label: '④ 晚餐（练后）', roleLabel: '练后主力恢复', carbPct: 35, proteinPct: 30, isPostWorkout: true },
        { id: 'm5', label: '⑤ 零食/夜宵', roleLabel: '高蛋白防饿垫腹', carbPct: 10, proteinPct: 20, isSnack: true },
      ];
    case 'post_dinner':
      return [
        { id: 'm1', label: '① 早餐', roleLabel: '普通正餐', carbPct: 20, proteinPct: 20 },
        { id: 'm2', label: '② 午餐', roleLabel: '普通正餐', carbPct: 20, proteinPct: 25 },
        { id: 'm3', label: '③ 晚餐（练前）', roleLabel: '练前适度垫底', carbPct: 15, proteinPct: 20, isPreWorkout: true },
        { id: 'm4', label: '④ 练后餐', roleLabel: '练后恢复加餐', carbPct: 35, proteinPct: 25, isPostWorkout: true },
        { id: 'm5', label: '⑤ 睡前微补', roleLabel: '如已吃饱可并入前餐', carbPct: 10, proteinPct: 10, isSnack: true },
      ];
    case 'night':
    default:
      return [
        { id: 'm1', label: '① 早餐', roleLabel: '普通正餐', carbPct: 20, proteinPct: 20 },
        { id: 'm2', label: '② 午餐', roleLabel: '普通正餐', carbPct: 20, proteinPct: 25 },
        { id: 'm3', label: '③ 晚餐', roleLabel: '普通正餐', carbPct: 20, proteinPct: 25 },
        { id: 'm4', label: '④ 夜练后餐', roleLabel: '好消化恢复餐（勿过油腻防失眠）', carbPct: 30, proteinPct: 20, isPostWorkout: true },
        { id: 'm5', label: '⑤ 日间零食', roleLabel: '防饿垫腹', carbPct: 10, proteinPct: 10, isSnack: true },
      ];
  }
}

function getRestMealBlueprints(mealPattern: MealPattern): MealBlueprint[] {
  if (mealPattern === 'if168') {
    return [
      { id: 'r1', label: '① 午餐（开窗首餐）', roleLabel: '均衡第一餐', carbPct: 45, proteinPct: 45 },
      { id: 'r2', label: '② 下午加餐', roleLabel: '防饿高蛋白', carbPct: 15, proteinPct: 15, isSnack: true },
      { id: 'r3', label: '③ 晚餐（收口餐）', roleLabel: '均衡收口', carbPct: 40, proteinPct: 40 },
    ];
  }
  if (mealPattern === '3meals') {
    return [
      { id: 'r1', label: '① 早餐', roleLabel: '蛋奶+主食启动', carbPct: 25, proteinPct: 25 },
      { id: 'r2', label: '② 午餐', roleLabel: '日间主力餐', carbPct: 40, proteinPct: 40 },
      { id: 'r3', label: '③ 晚餐', roleLabel: '均衡收口餐', carbPct: 35, proteinPct: 35 },
    ];
  }
  return [
    { id: 'r1', label: '① 早餐', roleLabel: '蛋奶+主食启动', carbPct: 20, proteinPct: 20 },
    { id: 'r2', label: '② 午餐', roleLabel: '家常瘦肉正餐', carbPct: 35, proteinPct: 35 },
    { id: 'r3', label: '③ 晚餐', roleLabel: '家常瘦肉正餐', carbPct: 35, proteinPct: 30 },
    { id: 'r4', label: '④ 零食/夜宵', roleLabel: '如不饿可把肉/主食并入正餐', carbPct: 10, proteinPct: 15, isSnack: true },
  ];
}

function distributeMacros(
  blueprints: MealBlueprint[],
  totalCarbsG: number,
  totalProteinG: number,
  profile: UserProfile
): MealSlot[] {
  const rawCarbs = blueprints.map((b) => Math.round((totalCarbsG * b.carbPct) / 100));
  const rawProts = blueprints.map((b) => Math.round((totalProteinG * b.proteinPct) / 100));

  // 消除四舍五入尾差：将余差补到占比最大的那一餐，保证各餐合 === 全天总量
  const maxCarbIdx = blueprints.reduce((best, b, i) => (b.carbPct > blueprints[best].carbPct ? i : best), 0);
  const maxProtIdx = blueprints.reduce((best, b, i) => (b.proteinPct > blueprints[best].proteinPct ? i : best), 0);
  rawCarbs[maxCarbIdx] += totalCarbsG - rawCarbs.reduce((s, n) => s + n, 0);
  rawProts[maxProtIdx] += totalProteinG - rawProts.reduce((s, n) => s + n, 0);

  return blueprints.map((b, i) => {
    let fatGuidance = '随家常少油瘦肉炒菜即可（避开肥肉、油炸与糖油混合物）';
    let veggieGuidance = '先吃 150–250g 绿叶蔬菜，增强饱腹感并平稳血糖';
    let practicalNote = '用食物秤称量前 3–5 次熟悉体积后即可免称估算。';

    if (i === 0 && profile.mealPattern !== 'if168') {
      fatGuidance = '全蛋+纯牛奶贡献全天约 10–15g 基础脂肪（若不吃蛋黄牛奶请全天补坚果）';
    }
    if (b.isPreWorkout) {
      fatGuidance = '练前尽量少油少脂肪，防止胃排空变慢影响训练状态';
      veggieGuidance = '练前蔬菜适量即可，避免胀气';
      practicalNote = '若练前觉得撑，可选吐司/馒头/香蕉等低体积碳水；蛋白吃不下可挪到练后。';
    } else if (b.isPostWorkout) {
      veggieGuidance =
        profile.healthTag === 'insulin_resistance'
          ? '控糖人群本餐仍建议先吃蔬菜后吃主食，对肌蛋白合成无负面影响'
          : '正常吃蔬菜（科研已证实：蛋白本身刺激的胰岛素已足以降解抑制并最大化增肌，无需练后禁蔬菜或卡30分钟倒计时）';
      practicalNote =
        '只要练前 2–3 小时吃过饭，练后 1–2 小时内吃上优质蛋白+主食即可；不方便吃正餐可用蛋白粉+便携碳水。';
    } else if (b.isSnack) {
      fatGuidance = '几乎不额外吃油和糖油混合物';
      veggieGuidance = '饿了可任意加黄瓜、圣女果或无糖气泡水';
      practicalNote =
        '这里的少量碳水主要用来兜底平时菜肴调料与牛奶里的隐形碳水；若晚上不饿，把本餐瘦肉与主食分给正餐即可。';
    }

    if (profile.healthTag === 'insulin_resistance' && !b.isSnack) {
      practicalNote += ' 【控糖策略】优先选燕麦麸皮、意面、红薯、甜玉米，并坚持「先菜→再肉→最后主食」顺序。';
    } else if (profile.healthTag === 'hyperuricemia' && !b.isSnack) {
      practicalNote += ' 【高尿酸策略】优先鸡蛋、牛奶、乳清蛋白粉、北豆腐/豆浆；瘦肉注意控总量且焯水弃汤。';
    }

    return {
      id: b.id,
      label: b.label,
      roleLabel: b.roleLabel,
      carbPct: b.carbPct,
      proteinPct: b.proteinPct,
      carbG: Math.max(0, rawCarbs[i]),
      proteinG: Math.max(0, rawProts[i]),
      fatGuidance,
      veggieGuidance,
      practicalNote,
    };
  });
}

export function calculateNutritionPlan(
  profile: UserProfile,
  options?: NutritionPlanOptions
): NutritionPlan {
  const heightM = profile.heightCm / 100;
  const bmi = Number((profile.weightKg / (heightM * heightM)).toFixed(1));
  const bmiCategory = classifyBmi(bmi);

  const whtr =
    profile.waistCm && profile.waistCm > 40
      ? Number((profile.waistCm / profile.heightCm).toFixed(2))
      : undefined;

  let whtrStatus: string | undefined;
  if (whtr !== undefined) {
    if (whtr < 0.43) whtrStatus = '腰身偏瘦（<0.43）';
    else if (whtr < 0.50) whtrStatus = '理想健康（0.43–0.49）';
    else if (whtr < 0.55) whtrStatus = '中心型脂肪偏高（0.50–0.54）';
    else whtrStatus = '中心型肥胖预警（≥0.55）';
  }

  const estimatedBodyFatPct = estimateBodyFatPct(profile, bmi, whtr);
  const ffmKg = Number((profile.weightKg * (1 - estimatedBodyFatPct / 100)).toFixed(1));

  // 识别“正常 BMI 但体脂/腰高比偏高的泡芙人”
  const isSkinnyFatSuggested =
    bmi >= 18.5 &&
    bmi < 24 &&
    ((whtr !== undefined && whtr >= 0.49) ||
      (profile.sex === 'male' && estimatedBodyFatPct >= 22) ||
      (profile.sex === 'female' && estimatedBodyFatPct >= 29));

  // 体脂锚定体重：防止肥胖人群按总体重算蛋白/脂肪严重虚高（对齐 2.2-2.5 g/kg FFM 共识）
  const bmi23Weight = 23 * heightM * heightM;
  const anchorWeightKg =
    bmi <= 25
      ? profile.weightKg
      : Number(Math.min(profile.weightKg, Math.max(bmi23Weight, ffmKg * 1.15)).toFixed(1));

  // Mifflin-St Jeor BMR
  const bmr = Math.round(
    9.99 * profile.weightKg +
      6.25 * profile.heightCm -
      4.92 * profile.age +
      (profile.sex === 'male' ? 5 : -161)
  );

  const neatMultiplier = NEAT_MULTIPLIER[profile.activityLevel];
  const sedentaryTdee = Math.round(bmr * neatMultiplier);

  const useCustomStrength =
    options?.customStrengthSessionEffectiveKcal !== undefined &&
    options?.customStrengthWeeklyDays !== undefined;

  // 注意：customStrengthSessionEffectiveKcal 已扣除 28% Pontzer 能量代偿，严禁再次乘以 0.72
  const strengthKcalPerSession = useCustomStrength
    ? Math.max(0, Math.round(options!.customStrengthSessionEffectiveKcal!))
    : getStrengthKcalPerSession(profile);
  const effectiveTrainingDays = useCustomStrength
    ? Math.min(7, Math.max(0, Math.round(options!.customStrengthWeeklyDays!)))
    : profile.trainingPlace === 'none'
    ? 0
    : Math.min(6, Math.max(0, profile.daysPerWeek));
  const strengthKcalSource: 'estimated' | 'custom' = useCustomStrength ? 'custom' : 'estimated';
  const hasStrengthTraining = effectiveTrainingDays > 0 && strengthKcalPerSession > 0;
  const dailyStrengthKcalAvg = Math.round((strengthKcalPerSession * effectiveTrainingDays) / 7);

  const cardioActivity = getCardioById(profile.cardioActivityId);
  const cardioCalc = calcCardioKcal(
    cardioActivity.met2024,
    profile.weightKg,
    profile.age,
    profile.cardioMinutesPerWeek
  );

  const tdeeTraining = sedentaryTdee + strengthKcalPerSession + cardioCalc.effectiveNetDaily;
  const tdeeRest = sedentaryTdee + cardioCalc.effectiveNetDaily;

  // 分级缺口 / 盈余策略
  let deficitOrSurplusPct = 0;
  let rawTargetTraining = tdeeTraining;
  let rawTargetRest = tdeeRest;

  if (profile.goal === 'cut') {
    const baseDeficit = bmi >= 28 ? 0.23 : bmi >= 24 ? 0.18 : 0.14;
    deficitOrSurplusPct = -Math.round(baseDeficit * 100);
    const simpleMargin = profile.simpleEstimateMode ? 0.92 : 1.0;
    rawTargetTraining = Math.round(tdeeTraining * (1 - baseDeficit) * simpleMargin);
    rawTargetRest = Math.round(tdeeRest * (1 - baseDeficit) * simpleMargin);
  } else if (profile.goal === 'recomp') {
    deficitOrSurplusPct = -5;
    const simpleMargin = profile.simpleEstimateMode ? 0.94 : 1.0;
    rawTargetTraining = Math.round(tdeeTraining * 0.98 * simpleMargin);
    rawTargetRest = Math.round(tdeeRest * 0.88 * simpleMargin);
  } else {
    deficitOrSurplusPct = 7;
    const simpleMargin = profile.simpleEstimateMode ? 0.93 : 1.0;
    rawTargetTraining = Math.round(tdeeTraining * 1.07 * simpleMargin);
    rawTargetRest = Math.round(tdeeRest * 1.05 * simpleMargin);
  }

  rawTargetTraining += profile.calorieAdjustmentKcal;
  rawTargetRest += profile.calorieAdjustmentKcal;

  // 2023 IOC REDs 安全底线锁：不低于 BMR、不低于 30 kcal/kg FFM、常规成人体重底线
  const eaFloor = Math.round(ffmKg * 30);
  const absoluteFloor = profile.weightKg >= 48 ? (profile.sex === 'female' ? 1200 : 1450) : 1050;
  const minSafeKcal = Math.max(bmr, eaFloor, absoluteFloor);

  let redsTriggered = false;
  let redsWarning: string | undefined;

  let targetTrainingKcal = rawTargetTraining;
  let targetRestKcal = rawTargetRest;

  if (profile.goal !== 'bulk') {
    if (targetTrainingKcal < minSafeKcal) {
      targetTrainingKcal = minSafeKcal;
      redsTriggered = true;
    }
    if (targetRestKcal < minSafeKcal) {
      targetRestKcal = minSafeKcal;
      redsTriggered = true;
    }
  }

  if (redsTriggered) {
    redsWarning =
      `已触发 REDs（相对能量不足）安全底线锁：您计算出的基础缺口热量低于安全生理下限（${minSafeKcal} kcal），系统已自动抬高至安全底线。` +
      `小体重/低热量预算人群切勿硬挨饿压低饮食，建议通过提高日常步数（如日行 8000–10000 步）或每周加 2 小时低冲击有氧来扩大消耗，从而吃得更饱且不掉肌肉、不伤内分泌。`;
  }

  // 蛋白质系数（基于体脂锚定体重）
  let proteinPerKgAnchor =
    profile.goal === 'bulk'
      ? 1.8
      : effectiveTrainingDays === 0 && profile.goal === 'cut'
      ? 1.65
      : 2.0;

  if (profile.healthTag === 'hyperuricemia') {
    proteinPerKgAnchor = Math.min(proteinPerKgAnchor, 1.6);
  } else if (profile.healthTag === 'insulin_resistance') {
    proteinPerKgAnchor = Math.min(2.2, Number((proteinPerKgAnchor + 0.2).toFixed(1)));
  }

  const fatPerKgAnchor =
    profile.goal === 'cut' ? 0.8 : profile.goal === 'recomp' ? 0.85 : 0.95;

  function computeMacrosForDay(dayKcal: number) {
    const proteinG = Math.round(anchorWeightKg * proteinPerKgAnchor);
    const minFatG = Math.max(35, Math.round(anchorWeightKg * 0.65));
    const maxFatG = Math.round((dayKcal * 0.35) / 9);
    let fatG = Math.round(anchorWeightKg * fatPerKgAnchor);
    fatG = Math.max(minFatG, Math.min(maxFatG, fatG));

    const remainingKcal = dayKcal - proteinG * 4 - fatG * 9;
    let carbsG = Math.round(remainingKcal / 4);
    let floorHit = false;
    if (carbsG < 80) {
      carbsG = 80;
      floorHit = true;
    }
    let actualKcal = carbsG * 4 + proteinG * 4 + fatG * 9;
    if (profile.goal !== 'bulk' && dayKcal >= minSafeKcal && actualKcal < minSafeKcal) {
      carbsG += Math.ceil((minSafeKcal - actualKcal) / 4);
      actualKcal = carbsG * 4 + proteinG * 4 + fatG * 9;
    }
    return {
      macros: { carbsG, proteinG, fatG, kcal: actualKcal },
      floorHit,
    };
  }

  const trRes = computeMacrosForDay(targetTrainingKcal);
  const rsRes = computeMacrosForDay(targetRestKcal);
  const carbFloorTriggered = trRes.floorHit || rsRes.floorHit;

  const trainingMeals = distributeMacros(
    getTrainingMealBlueprints(
      !hasStrengthTraining
        ? 'none'
        : profile.trainingTime === 'none'
        ? 'post_dinner'
        : profile.trainingTime,
      profile.mealPattern
    ),
    trRes.macros.carbsG,
    trRes.macros.proteinG,
    profile
  );

  const restMeals = distributeMacros(
    getRestMealBlueprints(profile.mealPattern),
    rsRes.macros.carbsG,
    rsRes.macros.proteinG,
    profile
  );

  // 免称油脂肪实操缺口建议：基线早餐蛋奶(~14g) + 午晚家常瘦肉炒菜(~24g) ≈ 38g
  const baselinePracticalFat = profile.mealPattern === 'if168' ? 28 : 38;
  const fatGapGrams = trRes.macros.fatG - baselinePracticalFat;
  const extraNutsGrams = fatGapGrams > 6 ? Math.round(fatGapGrams / 0.52) : 0;
  const extraEggYolks = fatGapGrams > 6 ? Math.max(1, Math.round(fatGapGrams / 5)) : 0;

  let fatGuidanceSummary = '';
  if (fatGapGrams > 6) {
    fatGuidanceSummary = `您每日需要约 ${trRes.macros.fatG}g 脂肪。若采用「免称油实用法」（早餐全蛋+牛奶 + 午晚家常少油瘦肉炒菜，约供 38g 脂肪），还缺约 ${fatGapGrams}g 脂肪：每天额外吃 ${extraNutsGrams}g 原味坚果 或 加 ${extraEggYolks} 个全蛋黄即可补齐；若正餐常吃水煮/轻食无油菜，需再加 25–30g 坚果。`;
  } else if (fatGapGrams < -4) {
    fatGuidanceSummary = `您每日目标脂肪约 ${trRes.macros.fatG}g（低于传统一刀切的固定 50g 配额，为您的碳水腾出了更多空间）。早餐可选脱脂/低脂奶或少吃1个蛋黄，正餐正常吃家常瘦肉炒菜但避开油煎、炒蛋与高脂肉即可。`;
  } else {
    fatGuidanceSummary = `完美匹配免称油模式！您每日需要约 ${trRes.macros.fatG}g 脂肪：早餐 1–2 个全蛋 + 牛奶，午晚吃家常瘦肉炒菜（避开高脂肉/糖油混合物/吸油菜）就刚好达标；如果吃无油轻食餐，请每天补吃 30g 原味坚果。`;
  }

  let expectedWeeklyRateText = '';
  let endpointGuidance = '';
  let dietBreakTip = '';

  if (profile.goal === 'cut') {
    const lowKg = Number((profile.weightKg * 0.005).toFixed(2));
    const highKg = Number((profile.weightKg * 0.01).toFixed(2));
    expectedWeeklyRateText = `每周约 ${lowKg}–${highKg} kg（体重的 0.5%–1.0%/周，以连续 2 周移动均线为准）`;
    const targetBmi = profile.sex === 'male' ? 'BMI 21.5–23' : 'BMI 19.5–21';
    const waistLimit = Math.round(profile.heightCm * 0.49);
    endpointGuidance = `综合终点建议：不仅看 ${targetBmi}，更推荐结合腰围目标 ≤ ${waistLimit} cm（腰高比 < 0.49）与镜面视觉线条。若体重已达正常范围但小腹仍明显，建议转入「身体重组」或「干净增肌」。`;
    dietBreakTip = `每连续执行减脂 8–12 周（或减重达当前体重的 10%），建议安排 1–2 周「饮食休息期（Diet Break）」吃回当前新体重的维持热量，使可逆性的代谢适应、瘦素与训练状态回弹。`;
  } else if (profile.goal === 'recomp') {
    expectedWeeklyRateText = `体重允许维持在 ±0.2 kg/月 窄幅波动，核心观察腰围每 2 周下降 0.5–1 cm 且训练重量稳步上升`;
    endpointGuidance = `当腰高比降至 0.46–0.48 以下且腹肌/肩背轮廓初步显现后，可根据个人审美选择进入「干净增肌」或微调减脂。`;
    dietBreakTip = `身体重组期热量接近平衡，生理压力小，可稳定连续执行 12–24 周再做大周期评估。`;
  } else {
    const monthlyMax = profile.sex === 'male' ? '0.6–1.0 kg/月' : '0.3–0.5 kg/月';
    expectedWeeklyRateText = `干净增肌建议月增重 ${monthlyMax}（若不想多长脂肪可减半），严防增成纯胖`;
    const stopBmi = profile.sex === 'male' ? 'BMI 23.5–24.5 或腰高比 ≥ 0.50' : 'BMI 21.5–22.5 或腰高比 ≥ 0.49';
    endpointGuidance = `增肌终点建议：当到达 ${stopBmi} 时建议转入 6–8 周温和减脂刷脂，反复交替效率最高。`;
    dietBreakTip = `增肌期每 12 周检视一次腰围增速；若腰围涨速明显快于力量涨幅，立即下调每日 150 kcal 碳水。`;
  }

  const warnings: string[] = [];
  if (redsWarning) warnings.push(redsWarning);
  if (isSkinnyFatSuggested && profile.goal === 'cut') {
    warnings.push(
      `检测到您处于正常体重区间（BMI ${bmi}）但估算体脂/腰高比略偏高（"泡芙人"倾向）：硬减体重容易越减越干瘪，建议优先考虑「身体重组」模式或确保每周 2–4 次高质量力量训练。`
    );
  }
  if (profile.simpleEstimateMode) {
    warnings.push(
      `已开启「外食简算缓冲模式」：页面目标热量已额外预留约 8% 余地，用来对冲主食里未计入的少量蛋白/脂肪以及外食估算误差，实际真实摄入通常会接近理想科学热量。`
    );
  }
  if (bmi >= 28 && cardioActivity.impact === 'high') {
    warnings.push(
      `护膝提醒：您当前 BMI 为 ${bmi}（肥胖区间），而当前选中的有氧项目「${cardioActivity.name}」属于高关节冲击运动，建议在训练与有氧模块改选平地快走、5%爬坡走、室内单车、椭圆机或游泳。`
    );
  }
  if (profile.healthTag === 'hyperuricemia') {
    warnings.push(
      `高尿酸/痛风纠偏提示：去皮鸡胸肉（~130–185mg 嘌呤/100g）与瘦牛肉（~100–190mg/100g）同属中高嘌呤，切勿迷信红肉或白肉任意吃；请多用鸡蛋、牛奶、乳清蛋白与豆制品，肉类控制总量并焯水弃汤，每日饮水 ≥ 2.5L，严禁酒类与高果糖饮料。（本建议仅供科普参考，临床诊治请遵医嘱）`
    );
  }
  if (profile.healthTag === 'insulin_resistance') {
    warnings.push(
      `控糖/胰岛素抵抗模式已启用：蛋白已小幅上调，主食强烈建议选用燕麦麸皮、意面、红薯、土豆、甜玉米等中低 GI 主食，且每餐严格遵守「先吃蔬菜 → 再吃肉蛋 → 最后吃主食」。（本建议仅供科普参考，临床诊治请遵医嘱）`
    );
  }

  return {
    bmi,
    bmiCategory,
    whtr,
    whtrStatus,
    estimatedBodyFatPct,
    ffmKg,
    isSkinnyFatSuggested,
    anchorWeightKg,
    bmr,
    neatMultiplier,
    sedentaryTdee,
    strengthKcalPerSession,
    dailyStrengthKcalAvg,
    dailyCardioGrossNetKcal: cardioCalc.grossNetDaily,
    dailyCardioEffectiveKcal: cardioCalc.effectiveNetDaily,
    tdeeTraining,
    tdeeRest,
    hasStrengthTraining,
    strengthKcalSource,
    deficitOrSurplusPct,
    targetTrainingKcal: trRes.macros.kcal,
    targetRestKcal: rsRes.macros.kcal,
    minSafeKcal,
    redsTriggered,
    redsWarning,
    carbFloorTriggered,
    trainingDay: trRes.macros,
    restDay: rsRes.macros,
    proteinPerKgAnchor,
    fatPerKgAnchor,
    trainingMeals,
    restMeals,
    fatGuidanceSummary,
    fatGapGrams,
    extraNutsGrams,
    extraEggYolks,
    expectedWeeklyRateText,
    endpointGuidance,
    dietBreakTip,
    warnings,
  };
}
