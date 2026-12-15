import { describe, expect, it } from 'vitest';
import { calcCardioKcal, getCardioById } from '../cardio';
import { diagnoseAndCalibrate, computeRollingAverage } from '../calibrator';
import { buildPlanCardSummary } from '../exportCard';
import { PROTEIN_FOODS } from '../foods';
import { calculateNutritionPlan } from '../nutrition';
import { generateTrainingPlan } from '../training';
import { MealPattern, TrainingTimeSlot, UserProfile, WeightLog } from '../types';
import { PRESET_PROFILES } from '../../data/knowledge';

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    name: '测试用户',
    sex: 'male',
    age: 28,
    heightCm: 175,
    weightKg: 75,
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
    cardioMinutesPerWeek: 120,
    calorieAdjustmentKcal: 0,
    ...overrides,
  };
}

describe('FitBlueprint 核心算法引擎', () => {
  it('1. 45kg 小体重女性减脂应触发 REDs 安全保护，且脂肪不写死 50g 挤占碳水', () => {
    const profile = makeProfile({
      sex: 'female',
      age: 25,
      heightCm: 158,
      weightKg: 45,
      activityLevel: 'sedentary',
      trainingPlace: 'none',
      daysPerWeek: 0,
      trainingTime: 'none',
      cardioMinutesPerWeek: 0,
      simpleEstimateMode: true,
    });
    const plan = calculateNutritionPlan(profile);

    expect(plan.redsTriggered).toBe(true);
    expect(plan.targetRestKcal).toBeGreaterThanOrEqual(plan.bmr);
    expect(plan.targetRestKcal).toBeGreaterThanOrEqual(plan.minSafeKcal);
    expect(plan.restDay.fatG).toBeLessThan(45); // 不再写死 50g
    expect(plan.restDay.carbsG).toBeGreaterThanOrEqual(110);
  });

  it('2. 105kg 肥胖男性应使用去脂/锚定体重算蛋白，并提示高冲击有氧护膝', () => {
    const profile = makeProfile({
      sex: 'male',
      age: 32,
      heightCm: 175,
      weightKg: 105,
      waistCm: 106,
      cardioActivityId: 'run_8',
      cardioMinutesPerWeek: 120,
    });
    const plan = calculateNutritionPlan(profile);

    expect(plan.bmi).toBeGreaterThan(30);
    expect(plan.anchorWeightKg).toBeLessThan(92);
    expect(plan.trainingDay.proteinG).toBeLessThan(185);
    expect(plan.trainingDay.proteinG).toBeGreaterThan(140);
    expect(plan.warnings.some((w) => w.includes('护膝提醒'))).toBe(true);
  });

  it('3. 2024 有氧大体重公式从 50kg 到 140kg 严格单调递增，且扣除 28% 能量代偿', () => {
    const run = getCardioById('run_6');
    const weights = [50, 75, 90, 110, 115, 120, 130, 140];
    const results = weights.map((w) => calcCardioKcal(run.met2024, w, 30, 60));

    for (let i = 1; i < results.length; i++) {
      expect(results[i].grossNetPerHour).toBeGreaterThan(results[i - 1].grossNetPerHour);
      expect(results[i].effectiveNetPerHour).toBeGreaterThan(results[i - 1].effectiveNetPerHour);
    }

    const r70 = calcCardioKcal(run.met2024, 70, 30, 120);
    expect(r70.effectiveNetPerHour).toBe(Math.round(r70.grossNetPerHour * 0.72));
  });

  it('4. 1-2 天力训生成 MED 全身计划，3天可切换，4天生成上下肢2频分化', () => {
    const p1 = generateTrainingPlan(makeProfile({ daysPerWeek: 1 }));
    expect(p1.isMedMode).toBe(true);
    expect(p1.days.length).toBe(1);

    const p2 = generateTrainingPlan(makeProfile({ daysPerWeek: 2, trainingPlace: 'home' }));
    expect(p2.isMedMode).toBe(true);
    expect(p2.days.length).toBe(2);
    expect(p2.place).toBe('home');

    const p3fb = generateTrainingPlan(makeProfile({ daysPerWeek: 3, threeDaySplitPreference: 'full_body' }));
    expect(p3fb.days.length).toBe(3);
    expect(p3fb.splitTitle).toContain('全身');

    const p3ppl = generateTrainingPlan(makeProfile({ daysPerWeek: 3, threeDaySplitPreference: 'ppl' }));
    expect(p3ppl.days.length).toBe(3);
    expect(p3ppl.splitTitle).toContain('推拉腿');

    const p4 = generateTrainingPlan(makeProfile({ daysPerWeek: 4 }));
    expect(p4.days.length).toBe(4);
    expect(p4.splitTitle).toContain('上下肢');
  });

  it('5. 高尿酸/痛风标签应限制蛋白上限至 1.6g/kg 锚定体重且无误导性低嘌呤肉推荐', () => {
    const profile = makeProfile({
      healthTag: 'hyperuricemia',
      weightKg: 82,
    });
    const plan = calculateNutritionPlan(profile);

    expect(plan.proteinPerKgAnchor).toBeLessThanOrEqual(1.6);
    expect(plan.warnings.some((w) => w.includes('同属中高嘌呤'))).toBe(true);

    const tofu = PROTEIN_FOODS.find((f) => f.id === 'firm_tofu');
    const meat = PROTEIN_FOODS.find((f) => f.id === 'cooked_lean_meat');
    expect(tofu?.purineLevel).toBe('low');
    expect(meat?.purineLevel).toBe('moderate');
  });

  it('6. 所有餐次模式与7种作息时段均保证餐次占比之和=100%，且分配克数完全守恒', () => {
    const patterns: MealPattern[] = ['3meals', '4meals', '5meals', 'if168'];
    const times: TrainingTimeSlot[] = [
      'early_morning',
      'late_morning',
      'pre_lunch',
      'post_lunch',
      'pre_dinner',
      'post_dinner',
      'night',
    ];

    for (const mealPattern of patterns) {
      for (const trainingTime of times) {
        const plan = calculateNutritionPlan(makeProfile({ mealPattern, trainingTime }));

        const trCarbPctSum = plan.trainingMeals.reduce((s, m) => s + m.carbPct, 0);
        const trProtPctSum = plan.trainingMeals.reduce((s, m) => s + m.proteinPct, 0);
        const trCarbGSum = plan.trainingMeals.reduce((s, m) => s + m.carbG, 0);
        const trProtGSum = plan.trainingMeals.reduce((s, m) => s + m.proteinG, 0);

        expect(trCarbPctSum).toBe(100);
        expect(trProtPctSum).toBe(100);
        expect(trCarbGSum).toBe(plan.trainingDay.carbsG);
        expect(trProtGSum).toBe(plan.trainingDay.proteinG);

        const rsCarbPctSum = plan.restMeals.reduce((s, m) => s + m.carbPct, 0);
        const rsProtPctSum = plan.restMeals.reduce((s, m) => s + m.proteinPct, 0);
        const rsCarbGSum = plan.restMeals.reduce((s, m) => s + m.carbG, 0);
        const rsProtGSum = plan.restMeals.reduce((s, m) => s + m.proteinG, 0);

        expect(rsCarbPctSum).toBe(100);
        expect(rsProtPctSum).toBe(100);
        expect(rsCarbGSum).toBe(plan.restDay.carbsG);
        expect(rsProtGSum).toBe(plan.restDay.proteinG);
      }
    }
  });

  it('7. 正常 BMI 但腰高比 >= 0.49 的泡芙人应建议身体重组模式', () => {
    const profile = makeProfile({
      sex: 'female',
      heightCm: 162,
      weightKg: 54,
      waistCm: 81, // WHtR = 0.50
      goal: 'cut',
    });
    const plan = calculateNutritionPlan(profile);

    expect(plan.bmiCategory).toBe('正常');
    expect(plan.whtr).toBe(0.5);
    expect(plan.isSkinnyFatSuggested).toBe(true);
    expect(plan.warnings.some((w) => w.includes('身体重组'))).toBe(true);
  });

  it('8. 7日移动均线与2周平台期诊断：有盲点先纠偏；安全空间充足推荐-150kcal；贴近底线推荐加步数', () => {
    const activeHighWeight = makeProfile({
      weightKg: 88,
      activityLevel: 'moderate',
      cardioMinutesPerWeek: 180,
      goal: 'cut',
    });
    const planHigh = calculateNutritionPlan(activeHighWeight);
    const stalledLogs: WeightLog[] = [
      { id: '1', date: '2026-11-01', weightKg: 88.0 },
      { id: '2', date: '2026-11-04', weightKg: 88.2 },
      { id: '3', date: '2026-11-08', weightKg: 87.9 },
      { id: '4', date: '2026-11-12', weightKg: 88.0 },
      { id: '5', date: '2026-11-16', weightKg: 87.9 },
    ];

    const rolling = computeRollingAverage(stalledLogs);
    expect(rolling.length).toBe(5);
    expect(rolling[4].rolling7Avg).toBeCloseTo(87.95, 1);

    const resWithBlind = diagnoseAndCalibrate(stalledLogs, activeHighWeight, planHigh, ['hidden_fat_meat']);
    expect(resWithBlind.status).toBe('fix_execution_first');
    expect(resWithBlind.recommendedKcalDelta).toBe(0);

    const resClean = diagnoseAndCalibrate(stalledLogs, activeHighWeight, planHigh, []);
    expect(resClean.status).toBe('plateau_ready');
    expect(resClean.recommendedKcalDelta).toBe(-150);

    // 贴近 REDs 底线时平台期不盲目扣饮食，而是推荐提高步数
    const nearFloorProfile = makeProfile({ weightKg: 75, activityLevel: 'sedentary', goal: 'cut' });
    const planFloor = calculateNutritionPlan(nearFloorProfile);
    const resFloor = diagnoseAndCalibrate(stalledLogs, nearFloorProfile, planFloor, []);
    expect(resFloor.status).toBe('plateau_ready');
    expect(resFloor.recommendedKcalDelta).toBe(0);
    expect(resFloor.recommendedStepDelta).toBeGreaterThanOrEqual(2500);
  });

  it('9. 方案长图数据摘要生成器覆盖全部预设（含无力训/REDs/高尿酸）且不含无效占位', () => {
    for (const preset of PRESET_PROFILES) {
      const plan = calculateNutritionPlan(preset.profile);
      const training = generateTrainingPlan(preset.profile);
      const summary = buildPlanCardSummary(preset.profile, plan, training);

      expect(summary.kpis.length).toBe(4);
      expect(summary.meals.length).toBeGreaterThanOrEqual(3);
      expect(summary.trainingDaysSummary.length).toBeGreaterThanOrEqual(1);
      expect(summary.shareUrl).toContain('github.io/fit-blueprint');
      const serialized = JSON.stringify(summary);
      expect(serialized).not.toContain('NaN');
      expect(serialized).not.toContain('undefined');
    }
  });
});
