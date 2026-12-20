import { ENERGY_COMPENSATION_FACTOR } from './cardio';
import {
  CustomTrainingPlanState,
  CustomWorkoutDay,
  CustomWorkoutExercise,
  ExerciseIntensity,
  ExerciseMetabolicTier,
  TrainingPlan,
  WorkoutDay,
} from './types';

export interface MetabolicTierMeta {
  label: string;
  metDesc: string;
  basePerSet70kg: number;
  compendiumRef: string;
}

export const METABOLIC_TIER_CONFIG: Record<ExerciseMetabolicTier, MetabolicTierMeta> = {
  metabolic_circuit: {
    label: '代谢循环 / 超级组',
    metDesc: '5.8–7.5 MET',
    basePerSet70kg: 15.0,
    compendiumRef: '2024 Code 02055 / 02058',
  },
  lower_compound: {
    label: '下肢自由大复合',
    metDesc: '5.0 MET',
    basePerSet70kg: 15.0,
    compendiumRef: '2024 Code 02052',
  },
  lower_machine: {
    label: '下肢器械 / 臀推臀桥',
    metDesc: '4.3 MET',
    basePerSet70kg: 11.0,
    compendiumRef: '固定器械与臀桥估计',
  },
  upper_compound: {
    label: '上肢大肌群复合',
    metDesc: '3.8 MET',
    basePerSet70kg: 8.5,
    compendiumRef: '2024 Code 02054 / 02022',
  },
  isolation: {
    label: '单关节孤立 / 夹胸',
    metDesc: '3.1 MET',
    basePerSet70kg: 5.0,
    compendiumRef: '单关节低系统耗能',
  },
  core_bodyweight: {
    label: '核心与常规自重',
    metDesc: '2.8–3.0 MET',
    basePerSet70kg: 4.5,
    compendiumRef: '2024 Code 02024 / 02056',
  },
};

export const INTENSITY_CONFIG: Record<
  ExerciseIntensity,
  { label: string; rirText: string; factor: number }
> = {
  light: { label: '轻松', rirText: 'RIR 4+', factor: 0.75 },
  standard: { label: '标准增肌', rirText: 'RIR 1–2', factor: 1.0 },
  vigorous: { label: '高强度', rirText: 'RIR 0–1', factor: 1.15 },
};

export interface TierInferenceResult {
  tier: ExerciseMetabolicTier;
  matched: boolean;
  matchedKeyword?: string;
}

/**
 * 关键词智能分级（严格从具体到宽泛）：
 * 1. metabolic_circuit
 * 2. lower_machine（在 lower_compound 之前，含 臀桥 / glute bridge）
 * 3. lower_compound
 * 4. core_bodyweight（平板否定前瞻，防止误伤 平板哑铃卧推 / 平板推胸）
 * 5. 双杠 + 臂屈伸特判 -> upper_compound（拦截“双杠窄距臂屈伸”）
 * 6. isolation（在 upper_compound 之前，含 夹胸）
 * 7. upper_compound
 * 8. 未命中兜底 -> upper_compound (matched: false)
 */
