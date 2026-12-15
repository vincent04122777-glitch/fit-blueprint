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
