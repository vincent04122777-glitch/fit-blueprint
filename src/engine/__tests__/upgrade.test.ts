import { describe, expect, it } from 'vitest';
import { EXERCISE_CATALOG, searchExerciseCatalog } from '../../data/exerciseCatalog';
import {
  FOOD_CATALOG,
  getFoodMealSwapRoles,
  searchFoodCatalog,
} from '../../data/foodCatalog';
import { PRESET_PROFILES } from '../../data/knowledge';
import {
  STORAGE_OFF_CACHE_KEY,
  parseOpenFoodFactsResponse,
  isValidBarcode,
} from '../../utils/openFoodFacts';
import {
  buildBackupPayloadV2,
  parseAndSanitizeBackup,
} from '../../utils/storage';
import { getPurineMeta } from '../../utils/uiText';
import { buildPlanCardSummary } from '../exportCard';
import { CARB_FOODS, PROTEIN_FOODS } from '../foods';
import { calculateNutritionPlan } from '../nutrition';
import {
  calcExerciseStrengthBurn,
  inferExerciseTier,
  parseRepsToEffectiveCount,
  summarizeCustomTrainingPlan,
} from '../strengthBurn';
import { generateTrainingPlan } from '../training';
import { CustomTrainingPlanState, CustomWorkoutExercise } from '../types';