export function inferExerciseTier(rawName: string): TierInferenceResult {
  const s = rawName.trim();
  if (!s) {
    return { tier: 'upper_compound', matched: false };
  }

  const rules: { tier: ExerciseMetabolicTier; re: RegExp }[] = [
    {
      tier: 'metabolic_circuit',
      re: /壶铃摇摆|波比|战绳|跳箱|超级组|循环|农夫走|雪橇|kettlebell\s*swing|burpee|battle\s*rope|superset|sled|farmer/i,
    },
    {
      tier: 'lower_machine',
      re: /哈克|倒蹬|腿举|臀冲|臀推|臀桥|腿屈伸|腿弯举|外展|内收|hack\s*squat|leg\s*press|hip\s*thrust|glute\s*bridge|leg\s*extension|leg\s*curl/i,
    },
    {
      tier: 'lower_compound',
      re: /深蹲|硬拉|rdl|箭步|分腿蹲|保加利亚|早安式|squat|deadlift|lunge|split\s*squat|good\s*morning/i,
    },
    {
      tier: 'core_bodyweight',
      re: /卷腹|仰卧起坐|平板(?!.*(卧推|推胸|飞鸟|推举))|支撑|举腿|死虫|鸟狗|俄式转体|健腹轮|crunch|plank|leg\s*raise|dead\s*bug|core/i,
    },
  ];

  for (const r of rules) {
    const m = s.match(r.re);
    if (m) {
      return { tier: r.tier, matched: true, matchedKeyword: m[0] };
    }
  }

  // 双杠臂屈伸特判（拦截带修饰词如“双杠窄距臂屈伸”）
  if (/双杠/.test(s) && /臂屈伸/.test(s)) {
    return { tier: 'upper_compound', matched: true, matchedKeyword: '双杠臂屈伸' };
  }

  const isolationMatch = s.match(
    /弯举|臂屈伸|下压|侧平举|前平举|飞鸟|反向飞鸟|面拉|蝴蝶机|夹胸|提踵|耸肩|腕屈|curl|tricep|pushdown|lateral\s*raise|fly|face\s*pull|calf|shrug/i
  );
  if (isolationMatch) {
    return { tier: 'isolation', matched: true, matchedKeyword: isolationMatch[0] };
  }

  const upperMatch = s.match(
    /卧推|推胸|推举|肩推|引体|下拉|划船|俯卧撑|双杠|press|pull[\s-]*up|pulldown|row|push[\s-]*up|dip/i
  );
  if (upperMatch) {
    return { tier: 'upper_compound', matched: true, matchedKeyword: upperMatch[0] };
  }

  return { tier: 'upper_compound', matched: false };
}

/**
 * 解析目标次数或计时时长：
 * - 常规次数：支持 "8-12" / "8–12" / "10" 取均值，钳制 [1, 40]
 * - 计时动作：如 "60秒" / "45-60s" / "1分钟"，按 seconds / 30 * 10 等效折算并钳制 [6, 25]
 */
export function parseRepsToEffectiveCount(repsStr: string, isTimeBased?: boolean): number {
  const clean = (repsStr || '').trim().toLowerCase();
  if (!clean) return 10;

  const isMinute = /分钟|分\b|min/.test(clean);
  const looksTimed = Boolean(isTimeBased) || /秒|sec|\ds\b|\d\s*s\b/.test(clean) || isMinute;

  const matches = clean.match(/\d+(?:\.\d+)?/g);
  if (!matches || matches.length === 0) return 10;

  const nums = matches.slice(0, 2).map(Number).filter((n) => Number.isFinite(n) && n > 0);
  if (nums.length === 0) return 10;
  const avg = nums.reduce((s, n) => s + n, 0) / nums.length;

  if (looksTimed) {
    const seconds = isMinute ? avg * 60 : avg;
    const equiv = (seconds / 30) * 10;
    return Math.min(25, Math.max(6, equiv));
  }

  return Math.min(40, Math.max(1, avg));
}

export interface ExerciseBurnResult {
  effectiveReps: number;
  repFactor: number;
  grossNetKcal: number;
  effectiveNetKcal: number;
  volumeKg: number;
  estimatedMinutes: number;
}

/**
 * 个体化力量耗能计算（与全站大体重亚线性公式 & 28% Pontzer 能量代偿统一）：
 * W_eff = weightKg <= 75 ? weightKg : 75 * (weightKg / 75)^0.75
 * ageFactor = age >= 60 ? 0.92 : 1.0
 */
