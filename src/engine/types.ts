export type Sex = 'male' | 'female';
export type GoalType = 'cut' | 'recomp' | 'bulk';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active';
export type TrainingPlace = 'gym' | 'home' | 'none';
export type ExperienceLevel = 'novice' | 'intermediate' | 'advanced';
export type TrainingTimeSlot =
  | 'early_morning'
  | 'late_morning'
  | 'pre_lunch'
  | 'post_lunch'
  | 'pre_dinner'
  | 'post_dinner'
  | 'night'
  | 'none';
export type MealPattern = '3meals' | '4meals' | '5meals' | 'if168';
export type TrainingFocus = 'balanced' | 'glutes_legs' | 'upper_v' | 'minimal_preserve';
export type HealthTag = 'normal' | 'insulin_resistance' | 'hyperuricemia';

export interface UserProfile {
  name: string;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  waistCm?: number;
  goal: GoalType;
  activityLevel: ActivityLevel;
  trainingPlace: TrainingPlace;
  experience: ExperienceLevel;
  daysPerWeek: number;
  trainingTime: TrainingTimeSlot;
  mealPattern: MealPattern;
  focus: TrainingFocus;
  healthTag: HealthTag;
  simpleEstimateMode: boolean;
  cardioActivityId: string;
  cardioMinutesPerWeek: number;
  calorieAdjustmentKcal: number;
  threeDaySplitPreference?: 'full_body' | 'ppl';
}

export interface CardioActivity {
  id: string;
  category: string;
  name: string;
  subLabel: string;
  met2024: number;
  impact: 'low' | 'medium' | 'high';
  note?: string;
}

export interface CardioCalculation {
  grossNetPerHour: number;
  effectiveNetPerHour: number;
  grossNetDaily: number;
  effectiveNetDaily: number;
  compensationRate: number;
}

export interface MealSlot {
  id: string;
  label: string;
  roleLabel: string;
  carbPct: number;
  proteinPct: number;
  carbG: number;
  proteinG: number;
  fatGuidance: string;
  veggieGuidance: string;
  practicalNote: string;
}

export interface MacroTargets {
  carbsG: number;
  proteinG: number;
  fatG: number;
  kcal: number;
}

export interface NutritionPlan {
  bmi: number;
  bmiCategory: '偏瘦' | '正常' | '超重' | '肥胖';
  whtr?: number;
  whtrStatus?: string;
  estimatedBodyFatPct: number;
  ffmKg: number;
  isSkinnyFatSuggested: boolean;
  anchorWeightKg: number;
  bmr: number;
  neatMultiplier: number;
  sedentaryTdee: number;
  strengthKcalPerSession: number;
  dailyStrengthKcalAvg: number;
  dailyCardioGrossNetKcal: number;
  dailyCardioEffectiveKcal: number;
  tdeeTraining: number;
  tdeeRest: number;
  hasStrengthTraining: boolean;
  strengthKcalSource: 'estimated' | 'custom';
  deficitOrSurplusPct: number;
  targetTrainingKcal: number;
  targetRestKcal: number;
  minSafeKcal: number;
  redsTriggered: boolean;
  redsWarning?: string;
  carbFloorTriggered: boolean;
  trainingDay: MacroTargets;
  restDay: MacroTargets;
  proteinPerKgAnchor: number;
  fatPerKgAnchor: number;
  trainingMeals: MealSlot[];
  restMeals: MealSlot[];
  fatGuidanceSummary: string;
  fatGapGrams: number;
  extraNutsGrams: number;
  extraEggYolks: number;
  expectedWeeklyRateText: string;
  endpointGuidance: string;
  dietBreakTip: string;
  warnings: string[];
}

export interface ExerciseItem {
  id: string;
  name: string;
  muscleGroup: string;
  jointAction: string;
  sets: number;
  reps: string;
  rir: string;
  restSec: number;
  stretchHighlight?: string;
  safetyNote?: string;
  alternatives: string[];
}

export interface WorkoutDay {
  id: string;
  dayTitle: string;
  subtitle: string;
  estimatedMinutes: number;
  exercises: ExerciseItem[];
}

export interface TrainingPlan {
  splitTitle: string;
  splitSummary: string;
  scienceRationale: string;
  weeklyDays: number;
  place: TrainingPlace;
  days: WorkoutDay[];
  doubleProgressionGuide: string;
  cardioBaselineGuide: string;
  isMedMode: boolean;
}

export interface WeightLog {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  waistCm?: number;
  note?: string;
}

export interface RollingPoint {
  date: string;
  weightKg: number;
  rolling7Avg: number;
  waistCm?: number;
}

export interface CalibrationResult {
  status: 'insufficient_data' | 'fix_execution_first' | 'on_track' | 'too_fast' | 'plateau_ready' | 'bulk_stalled';
  headline: string;
  detail: string;
  recent7Avg?: number;
  baseline7Avg?: number;
  twoWeekChangeKg?: number;
  twoWeekChangePct?: number;
  recommendedKcalDelta: number;
  recommendedStepDelta: number;
}

