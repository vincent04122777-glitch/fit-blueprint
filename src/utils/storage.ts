import { PRESET_PROFILES } from '../data/knowledge';
import { CARDIO_ACTIVITIES } from '../engine/cardio';
import {
  CustomFoodItem,
  CustomTrainingPlanState,
  CustomWorkoutDay,
  CustomWorkoutExercise,
  DiaryMealTag,
  ExerciseIntensity,
  ExerciseMetabolicTier,
  ExerciseTierSource,
  FoodCategory,
  FoodDiaryEntry,
  FoodSourceTag,
  PurineLevel,
  TrainingCheckinsMap,
  TrainingSessionLog,
  UserProfile,
  WeightLog,
} from '../engine/types';
import { STORAGE_OFF_CACHE_KEY } from './openFoodFacts';

export const STORAGE_PROFILE_KEY = 'fitblueprint_profile_v1';
export const STORAGE_LOGS_KEY = 'fitblueprint_logs_v1';
export const STORAGE_CUSTOM_FOODS_KEY = 'fitblueprint_custom_foods_v1';
export const STORAGE_FOOD_DIARY_KEY = 'fitblueprint_food_diary_v1';
export const STORAGE_CUSTOM_TRAINING_KEY = 'fitblueprint_custom_training_v1';
export const STORAGE_TRAINING_LOGS_KEY = 'fitblueprint_training_logs_v1';
export const STORAGE_TRAINING_CHECKINS_KEY = 'fitblueprint_training_checkins_v1';
export const STORAGE_SYNC_STRENGTH_TDEE_KEY = 'fitblueprint_sync_strength_tdee_v1';

const VALID_GOALS = new Set(['cut', 'recomp', 'bulk']);
const VALID_ACTIVITIES = new Set(['sedentary', 'light', 'moderate', 'active']);
const VALID_PLACES = new Set(['gym', 'home', 'none']);
const VALID_EXPERIENCES = new Set(['novice', 'intermediate', 'advanced']);
const VALID_TIMES = new Set([
  'early_morning',
  'late_morning',
  'pre_lunch',
  'post_lunch',
  'pre_dinner',
  'post_dinner',
  'night',
  'none',
]);
const VALID_PATTERNS = new Set(['3meals', '4meals', '5meals', 'if168']);
const VALID_FOCUSES = new Set(['balanced', 'glutes_legs', 'upper_v', 'minimal_preserve']);
const VALID_HEALTH_TAGS = new Set(['normal', 'insulin_resistance', 'hyperuricemia']);
const VALID_CARDIO_IDS = new Set(CARDIO_ACTIVITIES.map((c) => c.id));

const VALID_FOOD_CATEGORIES = new Set<FoodCategory>([
  'staple_carb',
  'protein',
  'dairy_egg_soy',
  'veg_fruit',
  'fat_nut',
  'seasoning_snack',
  'takeout_combo',
]);
const VALID_PURINE = new Set<PurineLevel>(['low', 'moderate', 'high']);
const VALID_FOOD_SOURCES = new Set<FoodSourceTag>([
  '《中国食物成分表》',
  'USDA',
  '复合外食估算参考',
  'Open Food Facts 众包核对',
  '用户自定义',
]);
const VALID_MEAL_TAGS = new Set<DiaryMealTag>(['早餐', '午餐', '晚餐', '加餐']);