export function calcExerciseStrengthBurn(
  exercise: CustomWorkoutExercise,
  weightKg: number,
  age: number
): ExerciseBurnResult {
  const safeWeight = Math.max(35, Number.isFinite(weightKg) ? weightKg : 70);
  const wEff = safeWeight <= 75 ? safeWeight : 75 * Math.pow(safeWeight / 75, 0.75);
  const ageFactor = age >= 60 ? 0.92 : 1.0;

  const sets = Math.max(1, Math.min(20, Math.round(exercise.sets || 1)));
  const effectiveReps = parseRepsToEffectiveCount(exercise.reps, exercise.isTimeBased);
  const repFactor = Math.pow(effectiveReps / 10, 0.35);

  const tierMeta = METABOLIC_TIER_CONFIG[exercise.metabolicTier] ?? METABOLIC_TIER_CONFIG.upper_compound;
  const intensityFactor = INTENSITY_CONFIG[exercise.intensity]?.factor ?? 1.0;

  const grossNetKcal = Math.round(
    tierMeta.basePerSet70kg * (wEff / 70) * ageFactor * repFactor * intensityFactor * sets
  );
  const effectiveNetKcal = Math.round(grossNetKcal * ENERGY_COMPENSATION_FACTOR);

  const isTimed =
    Boolean(exercise.isTimeBased) || /秒|sec|分钟|min|\d\s*s\b/i.test(exercise.reps || '');
  const volumeKg =
    isTimed || !Number.isFinite(exercise.weightKg) || exercise.weightKg <= 0
      ? 0
      : Math.round(sets * effectiveReps * exercise.weightKg);

  // 每组执行约 45 秒 + 休息秒数
  const estimatedMinutes = Math.max(1, Math.round((sets * (45 + (exercise.restSec || 90))) / 60));

  return {
    effectiveReps: Math.round(effectiveReps * 10) / 10,
    repFactor: Math.round(repFactor * 100) / 100,
    grossNetKcal,
    effectiveNetKcal,
    volumeKg,
    estimatedMinutes,
  };
}

export interface DayBurnSummary {
  totalSets: number;
  totalVolumeKg: number;
  estimatedMinutes: number;
  grossNetKcal: number;
  effectiveNetKcal: number;
}

/**
 * 汇总训练日各动作消耗（严格逐动作累加，保证卡片明细相加 === 汇总）。
 */
export function calcWorkoutDayBurn(
  day: CustomWorkoutDay,
  weightKg: number,
  age: number
): DayBurnSummary {
  let totalSets = 0;
  let totalVolumeKg = 0;
  let estimatedMinutes = 0;
  let grossNetKcal = 0;
  let effectiveNetKcal = 0;

  for (const ex of day.exercises) {
    const r = calcExerciseStrengthBurn(ex, weightKg, age);
    totalSets += Math.max(1, Math.min(20, Math.round(ex.sets || 1)));
    totalVolumeKg += r.volumeKg;
    estimatedMinutes += r.estimatedMinutes;
    grossNetKcal += r.grossNetKcal;
    effectiveNetKcal += r.effectiveNetKcal;
  }

  return {
    totalSets,
    totalVolumeKg,
    estimatedMinutes,
    grossNetKcal,
    effectiveNetKcal,
  };
}

export interface CustomPlanSummary {
  activeDayCount: number;
  totalExerciseCount: number;
  avgGrossPerSession: number;
  avgEffectivePerSession: number;
}

/**
 * 计算自定义计划用于 TDEE 联动的单次均值；无训练日或总动作为空时严格返回 0（防 0/0 = NaN）。
 */
export function summarizeCustomTrainingPlan(
  plan: CustomTrainingPlanState | null,
  weightKg: number,
  age: number
): CustomPlanSummary {
  if (!plan || plan.days.length === 0) {
    return {
      activeDayCount: 0,
      totalExerciseCount: 0,
      avgGrossPerSession: 0,
      avgEffectivePerSession: 0,
    };
  }

  const nonEmptyDays = plan.days.filter((d) => d.exercises.length > 0);
  if (nonEmptyDays.length === 0) {
    return {
      activeDayCount: 0,
      totalExerciseCount: 0,
      avgGrossPerSession: 0,
      avgEffectivePerSession: 0,
    };
  }

  let totalGross = 0;
  let totalEffective = 0;
  let totalExercises = 0;
  for (const d of nonEmptyDays) {
    const b = calcWorkoutDayBurn(d, weightKg, age);
    totalGross += b.grossNetKcal;
    totalEffective += b.effectiveNetKcal;
    totalExercises += d.exercises.length;
  }

  return {
    activeDayCount: Math.min(7, nonEmptyDays.length),
    totalExerciseCount: totalExercises,
    avgGrossPerSession: Math.round(totalGross / nonEmptyDays.length),
    avgEffectivePerSession: Math.round(totalEffective / nonEmptyDays.length),
  };
}