export interface NutritionPlanOptions {
  /** 已扣除 28% Pontzer 能量代偿的自定义单次力量净增消耗，严禁再次乘以 0.72 */
  customStrengthSessionEffectiveKcal?: number;
  customStrengthWeeklyDays?: number;
}

export type FoodCategory =
  | 'staple_carb'
  | 'protein'
  | 'dairy_egg_soy'
  | 'veg_fruit'
  | 'fat_nut'
  | 'seasoning_snack'
  | 'takeout_combo';

export type FoodBasis = 'per100g' | 'perUnit';
export type FoodSourceTag =
  | '《中国食物成分表》'
  | 'USDA'
  | '复合外食估算参考'
  | 'Open Food Facts 众包核对'
  | '用户自定义';

export type PurineLevel = 'low' | 'moderate' | 'high';

export interface FoodCatalogItem {
  id: string;
  name: string;
  aliases: string[];
  category: FoodCategory;
  basis: FoodBasis;
  unitLabel: string;
  unitGrams?: number;
  kcal: number;
  carbs: number;
  protein: number;
  fat: number;
  stateLabel: '生重' | '熟重' | '干重' | '即食' | '液体';
  satiety: '高' | '中' | '低';
  gi: '低' | '中' | '高';
  purineLevel: PurineLevel;
  insulinFriendly: boolean;
  sourceTag: FoodSourceTag;
  isApprox?: boolean;
  rawCookNote?: string;
  fatNote?: string;
  fixedPieceGrams?: number;
  fixedPieceLabel?: string;
}

export interface CustomFoodItem extends FoodCatalogItem {
  isCustom: true;
  barcode?: string;
  createdAt: string;
  updatedAt: string;
}

export type DiaryMealTag = '早餐' | '午餐' | '晚餐' | '加餐';

export interface FoodDiaryEntry {
  id: string;
  date: string; // YYYY-MM-DD
  foodId: string;
  foodName: string;
  basis: FoodBasis;
  unitLabel: string;
  amount: number;
  kcal: number;
  carbs: number;
  protein: number;
  fat: number;
  mealTag?: DiaryMealTag;
  createdAt: string;
}

export type BarcodeLookupResult =
  | {
      status: 'found';
      fromCache: boolean;
      barcode: string;
      name: string;
      brand?: string;
      servingSize?: string;
      servingQuantity?: number;
      kcal: number;
      carbs: number;
      protein: number;
      fat: number;
      kcalSource: 'kcal_100g' | 'kj_converted' | 'atwater_estimated';
    }
  | {
      status: 'not_found' | 'timeout' | 'offline' | 'error';
      barcode: string;
      message: string;
    };

export type ExerciseMetabolicTier =
  | 'metabolic_circuit'
  | 'lower_machine'
  | 'lower_compound'
  | 'core_bodyweight'
  | 'isolation'
  | 'upper_compound';

export type ExerciseIntensity = 'light' | 'standard' | 'vigorous';

export type MuscleCategory =
  | 'chest'
  | 'back'
  | 'legs_glutes'
  | 'shoulders'
  | 'arms'
  | 'core'
  | 'metabolic';

export interface ExerciseCatalogItem {
  id: string;
  name: string;
  nameEn: string;
  aliases: string[];
  muscleGroup: string;
  muscleCategory: MuscleCategory;
  equipment: '杠铃' | '哑铃' | '固定器械' | '龙门架/绳索' | '自重' | '壶铃/弹力带' | '综合';
  metabolicTier: ExerciseMetabolicTier;
  defaultSets: number;
  defaultReps: string;
  defaultRestSec: number;
  stretchHighlight?: string;
  safetyNote?: string;
  isTimeBased?: boolean;
}

export type ExerciseTierSource = 'catalog' | 'keyword' | 'fallback' | 'manual';

export interface CustomWorkoutExercise {
  id: string;
  catalogId?: string;
  name: string;
  muscleGroup: string;
  jointAction?: string;
  sets: number;
  reps: string;
  weightKg: number;
  restSec: number;
  intensity: ExerciseIntensity;
  metabolicTier: ExerciseMetabolicTier;
  tierSource: ExerciseTierSource;
  matchedKeyword?: string;
  isTimeBased?: boolean;
  stretchHighlight?: string;
  safetyNote?: string;
  alternatives?: string[];
}

export interface CustomWorkoutDay {
  id: string;
  dayTitle: string;
  subtitle: string;
  exercises: CustomWorkoutExercise[];
}

export interface CustomTrainingPlanState {
  enabled: boolean;
  splitTitle: string;
  splitSummary: string;
  days: CustomWorkoutDay[];
  updatedAt: string;
}

export interface TrainingSessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  dayId: string;
  dayTitle: string;
  completedExercises: number;
  totalSets: number;
  totalVolumeKg: number;
  estimatedMinutes: number;
  grossNetKcal: number;
  effectiveNetKcal: number;
  exercisesSnapshot: {
    name: string;
    sets: number;
    reps: string;
    weightKg: number;
    grossNetKcal: number;
    effectiveNetKcal: number;
  }[];
  createdAt: string;
}

export type TrainingCheckinsMap = Record<string, string[]>;