describe('FitBlueprint 路线 1 升级验证', () => {
  it('1. 权威食物库规模在 150-250、ID 唯一、保留全部 20 个旧 ID 与 20 条指定精确值', () => {
    expect(FOOD_CATALOG.length).toBeGreaterThanOrEqual(150);
    expect(FOOD_CATALOG.length).toBeLessThanOrEqual(250);

    const ids = new Set(FOOD_CATALOG.map((f) => f.id));
    expect(ids.size).toBe(FOOD_CATALOG.length);

    for (const old of [...CARB_FOODS, ...PROTEIN_FOODS]) {
      expect(ids.has(old.id), `缺少旧版食材 ID: ${old.id}`).toBe(true);
    }

    const expectedExact: [string, number, number, number, number][] = [
      ['brown_rice_cooked', 123, 25.6, 2.7, 1.0],
      ['quinoa_cooked', 120, 21.3, 4.4, 1.9],
      ['buckwheat_dry', 343, 72.0, 13.0, 3.4],
      ['millet_dry', 362, 77.0, 9.7, 1.7],
      ['chickpea_cooked', 164, 27.4, 8.9, 2.6],
      ['chicken_breast_raw', 110, 0, 23.1, 1.2],
      ['chicken_breast_cooked', 165, 0, 31.0, 3.6],
      ['chicken_thigh_cooked', 179, 0, 24.8, 8.2],
      ['beef_shank_raw', 130, 0, 21.4, 4.8],
      ['pork_tenderloin_raw', 123, 0, 21.8, 3.5],
      ['shrimp_cooked', 99, 0, 24.0, 0.3],
      ['cod_raw', 82, 0, 17.8, 0.7],
      ['tuna_canned_water', 116, 0, 25.5, 2.6],
      ['salmon_raw', 208, 0, 20.4, 13.4],
      ['egg_white_pure', 52, 0.7, 10.9, 0.2],
      ['greek_yogurt_nonfat', 59, 3.6, 10.2, 0.7],
      ['edamame_cooked', 121, 8.9, 11.9, 5.2],
      ['avocado', 160, 8.5, 2.0, 14.7],
      ['almonds_raw', 579, 21.6, 21.2, 49.9],
      ['broccoli_raw', 34, 6.6, 2.8, 0.4],
    ];

    for (const [id, kcal, c, p, f] of expectedExact) {
      const item = FOOD_CATALOG.find((x) => x.id === id);
      expect(item, `缺少精确食材: ${id}`).toBeDefined();
      expect(item?.kcal).toBe(kcal);
      expect(item?.carbs).toBe(c);
      expect(item?.protein).toBe(p);
      expect(item?.fat).toBe(f);
      expect(item?.isApprox).not.toBe(true);
    }

    // 别名检索与三档嘌呤标签
    expect(searchFoodCatalog('chicken breast', FOOD_CATALOG).some((f) => f.id === 'chicken_breast_raw')).toBe(true);
    expect(searchFoodCatalog('鸡脯', FOOD_CATALOG).some((f) => f.id === 'chicken_breast_raw')).toBe(true);
    expect(FOOD_CATALOG.some((f) => f.purineLevel === 'high')).toBe(true);
    expect(getPurineMeta('low').label).toBe('低嘌呤');
    expect(getPurineMeta('moderate').label).toBe('中高嘌呤');
    expect(getPurineMeta('high').label).toBe('高嘌呤');
  });

  it('2. 自定义食物自动入池阈值防止高脂/复合食材反推出荒谬克重', () => {
    const avocado = FOOD_CATALOG.find((f) => f.id === 'avocado')!;
    expect(getFoodMealSwapRoles(avocado)).toEqual({ canSwapCarb: false, canSwapProtein: false });

    const chips = FOOD_CATALOG.find((f) => f.id === 'potato_chips')!;
    expect(getFoodMealSwapRoles(chips)).toEqual({ canSwapCarb: false, canSwapProtein: false });

    const tomatoEgg = FOOD_CATALOG.find((f) => f.id === 'stirfry_tomato_egg')!;
    expect(getFoodMealSwapRoles(tomatoEgg)).toEqual({ canSwapCarb: false, canSwapProtein: false });

    const chicken = FOOD_CATALOG.find((f) => f.id === 'chicken_breast_raw')!;
    expect(getFoodMealSwapRoles(chicken)).toEqual({ canSwapCarb: false, canSwapProtein: true });

    const brownRice = FOOD_CATALOG.find((f) => f.id === 'brown_rice_cooked')!;
    expect(getFoodMealSwapRoles(brownRice)).toEqual({ canSwapCarb: true, canSwapProtein: false });
  });

  it('3. Open Food Facts 条码校验、优先级（kcal > kj/4.184 > 4-4-9）、跳过 energy_100g 与 HTTP 200 未命中', () => {
    expect(isValidBarcode('3017620422003')).toBe(true);
    expect(isValidBarcode('12345678')).toBe(true);
    expect(isValidBarcode('12345')).toBe(false);

    // 查无此物即使 HTTP 200 返回 status: 0 也应判 not_found
    const miss = parseOpenFoodFactsResponse('6900000000001', { status: 0 });
    expect(miss.status).toBe('not_found');

    // energy-kcal_100g 优先
    const r1 = parseOpenFoodFactsResponse('3017620422003', {
      status: 1,
      product: {
        product_name_zh: '测试能量棒',
        nutriments: {
          'energy-kcal_100g': 400,
          'energy-kj_100g': 2000,
          energy_100g: 9999,
          carbohydrates_100g: 50,
          proteins_100g: 20,
          fat_100g: 10,
        },
      },
    });
    expect(r1.status).toBe('found');
    if (r1.status === 'found') {
      expect(r1.kcal).toBe(400);
      expect(r1.kcalSource).toBe('kcal_100g');
    }

    // 缺 kcal 时使用 kj / 4.184，忽略 energy_100g
    const r2 = parseOpenFoodFactsResponse('6901234567890', {
      status: 1,
      product: {
        product_name: 'Oat Milk',
        nutriments: {
          'energy-kj_100g': 418.4,
          energy_100g: 9999,
          carbohydrates_100g: 10,
          proteins_100g: 3,
          fat_100g: 2,
        },
      },
    });
    expect(r2.status).toBe('found');
    if (r2.status === 'found') {
      expect(r2.kcal).toBe(100);
      expect(r2.kcalSource).toBe('kj_converted');
    }

    // 均缺失时跳过歧义 energy_100g，按 4-4-9 补算，负值/NaN 安全钳制
    const r3 = parseOpenFoodFactsResponse('6901234567891', {
      status: 1,
      product: {
        product_name: 'Test Snack',
        nutriments: {
          energy_100g: 8888,
          carbohydrates_100g: 20,
          proteins_100g: 10,
          fat_100g: -5,
        },
      },
    });
    expect(r3.status).toBe('found');
    if (r3.status === 'found') {
      expect(r3.fat).toBe(0);
      expect(r3.kcal).toBe(20 * 4 + 10 * 4);
      expect(r3.kcalSource).toBe('atwater_estimated');
    }
  });

  it('4. 双语动作库规模 80-120 + inferExerciseTier 全优先级防误判规则', () => {
    expect(EXERCISE_CATALOG.length).toBeGreaterThanOrEqual(80);
    expect(EXERCISE_CATALOG.length).toBeLessThanOrEqual(120);
    const ids = new Set(EXERCISE_CATALOG.map((e) => e.id));
    expect(ids.size).toBe(EXERCISE_CATALOG.length);

    expect(searchExerciseCatalog('RDL').length).toBeGreaterThan(0);
    expect(searchExerciseCatalog('Leg Press').length).toBeGreaterThan(0);

    expect(inferExerciseTier('哈克深蹲')).toMatchObject({ tier: 'lower_machine', matched: true });
    expect(inferExerciseTier('单腿臀桥')).toMatchObject({ tier: 'lower_machine', matched: true });
    expect(inferExerciseTier('Glute Bridge')).toMatchObject({ tier: 'lower_machine', matched: true });
    expect(inferExerciseTier('平板哑铃卧推')).toMatchObject({ tier: 'upper_compound', matched: true });
    expect(inferExerciseTier('平板支撑')).toMatchObject({ tier: 'core_bodyweight', matched: true });
    expect(inferExerciseTier('双杠窄距臂屈伸')).toMatchObject({ tier: 'upper_compound', matched: true });
    expect(inferExerciseTier('绳索过头臂屈伸')).toMatchObject({ tier: 'isolation', matched: true });
    expect(inferExerciseTier('龙门架夹胸')).toMatchObject({ tier: 'isolation', matched: true });
    expect(inferExerciseTier('壶铃摇摆')).toMatchObject({ tier: 'metabolic_circuit', matched: true });
    expect(inferExerciseTier('RDL')).toMatchObject({ tier: 'lower_compound', matched: true });
    expect(inferExerciseTier('未知自创神秘动作XYZ')).toMatchObject({ tier: 'upper_compound', matched: false });
  });

  it('5. 力量耗能数学、空课表防 NaN 与 TDEE 同步不重复乘 0.72', () => {
    expect(parseRepsToEffectiveCount('8-12')).toBe(10);
    expect(parseRepsToEffectiveCount('8–12')).toBe(10);
    expect(parseRepsToEffectiveCount('60秒', true)).toBe(20);
    expect(parseRepsToEffectiveCount('180秒', true)).toBe(25); // 限幅上限
    expect(parseRepsToEffectiveCount('5秒', true)).toBe(6); // 限幅下限

    const sampleEx: CustomWorkoutExercise = {
      id: 't1',
      name: '杠铃深蹲',
      muscleGroup: '腿臀',
      sets: 4,
      reps: '8-12',
      weightKg: 80,
      restSec: 150,
      intensity: 'standard',
      metabolicTier: 'lower_compound',
      tierSource: 'catalog',
    };
    const b70 = calcExerciseStrengthBurn(sampleEx, 70, 28);
    expect(b70.grossNetKcal).toBe(60); // 15 * 1 * 1 * 1 * 1 * 4
    expect(b70.effectiveNetKcal).toBe(Math.round(60 * 0.72));
    expect(b70.volumeKg).toBe(4 * 10 * 80);

    const b65yo = calcExerciseStrengthBurn(sampleEx, 70, 65);
    expect(b65yo.grossNetKcal).toBe(Math.round(60 * 0.92));

    const emptyPlan: CustomTrainingPlanState = {
      enabled: true,
      splitTitle: '空课表',
      splitSummary: '',
      days: [{ id: 'd1', dayTitle: 'Day 1', subtitle: '', exercises: [] }],
      updatedAt: new Date().toISOString(),
    };
    const emptySummary = summarizeCustomTrainingPlan(emptyPlan, 70, 28);
    expect(emptySummary.activeDayCount).toBe(0);
    expect(emptySummary.avgEffectivePerSession).toBe(0);
    expect(Number.isNaN(emptySummary.avgEffectivePerSession)).toBe(false);

    // 传入 180 kcal 净值，严禁再次乘以 0.72；并验证力训日/休息日严格隔离
    const profile = PRESET_PROFILES[0].profile;
    const basePlan = calculateNutritionPlan(profile);
    const synced130 = calculateNutritionPlan(profile, {
      customStrengthSessionEffectiveKcal: 130,
      customStrengthWeeklyDays: 3,
    });
    expect(synced130.strengthKcalSource).toBe('custom');
    expect(synced130.strengthKcalPerSession).toBe(130);
    expect(synced130.tdeeTraining).toBe(
      basePlan.sedentaryTdee + 130 + basePlan.dailyCardioEffectiveKcal
    );
    expect(synced130.tdeeRest).toBe(basePlan.tdeeRest);
    expect(synced130.targetRestKcal).toBe(basePlan.targetRestKcal);

    const synced = calculateNutritionPlan(profile, {
      customStrengthSessionEffectiveKcal: 180,
      customStrengthWeeklyDays: 4,
    });
    expect(synced.strengthKcalSource).toBe('custom');
    expect(synced.strengthKcalPerSession).toBe(180);
    expect(synced.hasStrengthTraining).toBe(true);
    expect(synced.dailyStrengthKcalAvg).toBe(Math.round((180 * 4) / 7));

    const noStrengthSynced = calculateNutritionPlan(
      { ...profile, trainingPlace: 'none', daysPerWeek: 0 },
      { customStrengthSessionEffectiveKcal: 0, customStrengthWeeklyDays: 0 }
    );
    expect(noStrengthSynced.hasStrengthTraining).toBe(false);
  });

  it('6. JSON v1 -> v2 向后兼容清洗与 Canvas 长图截断 / REDs 行去重影标记', () => {
    const profile = PRESET_PROFILES[0].profile;
    const v1Raw = {
      exportedAt: '2026-01-01T00:00:00.000Z',
      version: 1,
      profile,
      logs: PRESET_PROFILES[0].sampleLogs,
    };
    const parsedV1 = parseAndSanitizeBackup(v1Raw);
    expect(parsedV1).not.toBeNull();
    expect(parsedV1?.sourceVersion).toBe(1);
    expect(parsedV1?.customFoods).toEqual([]);
    expect(parsedV1?.foodDiary).toEqual([]);
    expect(parsedV1?.customTrainingPlan).toBeNull();
    expect(parsedV1?.syncCustomStrengthToTdee).toBe(false);

    const payloadV2 = buildBackupPayloadV2({
      profile,
      logs: PRESET_PROFILES[0].sampleLogs,
      customFoods: [],
      foodDiary: [],
      customTrainingPlan: null,
      trainingLogs: [],
      trainingCheckins: {},
      syncCustomStrengthToTdee: false,
    });
    expect(payloadV2.version).toBe(2);
    expect(Object.keys(payloadV2).join(',')).not.toContain(STORAGE_OFF_CACHE_KEY);

    // 验证长图超过 6 个训练日会截断且 REDs 行标记 isRedsFloor
    const plan = calculateNutritionPlan(profile);
    const sys = generateTrainingPlan(profile);
    const hugeTraining = {
      ...sys,
      days: Array.from({ length: 8 }, (_, idx) => ({
        id: `d_${idx}`,
        dayTitle: `Day ${idx + 1}`,
        subtitle: '测试',
        estimatedMinutes: 45,
        exercises: Array.from({ length: 6 }, (__, j) => ({
          id: `e_${j}`,
          name: `超长名称测试动作用于检验Canvas长图摘要截断规则第${j + 1}项`,
          muscleGroup: '腿臀',
          jointAction: '髋伸',
          sets: 3,
          reps: '10',
          rir: '1',
          restSec: 90,
          alternatives: [],
        })),
      })),
    };
    const card = buildPlanCardSummary(profile, plan, hugeTraining);
    expect(card.trainingDaysSummary.length).toBe(7); // 6 天 + 1 条其余提示
    expect(card.trainingDaysSummary[6]).toContain('其余 2 个训练日');
    expect(card.metabolismRows[card.metabolismRows.length - 1].isRedsFloor).toBe(true);
    expect(card.metabolismRows.filter((r) => r.isRedsFloor).length).toBe(1);
  });
});