/**
 * 将系统推荐 TrainingPlan 复制为可自由编辑的 CustomTrainingPlanState。
 */
export function cloneSystemPlanToCustom(systemPlan: TrainingPlan): CustomTrainingPlanState {
  const days: CustomWorkoutDay[] = systemPlan.days.map((d) => ({
    id: d.id,
    dayTitle: d.dayTitle,
    subtitle: d.subtitle,
    exercises: d.exercises.map((e) => {
      const inferred = inferExerciseTier(e.name);
      return {
        id: e.id,
        name: e.name,
        muscleGroup: e.muscleGroup,
        jointAction: e.jointAction,
        sets: e.sets,
        reps: e.reps,
        weightKg: 0,
        restSec: e.restSec,
        intensity: /0/.test(e.rir) ? 'vigorous' : 'standard',
        metabolicTier: inferred.tier,
        tierSource: inferred.matched ? 'keyword' : 'fallback',
        matchedKeyword: inferred.matchedKeyword,
        isTimeBased: /秒|分钟|min/i.test(e.reps),
        stretchHighlight: e.stretchHighlight,
        safetyNote: e.safetyNote,
        alternatives: e.alternatives,
      };
    }),
  }));

  if (days.length === 0) {
    days.push({
      id: `custom_day_${Date.now()}`,
      dayTitle: 'Day 1 · 全身基础力量日',
      subtitle: '自由添加动作开始记录',
      exercises: [],
    });
  }

  return {
    enabled: true,
    splitTitle: systemPlan.weeklyDays > 0 ? `${systemPlan.splitTitle}（自定义）` : '自定义力量训练计划',
    splitSummary: systemPlan.splitSummary,
    days,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * 将启用的自定义计划转换为兼容 TrainingPlan 接口的视图，供 Canvas 长图与打印样式复用。
 */
export function convertCustomPlanToTrainingPlan(
  customPlan: CustomTrainingPlanState,
  baseSystemPlan: TrainingPlan,
  weightKg: number,
  age: number
): TrainingPlan {
  const days: WorkoutDay[] = customPlan.days.map((d) => {
    const burn = calcWorkoutDayBurn(d, weightKg, age);
    return {
      id: d.id,
      dayTitle: d.dayTitle,
      subtitle:
        d.subtitle ||
        `净增消耗约 +${burn.effectiveNetKcal} kcal（纸面 ${burn.grossNetKcal} kcal）`,
      estimatedMinutes: burn.estimatedMinutes,
      exercises: d.exercises.map((e) => ({
        id: e.id,
        name: e.name,
        muscleGroup: e.muscleGroup,
        jointAction: e.jointAction ?? METABOLIC_TIER_CONFIG[e.metabolicTier].label,
        sets: e.sets,
        reps: e.reps,
        rir: INTENSITY_CONFIG[e.intensity].rirText.replace(/^RIR\s*/, ''),
        restSec: e.restSec,
        stretchHighlight: e.stretchHighlight,
        safetyNote: e.safetyNote,
        alternatives: e.alternatives ?? [],
      })),
    };
  });

  const nonEmptyCount = days.filter((d) => d.exercises.length > 0).length;

  return {
    ...baseSystemPlan,
    splitTitle: customPlan.splitTitle || '自定义训练计划',
    splitSummary: customPlan.splitSummary || '按个人器械与偏好自由编排的抗阻训练计划',
    weeklyDays: nonEmptyCount,
    days,
    isMedMode: nonEmptyCount > 0 && nonEmptyCount <= 2,
  };
}