const VALID_TIERS = new Set<ExerciseMetabolicTier>([
  'metabolic_circuit',
  'lower_machine',
  'lower_compound',
  'core_bodyweight',
  'isolation',
  'upper_compound',
]);
const VALID_INTENSITIES = new Set<ExerciseIntensity>(['light', 'standard', 'vigorous']);
const VALID_TIER_SOURCES = new Set<ExerciseTierSource>(['catalog', 'keyword', 'fallback', 'manual']);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || Number.isNaN(val) || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function sanitizeProfile(raw: unknown): UserProfile {
  const base = PRESET_PROFILES[0].profile;
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;

  const waistRaw = r.waistCm;
  const waistCm =
    typeof waistRaw === 'number' && Number.isFinite(waistRaw) && waistRaw >= 40 && waistRaw <= 180
      ? Number(waistRaw.toFixed(1))
      : undefined;

  return {
    name: typeof r.name === 'string' ? r.name.slice(0, 40) : base.name,
    sex: r.sex === 'female' || r.sex === 'male' ? r.sex : base.sex,
    age: Math.round(clampNumber(r.age, 16, 85, base.age)),
    heightCm: Math.round(clampNumber(r.heightCm, 135, 220, base.heightCm)),
    weightKg: Number(clampNumber(r.weightKg, 35, 220, base.weightKg).toFixed(1)),
    waistCm,
    goal: VALID_GOALS.has(String(r.goal)) ? (r.goal as UserProfile['goal']) : base.goal,
    activityLevel: VALID_ACTIVITIES.has(String(r.activityLevel))
      ? (r.activityLevel as UserProfile['activityLevel'])
      : base.activityLevel,
    trainingPlace: VALID_PLACES.has(String(r.trainingPlace))
      ? (r.trainingPlace as UserProfile['trainingPlace'])
      : base.trainingPlace,
    experience: VALID_EXPERIENCES.has(String(r.experience))
      ? (r.experience as UserProfile['experience'])
      : base.experience,
    daysPerWeek: Math.round(clampNumber(r.daysPerWeek, 0, 6, base.daysPerWeek)),
    trainingTime: VALID_TIMES.has(String(r.trainingTime))
      ? (r.trainingTime as UserProfile['trainingTime'])
      : base.trainingTime,
    mealPattern: VALID_PATTERNS.has(String(r.mealPattern))
      ? (r.mealPattern as UserProfile['mealPattern'])
      : base.mealPattern,
    focus: VALID_FOCUSES.has(String(r.focus)) ? (r.focus as UserProfile['focus']) : base.focus,
    healthTag: VALID_HEALTH_TAGS.has(String(r.healthTag))
      ? (r.healthTag as UserProfile['healthTag'])
      : base.healthTag,
    simpleEstimateMode:
      typeof r.simpleEstimateMode === 'boolean' ? r.simpleEstimateMode : base.simpleEstimateMode,
    cardioActivityId: VALID_CARDIO_IDS.has(String(r.cardioActivityId))
      ? String(r.cardioActivityId)
      : base.cardioActivityId,
    cardioMinutesPerWeek: Math.round(
      clampNumber(r.cardioMinutesPerWeek, 0, 840, base.cardioMinutesPerWeek)
    ),
    calorieAdjustmentKcal: Math.round(
      clampNumber(r.calorieAdjustmentKcal, -600, 600, base.calorieAdjustmentKcal)
    ),
    threeDaySplitPreference:
      r.threeDaySplitPreference === 'ppl' || r.threeDaySplitPreference === 'full_body'
        ? r.threeDaySplitPreference
        : base.threeDaySplitPreference,
  };
}

export function sanitizeLogs(raw: unknown): WeightLog[] {
  if (!Array.isArray(raw)) return PRESET_PROFILES[0].sampleLogs;
  const cleaned: WeightLog[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.date !== 'string' || !DATE_RE.test(rec.date)) continue;
    if (typeof rec.weightKg !== 'number' || !Number.isFinite(rec.weightKg)) continue;
    if (rec.weightKg < 30 || rec.weightKg > 250) continue;
    const waistCm =
      typeof rec.waistCm === 'number' &&
      Number.isFinite(rec.waistCm) &&
      rec.waistCm >= 40 &&
      rec.waistCm <= 180
        ? Number(rec.waistCm.toFixed(1))
        : undefined;
    cleaned.push({
      id: typeof rec.id === 'string' && rec.id ? rec.id : `log_${cleaned.length}_${rec.date}`,
      date: rec.date,
      weightKg: Number(rec.weightKg.toFixed(2)),
      waistCm,
      note: typeof rec.note === 'string' ? rec.note.slice(0, 80) : undefined,
    });
  }
  return cleaned;
}

export function sanitizeCustomFoods(raw: unknown): CustomFoodItem[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: CustomFoodItem[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const name = typeof r.name === 'string' ? r.name.trim().slice(0, 60) : '';
    if (!name) continue;
    const id =
      typeof r.id === 'string' && r.id.trim()
        ? r.id.trim().slice(0, 80)
        : `custom_food_${cleaned.length}_${Date.now()}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const basis = r.basis === 'perUnit' ? 'perUnit' : 'per100g';
    const category = VALID_FOOD_CATEGORIES.has(r.category as FoodCategory)
      ? (r.category as FoodCategory)
      : 'takeout_combo';
    const unitGrams =
      typeof r.unitGrams === 'number' && Number.isFinite(r.unitGrams) && r.unitGrams > 0
        ? Math.min(2000, round1(r.unitGrams))
        : undefined;

    const carbs = round1(clampNumber(r.carbs, 0, 500, 0));
    const protein = round1(clampNumber(r.protein, 0, 500, 0));
    const fat = round1(clampNumber(r.fat, 0, 500, 0));
    const defaultKcal = Math.round(carbs * 4 + protein * 4 + fat * 9);
    const kcal = Math.round(clampNumber(r.kcal, 0, 5000, defaultKcal));

    cleaned.push({
      id,
      name,
      aliases: Array.isArray(r.aliases)
        ? r.aliases
            .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
            .map((x) => x.trim().slice(0, 30))
            .slice(0, 12)
        : [],
      category,
      basis,
      unitLabel:
        typeof r.unitLabel === 'string' && r.unitLabel.trim()
          ? r.unitLabel.trim().slice(0, 24)
          : basis === 'perUnit'
          ? '份'
          : '100g',
      unitGrams,
      kcal,
      carbs,
      protein,
      fat,
      stateLabel:
        r.stateLabel === '生重' ||
        r.stateLabel === '熟重' ||
        r.stateLabel === '干重' ||
        r.stateLabel === '即食' ||
        r.stateLabel === '液体'
          ? r.stateLabel
          : '即食',
      satiety: r.satiety === '高' || r.satiety === '中' || r.satiety === '低' ? r.satiety : '中',
      gi: r.gi === '低' || r.gi === '中' || r.gi === '高' ? r.gi : '中',
      purineLevel: VALID_PURINE.has(r.purineLevel as PurineLevel)
        ? (r.purineLevel as PurineLevel)
        : 'low',
      insulinFriendly: Boolean(r.insulinFriendly),
      sourceTag: VALID_FOOD_SOURCES.has(r.sourceTag as FoodSourceTag)
        ? (r.sourceTag as FoodSourceTag)
        : '用户自定义',
      isApprox: typeof r.isApprox === 'boolean' ? r.isApprox : undefined,
      rawCookNote: typeof r.rawCookNote === 'string' ? r.rawCookNote.slice(0, 120) : undefined,
      fatNote: typeof r.fatNote === 'string' ? r.fatNote.slice(0, 80) : undefined,
      barcode:
        typeof r.barcode === 'string' && /^\d{8,14}$/.test(r.barcode.replace(/\D/g, ''))
          ? r.barcode.replace(/\D/g, '')
          : undefined,
      isCustom: true,
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
      updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString(),
    });
  }
  return cleaned;
}

export function sanitizeFoodDiary(raw: unknown): FoodDiaryEntry[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: FoodDiaryEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    if (typeof r.date !== 'string' || !DATE_RE.test(r.date)) continue;
    const foodName = typeof r.foodName === 'string' ? r.foodName.trim().slice(0, 60) : '';
    if (!foodName) continue;
    const amount = clampNumber(r.amount, 0.01, 5000, 0);
    if (amount <= 0) continue;

    cleaned.push({
      id: typeof r.id === 'string' && r.id ? r.id : `diary_${cleaned.length}_${r.date}`,
      date: r.date,
      foodId: typeof r.foodId === 'string' ? r.foodId.slice(0, 80) : 'unknown',
      foodName,
      basis: r.basis === 'perUnit' ? 'perUnit' : 'per100g',
      unitLabel: typeof r.unitLabel === 'string' && r.unitLabel ? r.unitLabel.slice(0, 24) : 'g',
      amount: round1(amount),
      kcal: Math.round(clampNumber(r.kcal, 0, 10000, 0)),
      carbs: round1(clampNumber(r.carbs, 0, 1000, 0)),
      protein: round1(clampNumber(r.protein, 0, 1000, 0)),
      fat: round1(clampNumber(r.fat, 0, 1000, 0)),
      mealTag: VALID_MEAL_TAGS.has(r.mealTag as DiaryMealTag)
        ? (r.mealTag as DiaryMealTag)
        : undefined,
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
    });
  }
  return cleaned;
}

export function sanitizeCustomTrainingPlan(raw: unknown): CustomTrainingPlanState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.days)) return null;

  const days: CustomWorkoutDay[] = [];
  for (let dIdx = 0; dIdx < r.days.length && dIdx < 10; dIdx += 1) {
    const dRaw = r.days[dIdx];
    if (!dRaw || typeof dRaw !== 'object') continue;
    const d = dRaw as Record<string, unknown>;
    const exList: CustomWorkoutExercise[] = [];
    if (Array.isArray(d.exercises)) {
      for (let eIdx = 0; eIdx < d.exercises.length && eIdx < 30; eIdx += 1) {
        const eRaw = d.exercises[eIdx];
        if (!eRaw || typeof eRaw !== 'object') continue;
        const e = eRaw as Record<string, unknown>;
        const name = typeof e.name === 'string' ? e.name.trim().slice(0, 60) : '';
        if (!name) continue;
        exList.push({
          id: typeof e.id === 'string' && e.id ? e.id.slice(0, 80) : `ex_${dIdx}_${eIdx}`,
          catalogId: typeof e.catalogId === 'string' ? e.catalogId.slice(0, 60) : undefined,
          name,
          muscleGroup:
            typeof e.muscleGroup === 'string' && e.muscleGroup.trim()
              ? e.muscleGroup.trim().slice(0, 40)
              : '综合肌群',
          jointAction: typeof e.jointAction === 'string' ? e.jointAction.slice(0, 40) : undefined,
          sets: Math.round(clampNumber(e.sets, 1, 20, 3)),
          reps:
            typeof e.reps === 'string' && e.reps.trim() ? e.reps.trim().slice(0, 20) : '8–12',
          weightKg: round1(clampNumber(e.weightKg, 0, 500, 0)),
          restSec: Math.round(clampNumber(e.restSec, 15, 600, 90)),
          intensity: VALID_INTENSITIES.has(e.intensity as ExerciseIntensity)
            ? (e.intensity as ExerciseIntensity)
            : 'standard',
          metabolicTier: VALID_TIERS.has(e.metabolicTier as ExerciseMetabolicTier)
            ? (e.metabolicTier as ExerciseMetabolicTier)
            : 'upper_compound',
          tierSource: VALID_TIER_SOURCES.has(e.tierSource as ExerciseTierSource)
            ? (e.tierSource as ExerciseTierSource)
            : 'manual',
          matchedKeyword:
            typeof e.matchedKeyword === 'string' ? e.matchedKeyword.slice(0, 30) : undefined,
          isTimeBased: Boolean(e.isTimeBased),
          stretchHighlight:
            typeof e.stretchHighlight === 'string' ? e.stretchHighlight.slice(0, 100) : undefined,
          safetyNote: typeof e.safetyNote === 'string' ? e.safetyNote.slice(0, 100) : undefined,
          alternatives: Array.isArray(e.alternatives)
            ? e.alternatives.filter((x): x is string => typeof x === 'string').slice(0, 6)
            : undefined,
        });
      }
    }

    days.push({
      id: typeof d.id === 'string' && d.id ? d.id.slice(0, 60) : `day_${dIdx}`,
      dayTitle:
        typeof d.dayTitle === 'string' && d.dayTitle.trim()
          ? d.dayTitle.trim().slice(0, 50)
          : `Day ${dIdx + 1}`,
      subtitle: typeof d.subtitle === 'string' ? d.subtitle.trim().slice(0, 80) : '',
      exercises: exList,
    });
  }

  return {
    enabled: Boolean(r.enabled),
    splitTitle:
      typeof r.splitTitle === 'string' && r.splitTitle.trim()
        ? r.splitTitle.trim().slice(0, 60)
        : '自定义训练计划',
    splitSummary:
      typeof r.splitSummary === 'string'
        ? r.splitSummary.trim().slice(0, 120)
        : '按个人设备与偏好自由编排的抗阻训练计划',
    days,
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString(),
  };
}

export function sanitizeTrainingLogs(raw: unknown): TrainingSessionLog[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: TrainingSessionLog[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    if (typeof r.date !== 'string' || !DATE_RE.test(r.date)) continue;
    const dayTitle = typeof r.dayTitle === 'string' ? r.dayTitle.trim().slice(0, 60) : '自定义训练';
    const snapshots = Array.isArray(r.exercisesSnapshot)
      ? r.exercisesSnapshot
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .slice(0, 30)
          .map((s) => ({
            name: typeof s.name === 'string' ? s.name.slice(0, 60) : '未命名动作',
            sets: Math.round(clampNumber(s.sets, 1, 20, 3)),
            reps: typeof s.reps === 'string' ? s.reps.slice(0, 20) : '10',
            weightKg: round1(clampNumber(s.weightKg, 0, 500, 0)),
            grossNetKcal: Math.round(clampNumber(s.grossNetKcal, 0, 3000, 0)),
            effectiveNetKcal: Math.round(clampNumber(s.effectiveNetKcal, 0, 3000, 0)),
          }))
      : [];

    cleaned.push({
      id: typeof r.id === 'string' && r.id ? r.id : `tlog_${cleaned.length}_${r.date}`,
      date: r.date,
      dayId: typeof r.dayId === 'string' ? r.dayId.slice(0, 60) : 'custom',
      dayTitle,
      completedExercises: Math.round(clampNumber(r.completedExercises, 0, 50, snapshots.length)),
      totalSets: Math.round(clampNumber(r.totalSets, 0, 300, 0)),
      totalVolumeKg: Math.round(clampNumber(r.totalVolumeKg, 0, 500000, 0)),
      estimatedMinutes: Math.round(clampNumber(r.estimatedMinutes, 0, 600, 0)),
      grossNetKcal: Math.round(clampNumber(r.grossNetKcal, 0, 5000, 0)),
      effectiveNetKcal: Math.round(clampNumber(r.effectiveNetKcal, 0, 5000, 0)),
      exercisesSnapshot: snapshots,
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
    });
  }
  return cleaned;
}

export function sanitizeTrainingCheckins(raw: unknown): TrainingCheckinsMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: TrainingCheckinsMap = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(val)) continue;
    out[key.slice(0, 80)] = val
      .filter((x): x is string => typeof x === 'string' && x.length > 0)
      .slice(0, 60);
  }
  return out;
}

export interface BackupPayloadV2 {
  exportedAt: string;
  version: 2;
  profile: UserProfile;
  logs: WeightLog[];
  customFoods: CustomFoodItem[];
  foodDiary: FoodDiaryEntry[];
  customTrainingPlan: CustomTrainingPlanState | null;
  trainingLogs: TrainingSessionLog[];
  trainingCheckins: TrainingCheckinsMap;
  syncCustomStrengthToTdee: boolean;
}

export interface ParsedBackupResult {
  profile: UserProfile;
  logs: WeightLog[] | null;
  customFoods: CustomFoodItem[];
  foodDiary: FoodDiaryEntry[];
  customTrainingPlan: CustomTrainingPlanState | null;
  trainingLogs: TrainingSessionLog[];
  trainingCheckins: TrainingCheckinsMap;
  syncCustomStrengthToTdee: boolean;
  sourceVersion: 1 | 2;
}

export function buildBackupPayloadV2(state: {
  profile: UserProfile;
  logs: WeightLog[];
  customFoods: CustomFoodItem[];
  foodDiary: FoodDiaryEntry[];
  customTrainingPlan: CustomTrainingPlanState | null;
  trainingLogs: TrainingSessionLog[];
  trainingCheckins: TrainingCheckinsMap;
  syncCustomStrengthToTdee: boolean;
}): BackupPayloadV2 {
  // 注意：刻意不导出 fitblueprint_off_cache_v1 条码缓存，保持备份精简干净
  return {
    exportedAt: new Date().toISOString(),
    version: 2,
    profile: state.profile,
    logs: state.logs,
    customFoods: state.customFoods,
    foodDiary: state.foodDiary,
    customTrainingPlan: state.customTrainingPlan,
    trainingLogs: state.trainingLogs,
    trainingCheckins: state.trainingCheckins,
    syncCustomStrengthToTdee: state.syncCustomStrengthToTdee,
  };
}

/**
 * 解析并清洗 v1 或 v2 JSON 备份；缺失的新字段自动补默认值，绝不抛异常。
 */
export function parseAndSanitizeBackup(rawJson: unknown): ParsedBackupResult | null {
  if (!rawJson || typeof rawJson !== 'object') return null;
  const data = rawJson as Record<string, unknown>;
  if (!data.profile || typeof data.profile !== 'object') return null;

  const isV2 = data.version === 2;
  return {
    profile: sanitizeProfile(data.profile),
    logs: Array.isArray(data.logs) ? sanitizeLogs(data.logs) : null,
    customFoods: sanitizeCustomFoods(data.customFoods),
    foodDiary: sanitizeFoodDiary(data.foodDiary),
    customTrainingPlan: sanitizeCustomTrainingPlan(data.customTrainingPlan),
    trainingLogs: sanitizeTrainingLogs(data.trainingLogs),
    trainingCheckins: sanitizeTrainingCheckins(data.trainingCheckins),
    syncCustomStrengthToTdee: Boolean(data.syncCustomStrengthToTdee),
    sourceVersion: isV2 ? 2 : 1,
  };
}

export function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorageJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 忽略配额限制或无痕模式禁用错误
  }
}

export function clearAllFitBlueprintStorage(): void {
  const keys = [
    STORAGE_PROFILE_KEY,
    STORAGE_LOGS_KEY,
    STORAGE_CUSTOM_FOODS_KEY,
    STORAGE_FOOD_DIARY_KEY,
    STORAGE_CUSTOM_TRAINING_KEY,
    STORAGE_TRAINING_LOGS_KEY,
    STORAGE_TRAINING_CHECKINS_KEY,
    STORAGE_SYNC_STRENGTH_TDEE_KEY,
    STORAGE_OFF_CACHE_KEY,
  ];
  for (const key of keys) {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }
  }
}
