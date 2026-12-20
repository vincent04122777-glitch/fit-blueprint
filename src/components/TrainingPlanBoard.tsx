import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Check,
  Clock,
  Dumbbell,
  Flame,
  History,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import {
  EXERCISE_CATALOG,
  MUSCLE_CATEGORY_LABELS,
  searchExerciseCatalog,
} from '../data/exerciseCatalog';
import {
  CARDIO_ACTIVITIES,
  calcCardioKcal,
  calcFoodExchangeFromEffectiveKcal,
  getCardioById,
} from '../engine/cardio';
import {
  INTENSITY_CONFIG,
  METABOLIC_TIER_CONFIG,
  calcExerciseStrengthBurn,
  calcWorkoutDayBurn,
  cloneSystemPlanToCustom,
  inferExerciseTier,
  summarizeCustomTrainingPlan,
} from '../engine/strengthBurn';
import {
  CustomTrainingPlanState,
  CustomWorkoutDay,
  CustomWorkoutExercise,
  ExerciseCatalogItem,
  ExerciseIntensity,
  ExerciseMetabolicTier,
  MuscleCategory,
  NutritionPlan,
  TrainingCheckinsMap,
  TrainingPlan,
  TrainingSessionLog,
  UserProfile,
} from '../engine/types';
import { getTodayDateStr, hasFlameMarker, stripDecorativeEmoji } from '../utils/uiText';
import { AppleSelect } from './AppleSelect';

interface TrainingPlanBoardProps {
  profile: UserProfile;
  plan: NutritionPlan;
  systemTrainingPlan: TrainingPlan;
  customTrainingPlan: CustomTrainingPlanState | null;
  trainingLogs: TrainingSessionLog[];
  trainingCheckins: TrainingCheckinsMap;
  syncCustomStrengthToTdee: boolean;
  onChangeThreeDaySplit: (pref: 'full_body' | 'ppl') => void;
  onSyncCardioToProfile: (activityId: string, minutesPerWeek: number) => void;
  onUpdateCustomTrainingPlan: (next: CustomTrainingPlanState) => void;
  onResetCustomTrainingPlan: () => void;
  onToggleSyncStrengthToTdee: (val: boolean) => void;
  onToggleExerciseCheckin: (date: string, checkinKey: string) => void;
  onSaveTrainingLog: (log: TrainingSessionLog) => void;
  onDeleteTrainingLog: (id: string) => void;
  onNotify: (msg: string) => void;
}

const TIER_ENTRIES = Object.entries(METABOLIC_TIER_CONFIG) as [
  ExerciseMetabolicTier,
  (typeof METABOLIC_TIER_CONFIG)[ExerciseMetabolicTier]
][];
const MUSCLE_ENTRIES = Object.entries(MUSCLE_CATEGORY_LABELS) as [MuscleCategory, string][];

export const TrainingPlanBoard: React.FC<TrainingPlanBoardProps> = ({
  profile,
  plan,
  systemTrainingPlan,
  customTrainingPlan,
  trainingLogs,
  trainingCheckins,
  syncCustomStrengthToTdee,
  onChangeThreeDaySplit,
  onSyncCardioToProfile,
  onUpdateCustomTrainingPlan,
  onResetCustomTrainingPlan,
  onToggleSyncStrengthToTdee,
  onToggleExerciseCheckin,
  onSaveTrainingLog,
  onDeleteTrainingLog,
  onNotify,
}) => {
  const uid = useId();
  const today = getTodayDateStr();
  const isCustomActive = Boolean(customTrainingPlan?.enabled);

  // 系统模式替代动作索引
  const [altIndexMap, setAltIndexMap] = useState<Record<string, number>>({});

  // 自由编辑：添加动作面板与自定义动作草稿
  const [addingDayId, setAddingDayId] = useState<string | null>(null);
  const [exSearch, setExSearch] = useState('');
  const [exCat, setExCat] = useState<MuscleCategory | 'all'>('all');
  const [customExName, setCustomExName] = useState('');
  const [customExTierOverride, setCustomExTierOverride] = useState<ExerciseMetabolicTier | null>(null);
  const [customExTimeBased, setCustomExTimeBased] = useState(false);

  // 恢复系统推荐二次确认弹窗
  const [showResetModal, setShowResetModal] = useState(false);

  // 组间休息倒计时器
  const [timerSec, setTimerSec] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [timerLabel, setTimerLabel] = useState<string>('');

  // 有氧计算器局部试算状态
  const [calcActivityId, setCalcActivityId] = useState<string>(profile.cardioActivityId);
  const [calcMinutes, setCalcMinutes] = useState<number>(profile.cardioMinutesPerWeek || 120);
  const [syncSavedToast, setSyncSavedToast] = useState<boolean>(false);

  useEffect(() => {
    setCalcActivityId(profile.cardioActivityId);
    setCalcMinutes(profile.cardioMinutesPerWeek);
  }, [profile.cardioActivityId, profile.cardioMinutesPerWeek]);

  useEffect(() => {
    if (!timerRunning || timerSec <= 0) {
      if (timerSec <= 0 && timerRunning) setTimerRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setTimerSec((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerSec]);

  useEffect(() => {
    if (!showResetModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowResetModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showResetModal]);

  const startRestTimer = (seconds: number, exName: string) => {
    setTimerSec(seconds);
    setTimerLabel(exName);
    setTimerRunning(true);
  };

  const cycleExercise = (dayId: string, exId: string, totalChoices: number) => {
    const key = `${dayId}_${exId}`;
    setAltIndexMap((prev) => ({
      ...prev,
      [key]: ((prev[key] ?? 0) + 1) % totalChoices,
    }));
  };

  const selectedActivity = getCardioById(calcActivityId);
  const cardioStats = useMemo(
    () => calcCardioKcal(selectedActivity.met2024, profile.weightKg, profile.age, calcMinutes),
    [selectedActivity, profile.weightKg, profile.age, calcMinutes]
  );
  const foodExchange = useMemo(
    () => calcFoodExchangeFromEffectiveKcal(cardioStats.effectiveNetDaily),
    [cardioStats.effectiveNetDaily]
  );

  const handleSyncCardio = () => {
    onSyncCardioToProfile(calcActivityId, calcMinutes);
    setSyncSavedToast(true);
    window.setTimeout(() => setSyncSavedToast(false), 2600);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // ==================== 自由编辑模式逻辑 ====================
  const customSummary = useMemo(
    () => summarizeCustomTrainingPlan(customTrainingPlan, profile.weightKg, profile.age),
    [customTrainingPlan, profile.weightKg, profile.age]
  );

  const inferredDraft = useMemo(() => inferExerciseTier(customExName), [customExName]);
  const effectiveDraftTier = customExTierOverride ?? inferredDraft.tier;

  const catalogHits = useMemo(
    () => searchExerciseCatalog(exSearch, exCat).slice(0, 24),
    [exSearch, exCat]
  );

  const todayCheckedSet = useMemo(
    () => new Set(trainingCheckins[today] ?? []),
    [trainingCheckins, today]
  );

  const handleSwitchMode = (mode: 'system' | 'custom') => {
    if (mode === 'system') {
      if (customTrainingPlan && customTrainingPlan.enabled) {
        onUpdateCustomTrainingPlan({ ...customTrainingPlan, enabled: false });
      }
      return;
    }
    if (!customTrainingPlan) {
      onUpdateCustomTrainingPlan(cloneSystemPlanToCustom(systemTrainingPlan));
      onNotify('已基于系统推荐生成可编辑自定义课表');
    } else if (!customTrainingPlan.enabled) {
      onUpdateCustomTrainingPlan({ ...customTrainingPlan, enabled: true });
    }
  };

  const handleToggleTdeeSync = (checked: boolean) => {
    if (checked && !customTrainingPlan) {
      const cloned = cloneSystemPlanToCustom(systemTrainingPlan);
      onUpdateCustomTrainingPlan(cloned);
    } else if (checked && customTrainingPlan && !customTrainingPlan.enabled) {
      onUpdateCustomTrainingPlan({ ...customTrainingPlan, enabled: true });
    }
    onToggleSyncStrengthToTdee(checked);
  };

  const mutateCustomDays = (updater: (days: CustomWorkoutDay[]) => CustomWorkoutDay[]) => {
    if (!customTrainingPlan) return;
    onUpdateCustomTrainingPlan({
      ...customTrainingPlan,
      enabled: true,
      days: updater(customTrainingPlan.days),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddDay = () => {
    mutateCustomDays((days) => {
      if (days.length >= 7) return days;
      return [
        ...days,
        {
          id: `custom_day_${Date.now()}`,
          dayTitle: `Day ${days.length + 1} · 新建训练日`,
          subtitle: '点击上方动作库或输入自定义动作名',
          exercises: [],
        },
      ];
    });
  };

  const handleDeleteDay = (dayId: string) => {
    mutateCustomDays((days) => days.filter((d) => d.id !== dayId));
    if (addingDayId === dayId) setAddingDayId(null);
  };

  const handleAddCatalogExercise = (dayId: string, item: ExerciseCatalogItem) => {
    const newEx: CustomWorkoutExercise = {
      id: `cex_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      catalogId: item.id,
      name: item.name,
      muscleGroup: item.muscleGroup,
      sets: item.defaultSets,
      reps: item.defaultReps,
      weightKg: 0,
      restSec: item.defaultRestSec,
      intensity: 'standard',
      metabolicTier: item.metabolicTier,
      tierSource: 'catalog',
      isTimeBased: item.isTimeBased,
      stretchHighlight: item.stretchHighlight,
      safetyNote: item.safetyNote,
    };
    mutateCustomDays((days) =>
      days.map((d) => (d.id === dayId ? { ...d, exercises: [...d.exercises, newEx] } : d))
    );
    onNotify(`已添加动作：${item.name}`);
  };

  const handleAddCustomExercise = (dayId: string) => {
    const clean = customExName.trim();
    if (!clean) return;
    const isTimed = customExTimeBased || /秒|分钟|min/i.test(clean);
    const tierSource =
      customExTierOverride !== null
        ? 'manual'
        : inferredDraft.matched
        ? 'keyword'
        : 'fallback';
    const newEx: CustomWorkoutExercise = {
      id: `cex_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: clean.slice(0, 60),
      muscleGroup: METABOLIC_TIER_CONFIG[effectiveDraftTier].label,
      sets: 3,
      reps: isTimed ? '60秒' : '8–12',
      weightKg: 0,
      restSec: effectiveDraftTier === 'lower_compound' ? 150 : 90,
      intensity: 'standard',
      metabolicTier: effectiveDraftTier,
      tierSource,
      matchedKeyword: tierSource === 'keyword' ? inferredDraft.matchedKeyword : undefined,
      isTimeBased: isTimed,
    };
    mutateCustomDays((days) =>
      days.map((d) => (d.id === dayId ? { ...d, exercises: [...d.exercises, newEx] } : d))
    );
    setCustomExName('');
    setCustomExTierOverride(null);
    setCustomExTimeBased(false);
    onNotify(`已添加自定义动作：${newEx.name}`);
  };

  const handleUpdateExercise = (
    dayId: string,
    exId: string,
    patch: Partial<CustomWorkoutExercise>
  ) => {
    mutateCustomDays((days) =>
      days.map((d) =>
        d.id === dayId
          ? {
              ...d,
              exercises: d.exercises.map((e) => (e.id === exId ? { ...e, ...patch } : e)),
            }
          : d
      )
    );
  };

  const handleMoveExercise = (dayId: string, exId: string, dir: -1 | 1) => {
    mutateCustomDays((days) =>
      days.map((d) => {
        if (d.id !== dayId) return d;
        const idx = d.exercises.findIndex((e) => e.id === exId);
        const nextIdx = idx + dir;
        if (idx < 0 || nextIdx < 0 || nextIdx >= d.exercises.length) return d;
        const copy = [...d.exercises];
        const [item] = copy.splice(idx, 1);
        copy.splice(nextIdx, 0, item);
        return { ...d, exercises: copy };
      })
    );
  };

  const handleDeleteExercise = (dayId: string, exId: string) => {
    mutateCustomDays((days) =>
      days.map((d) =>
        d.id === dayId ? { ...d, exercises: d.exercises.filter((e) => e.id !== exId) } : d
      )
    );
  };

  const handleArchiveDayLog = (day: CustomWorkoutDay) => {
    const completed = day.exercises.filter((e) => todayCheckedSet.has(`${day.id}_${e.id}`));
    const targetList = completed.length > 0 ? completed : day.exercises;
    if (targetList.length === 0) {
      onNotify('当前训练日没有可归档的动作');
      return;
    }

    let totalSets = 0;
    let totalVolumeKg = 0;
    let estimatedMinutes = 0;
    let grossNetKcal = 0;
    let effectiveNetKcal = 0;
    const exercisesSnapshot = targetList.map((e) => {
      const r = calcExerciseStrengthBurn(e, profile.weightKg, profile.age);
      totalSets += e.sets;
      totalVolumeKg += r.volumeKg;
      estimatedMinutes += r.estimatedMinutes;
      grossNetKcal += r.grossNetKcal;
      effectiveNetKcal += r.effectiveNetKcal;
      return {
        name: e.name,
        sets: e.sets,
        reps: e.reps,
        weightKg: e.weightKg,
        grossNetKcal: r.grossNetKcal,
        effectiveNetKcal: r.effectiveNetKcal,
      };
    });

    onSaveTrainingLog({
      id: `tlog_${Date.now()}`,
      date: today,
      dayId: day.id,
      dayTitle: day.dayTitle,
      completedExercises: targetList.length,
      totalSets,
      totalVolumeKg,
      estimatedMinutes,
      grossNetKcal,
      effectiveNetKcal,
      exercisesSnapshot,
      createdAt: new Date().toISOString(),
    });
    onNotify(`已归档「${day.dayTitle}」真实净消耗 +${effectiveNetKcal} kcal`);
  };

  const sortedLogs = useMemo(
    () => [...trainingLogs].sort((a, b) => (a.date < b.date ? 1 : a.createdAt < b.createdAt ? 1 : -1)),
    [trainingLogs]
  );

  const tierSourceLabel = (ex: CustomWorkoutExercise) => {
    if (ex.tierSource === 'catalog') return '目录标准';
    if (ex.tierSource === 'keyword')
      return `智能预判${ex.matchedKeyword ? `（${ex.matchedKeyword}）` : ''} · 可修改`;
    if (ex.tierSource === 'fallback') return '默认兜底 · 可修改';
    return '手动指定';
  };

  return (
    <div className="space-y-8">
      {/* 顶部力量训练大标题 + 双模式切换 */}
      <section className="space-y-4 pt-1">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium">
              <Dumbbell className="h-4 w-4 text-[var(--macro-protein)]" strokeWidth={1.75} aria-hidden="true" />
              <span className="text-[var(--macro-protein)]">训练与有氧引擎</span>
              {!isCustomActive && systemTrainingPlan.isMedMode && (
                <>
                  <span className="text-[var(--text-tertiary)]" aria-hidden="true">·</span>
                  <span className="text-[var(--accent-primary)]">MED 最小有效剂量保肌</span>
                </>
              )}
              {isCustomActive && (
                <>
                  <span className="text-[var(--text-tertiary)]" aria-hidden="true">·</span>
                  <span className="text-[var(--accent-primary)]">自由编辑模式已启用</span>
                </>
              )}
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-[28px]">
              {isCustomActive && customTrainingPlan
                ? customTrainingPlan.splitTitle
                : systemTrainingPlan.splitTitle}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              内置 {EXERCISE_CATALOG.length} 个中英双语动作与关键词智能 6 档分级，支持个体化耗能归档与 TDEE 联动
            </p>
          </div>

          {/* 系统推荐 / 自由编辑 Segmented Control */}
          <div className="no-print flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-xl bg-[var(--bg-surface)] p-1">
              <button
                type="button"
                onClick={() => handleSwitchMode('system')}
                aria-pressed={!isCustomActive}
                className={`min-h-[36px] rounded-[9px] px-3.5 py-1.5 text-xs transition-[background-color,color] duration-150 cursor-pointer ${
                  !isCustomActive
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
                    : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                系统推荐
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('custom')}
                aria-pressed={isCustomActive}
                className={`min-h-[36px] rounded-[9px] px-3.5 py-1.5 text-xs transition-[background-color,color] duration-150 cursor-pointer ${
                  isCustomActive
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
                    : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                自由编辑
              </button>
            </div>

            {isCustomActive && (
              <button
                type="button"
                onClick={() => setShowResetModal(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>恢复系统推荐</span>
              </button>
            )}
          </div>
        </div>

        {/* TDEE 联动 iOS 开关卡片 */}
        <div className="no-print apple-surface-card flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[var(--bg-surface)] px-5 py-4">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              将自定义力训真实净消耗同步计入总览 TDEE
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {syncCustomStrengthToTdee && isCustomActive ? (
                customSummary.activeDayCount > 0 ? (
                  <>
                    已生效：按自定义课表平均{' '}
                    <strong className="tabular-nums text-[var(--accent-primary)]">
                      +{customSummary.avgEffectivePerSession} kcal/次
                    </strong>
                    （每周 {customSummary.activeDayCount} 天，已扣 28% 代偿）替代固定估值并联动总览/食谱/长图。
                  </>
                ) : (
                  '当前自定义课表暂无动作，已安全回退为 0 kcal（添加动作后自动生效）。'
                )
              ) : (
                '默认关闭（维持原固定力训耗能估值）。开启后将按下方自定义动作明细实时联动全站热量目标。'
              )}
            </p>
          </div>

          <label htmlFor={`${uid}-sync-tdee`} className="relative inline-flex shrink-0 cursor-pointer items-center">
            <input
              id={`${uid}-sync-tdee`}
              name="syncCustomStrengthToTdee"
              type="checkbox"
              checked={syncCustomStrengthToTdee}
              onChange={(e) => handleToggleTdeeSync(e.target.checked)}
              aria-label="将自定义力训真实净消耗同步计入总览 TDEE"
              className="peer sr-only"
            />
            <span className="h-7 w-12 rounded-full bg-[#39393D] transition-colors duration-200 ease-[var(--ease-apple)] peer-checked:bg-[var(--accent-primary)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--accent-primary)]/60" />
            <span className="pointer-events-none absolute left-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[var(--ease-apple)] peer-checked:translate-x-5" />
          </label>
        </div>

        {/* 切换预设后若存在暂停的自定义课表，给出轻量恢复入口 */}
        {!isCustomActive && customTrainingPlan && customTrainingPlan.days.length > 0 && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--status-warn-tint)] px-4 py-2.5 text-xs text-[var(--text-primary)]">
            <span>你有已保存的自定义课表（当前已暂停，避免误挂到新切换的人群预设）。</span>
            <button
              type="button"
              onClick={() => handleSwitchMode('custom')}
              className="font-semibold text-[var(--status-warn)] hover:underline cursor-pointer"
            >
              继续编辑自定义课表
            </button>
          </div>
        )}

        {/* 3 天分化偏好（仅系统推荐模式显示） */}
        {!isCustomActive && profile.daysPerWeek === 3 && profile.trainingPlace !== 'none' && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">3 天分化偏好</span>
            <div className="inline-flex rounded-xl bg-[var(--bg-surface)] p-1">
              <button
                type="button"
                onClick={() => onChangeThreeDaySplit('full_body')}
                aria-pressed={profile.threeDaySplitPreference !== 'ppl'}
                className={`min-h-[34px] rounded-[9px] px-3.5 py-1 text-xs cursor-pointer ${
                  profile.threeDaySplitPreference !== 'ppl'
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)]'
                    : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                全身三练（高频率推荐）
              </button>
              <button
                type="button"
                onClick={() => onChangeThreeDaySplit('ppl')}
                aria-pressed={profile.threeDaySplitPreference === 'ppl'}
                className={`min-h-[34px] rounded-[9px] px-3.5 py-1 text-xs cursor-pointer ${
                  profile.threeDaySplitPreference === 'ppl'
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)]'
                    : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                经典推拉腿
              </button>
            </div>
          </div>
        )}

        {!isCustomActive && (
          <div className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] px-5 py-2">
            <div className="py-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              <strong className="font-semibold text-[var(--text-primary)]">科学依据：</strong>
              {systemTrainingPlan.scienceRationale}
            </div>
            <div className="h-px bg-[var(--separator)]" aria-hidden="true" />
            <div className="grid gap-4 py-3.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:grid-cols-2">
              <div>{systemTrainingPlan.doubleProgressionGuide}</div>
              <div>{systemTrainingPlan.cardioBaselineGuide}</div>
            </div>
          </div>
        )}
      </section>

      {/* 组间休息倒计时控制面板 */}
      {(isCustomActive || systemTrainingPlan.days.length > 0) && (
        <section
          aria-label="组间休息计时器"
          className="no-print apple-surface-card flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[var(--bg-surface)] px-5 py-4"
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--macro-protein)]">
              <Clock className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                {timerRunning && (
                  <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" aria-hidden="true" />
                )}
                <span>
                  组间休息计时器 {timerLabel ? `· ${timerLabel}` : '（点击动作休息时长启动）'}
                </span>
              </div>
              <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                大肌群复合建议 120–180s，小肌群孤立建议 60–90s；呼吸平稳后再开下一组
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`min-w-[68px] text-center font-mono text-2xl font-bold tabular-nums ${
                timerSec > 0 ? 'text-[var(--accent-primary)]' : 'text-[var(--text-tertiary)]'
              }`}
              aria-live="off"
            >
              {formatTimer(timerSec)}
            </span>
            {[60, 90, 120, 180].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => startRestTimer(sec, `${sec}秒快捷倒计时`)}
                className="min-h-[36px] rounded-xl bg-[var(--bg-elevated)] px-3 py-1 text-xs font-medium tabular-nums text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-active)] cursor-pointer"
              >
                {sec}s
              </button>
            ))}
            {timerSec > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl bg-[var(--accent-primary)] p-2 text-[#031A09] hover:bg-[var(--accent-hover)] cursor-pointer"
                  aria-label={timerRunning ? '暂停计时器' : '继续计时器'}
                >
                  {timerRunning ? (
                    <Pause className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSec(0);
                    setTimerLabel('');
                  }}
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl bg-[var(--bg-elevated)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-active)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="重置计时器"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </section>
      )}

      {/* ==================== 系统推荐视图 ==================== */}
      {!isCustomActive && systemTrainingPlan.days.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
            本周训练日程与动作明细
          </h3>

          <div className="grid gap-5 lg:grid-cols-2">
            {systemTrainingPlan.days.map((day) => (
              <div
                key={day.id}
                className="print-card apple-surface-card flex flex-col overflow-hidden rounded-2xl bg-[var(--bg-surface)]"
              >
                <div className="flex items-start justify-between gap-3 border-b border-[var(--separator)] px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <h4 className="text-base font-semibold text-[var(--text-primary)]">{day.dayTitle}</h4>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{day.subtitle}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                    约 {day.estimatedMinutes} 分钟
                  </span>
                </div>

                <div>
                  {day.exercises.map((ex, idx) => {
                    const choices = [ex.name, ...ex.alternatives];
                    const activeIdx = altIndexMap[`${day.id}_${ex.id}`] ?? 0;
                    const activeName = choices[activeIdx];
                    const stretchText = ex.stretchHighlight ? stripDecorativeEmoji(ex.stretchHighlight) : '';
                    const stretchFeatured = ex.stretchHighlight ? hasFlameMarker(ex.stretchHighlight) : false;

                    return (
                      <React.Fragment key={ex.id}>
                        {idx > 0 && <div className="ml-12 h-px bg-[var(--separator)]" aria-hidden="true" />}
                        <div className="px-5 py-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 flex-1 items-start gap-3">
                              <span className="mt-0.5 w-5 shrink-0 font-mono text-xs font-semibold tabular-nums text-[var(--macro-protein)]">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-[var(--text-primary)]">{activeName}</div>
                                <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                                  目标肌群：{ex.muscleGroup} · 关节活动：{ex.jointAction}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => cycleExercise(day.id, ex.id, choices.length)}
                              className="no-print inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium tabular-nums text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-active)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              <ArrowLeftRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                              <span>换动作 ({activeIdx + 1}/{choices.length})</span>
                            </button>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-2 pl-8 text-xs">
                            <span className="rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 font-semibold tabular-nums text-[var(--text-primary)]">
                              {ex.sets} 组 × {ex.reps} 次
                            </span>
                            <span className="rounded-lg bg-[var(--macro-protein-tint)] px-2.5 py-1 font-medium text-[var(--macro-protein)]">
                              留余力 RIR {ex.rir}
                            </span>
                            <button
                              type="button"
                              onClick={() => startRestTimer(ex.restSec, activeName)}
                              className="no-print inline-flex min-h-[28px] items-center gap-1.5 rounded-lg bg-[var(--accent-tint)] px-2.5 py-1 font-medium tabular-nums text-[var(--accent-primary)] transition-colors hover:bg-[#30D158]/22 cursor-pointer"
                            >
                              <Timer className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                              <span>休息 {ex.restSec}s</span>
                            </button>
                          </div>

                          {stretchText && (
                            <div className="mt-2.5 flex items-start gap-1.5 pl-8 text-xs leading-relaxed text-[var(--macro-carb)]">
                              {stretchFeatured && (
                                <Flame className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                              )}
                              <span>{stretchText}</span>
                            </div>
                          )}
                          {ex.safetyNote && (
                            <div className="mt-1.5 flex items-start gap-1.5 pl-8 text-xs leading-relaxed text-[var(--macro-fat)]">
                              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                              <span>{ex.safetyNote}</span>
                            </div>
                          )}
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ==================== 自由编辑视图 ==================== */}
      {isCustomActive && customTrainingPlan && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                自由编辑训练计划与耗能打卡
              </h3>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                基于 2024 Adult Compendium 与 Reis et al. 抗阻氧亏研究，并扣除 28% Pontzer 能量代偿；低于部分运动手表虚标值属正常生理校准。
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddDay}
              disabled={customTrainingPlan.days.length >= 7}
              className="no-print inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>新增训练日 ({customTrainingPlan.days.length}/7)</span>
            </button>
          </div>

          <div className="space-y-5">
            {customTrainingPlan.days.map((day) => {
              const burn = calcWorkoutDayBurn(day, profile.weightKg, profile.age);
              const checkedCount = day.exercises.filter((e) =>
                todayCheckedSet.has(`${day.id}_${e.id}`)
              ).length;
              const isAddingHere = addingDayId === day.id;

              return (
                <div
                  key={day.id}
                  className="print-card apple-surface-card overflow-hidden rounded-2xl bg-[var(--bg-surface)]"
                >
                  {/* 训练日头部（支持改名/删除） */}
                  <div className="space-y-3 border-b border-[var(--separator)] px-5 py-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-[200px] flex-1 space-y-1.5">
                        <input
                          id={`${uid}-day-title-${day.id}`}
                          name={`dayTitle_${day.id}`}
                          type="text"
                          value={day.dayTitle}
                          onChange={(e) =>
                            mutateCustomDays((days) =>
                              days.map((d) =>
                                d.id === day.id ? { ...d, dayTitle: e.target.value } : d
                              )
                            )
                          }
                          aria-label="训练日标题"
                          className="w-full rounded-lg bg-[var(--bg-elevated)] px-3 py-1.5 text-base font-semibold text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60"
                        />
                        <input
                          id={`${uid}-day-sub-${day.id}`}
                          name={`daySubtitle_${day.id}`}
                          type="text"
                          value={day.subtitle}
                          onChange={(e) =>
                            mutateCustomDays((days) =>
                              days.map((d) =>
                                d.id === day.id ? { ...d, subtitle: e.target.value } : d
                              )
                            )
                          }
                          placeholder="备注训练节奏或重点部位"
                          aria-label="训练日副标题"
                          className="w-full rounded-lg bg-transparent px-3 py-1 text-xs text-[var(--text-secondary)] placeholder:text-[var(--text-tertiary)] focus-visible:bg-[var(--bg-elevated)] focus-visible:outline-none"
                        />
                      </div>

                      <div className="no-print flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleArchiveDayLog(day)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[#031A09] hover:bg-[var(--accent-hover)] cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                          <span>归档{checkedCount > 0 ? `已打卡(${checkedCount})` : '今日消耗'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAddingDayId(isAddingHere ? null : day.id)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-active)] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                          <span>{isAddingHere ? '收起动作库' : '添加动作'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDay(day.id)}
                          aria-label={`删除 ${day.dayTitle}`}
                          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--macro-fat)] hover:bg-[var(--macro-fat-tint)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* 训练日汇总指标 */}
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs tabular-nums text-[var(--text-secondary)]">
                      <span>总组数 <strong className="text-[var(--text-primary)]">{burn.totalSets}</strong></span>
                      <span>容量 <strong className="text-[var(--text-primary)]">{burn.totalVolumeKg.toLocaleString()} kg</strong></span>
                      <span>预计时长 <strong className="text-[var(--text-primary)]">{burn.estimatedMinutes} 分钟</strong></span>
                      <span>纸面净消耗 <strong className="text-[var(--text-primary)]">{burn.grossNetKcal} kcal</strong></span>
                      <span className="text-[var(--accent-primary)]">
                        真实净增（-28% 代偿）<strong>+{burn.effectiveNetKcal} kcal</strong>
                      </span>
                    </div>
                  </div>

                  {/* 添加动作面板：双语库搜索 + 自定义关键词智能分级 */}
                  {isAddingHere && (
                    <div className="no-print space-y-4 border-b border-[var(--separator)] bg-[var(--bg-elevated)]/45 p-5">
                      {/* A. 库外自定义动作输入 + 关键词预判 */}
                      <div className="space-y-2.5 rounded-xl bg-[var(--bg-surface)] p-4">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                          <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} aria-hidden="true" />
                          <span>新建自定义动作（关键词智能分级）</span>
                        </div>
                        <div className="grid gap-2.5 sm:grid-cols-12">
                          <input
                            id={`${uid}-custom-ex-name-${day.id}`}
                            name={`customExName_${day.id}`}
                            type="text"
                            value={customExName}
                            onChange={(e) => {
                              setCustomExName(e.target.value);
                              setCustomExTierOverride(null);
                            }}
                            placeholder="输入动作名（如 单腿臀桥 / 双杠窄距臂屈伸 / 龙门架夹胸）"
                            aria-label="自定义动作名称"
                            className="min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-3.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 sm:col-span-5"
                          />
                          <div className="sm:col-span-4">
                            <AppleSelect
                              id={`${uid}-custom-ex-tier-${day.id}`}
                              name={`customExTier_${day.id}`}
                              value={effectiveDraftTier}
                              onChange={(e) =>
                                setCustomExTierOverride(e.target.value as ExerciseMetabolicTier)
                              }
                              aria-label="代谢分级"
                              className="min-h-[40px] text-xs"
                            >
                              {TIER_ENTRIES.map(([val, meta]) => (
                                <option key={val} value={val}>
                                  {meta.label}（{meta.basePerSet70kg} kcal/组）
                                </option>
                              ))}
                            </AppleSelect>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddCustomExercise(day.id)}
                            disabled={!customExName.trim()}
                            className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[#031A09] disabled:opacity-45 cursor-pointer sm:col-span-3"
                          >
                            <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                            <span>添加到当日</span>
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-[var(--text-secondary)]">
                            {customExName.trim() ? (
                              inferredDraft.matched ? (
                                <>
                                  智能预判 · 可修改：
                                  <strong className="ml-1 text-[var(--accent-primary)]">
                                    {METABOLIC_TIER_CONFIG[effectiveDraftTier].label}
                                  </strong>
                                  （命中关键词「{inferredDraft.matchedKeyword}」）
                                </>
                              ) : (
                                <>
                                  未命中特定关键词，默认归为「上肢大肌群复合」，请核对右侧下拉分级
                                </>
                              )
                            ) : (
                              '支持中英文关键词预判（如 哈克/臀桥/RDL/平板支撑/夹胸/双杠臂屈伸/壶铃摇摆）'
                            )}
                          </span>
                          <label
                            htmlFor={`${uid}-custom-ex-timed-${day.id}`}
                            className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--text-secondary)]"
                          >
                            <input
                              id={`${uid}-custom-ex-timed-${day.id}`}
                              name={`customExTimeBased_${day.id}`}
                              type="checkbox"
                              checked={customExTimeBased}
                              onChange={(e) => setCustomExTimeBased(e.target.checked)}
                            />
                            <span>计时动作</span>
                          </label>
                        </div>
                      </div>

                      {/* B. 102 动作双语库检索 */}
                      <div className="space-y-2.5">
                        <div className="relative">
                          <Search
                            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <input
                            id={`${uid}-ex-search-${day.id}`}
                            name={`exSearch_${day.id}`}
                            type="text"
                            value={exSearch}
                            onChange={(e) => setExSearch(e.target.value)}
                            placeholder="搜动作库：如 RDL / Leg Press / 倒蹬 / 卧推 / 臀桥 / 飞鸟"
                            aria-label="检索动作库"
                            className="min-h-[40px] w-full rounded-xl bg-[var(--bg-surface)] py-2 pr-3 pl-10 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60"
                          />
                        </div>

                        <div className="nav-scroll-clean flex gap-1 overflow-x-auto pb-0.5">
                          <button
                            type="button"
                            onClick={() => setExCat('all')}
                            className={`shrink-0 rounded-lg px-2.5 py-1 text-xs cursor-pointer ${
                              exCat === 'all'
                                ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)]'
                                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                            }`}
                          >
                            全部
                          </button>
                          {MUSCLE_ENTRIES.map(([val, label]) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setExCat(val)}
                              className={`shrink-0 rounded-lg px-2.5 py-1 text-xs cursor-pointer ${
                                exCat === val
                                  ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)]'
                                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>

                        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                          {catalogHits.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleAddCatalogExercise(day.id, item)}
                              className="flex items-start justify-between gap-2 rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-left transition-colors hover:bg-[var(--bg-active)] cursor-pointer"
                            >
                              <div className="min-w-0">
                                <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                  {item.name}
                                </div>
                                <div className="truncate text-xs text-[var(--text-tertiary)]">
                                  {item.nameEn} · {METABOLIC_TIER_CONFIG[item.metabolicTier].label}
                                </div>
                              </div>
                              <Plus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" strokeWidth={2} aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 动作列表行内编辑 */}
                  <div className="divide-y divide-[var(--separator)]">
                    {day.exercises.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[var(--text-secondary)]">
                        当日暂无动作，点击右上角「添加动作」从动作库选入或输入自定义动作名。
                      </div>
                    ) : (
                      day.exercises.map((ex, idx) => {
                        const res = calcExerciseStrengthBurn(ex, profile.weightKg, profile.age);
                        const checkinKey = `${day.id}_${ex.id}`;
                        const isDone = todayCheckedSet.has(checkinKey);

                        return (
                          <div key={ex.id} className="space-y-3 px-5 py-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="flex min-w-0 flex-1 items-start gap-3">
                                <input
                                  id={`${uid}-done-${day.id}-${ex.id}`}
                                  name={`done_${day.id}_${ex.id}`}
                                  type="checkbox"
                                  checked={isDone}
                                  onChange={() => onToggleExerciseCheckin(today, checkinKey)}
                                  aria-label={`标记 ${ex.name} 今日已完成`}
                                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span
                                      className={`text-sm font-semibold ${
                                        isDone
                                          ? 'text-[var(--accent-primary)]'
                                          : 'text-[var(--text-primary)]'
                                      }`}
                                    >
                                      {ex.name}
                                    </span>
                                    <span className="rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 text-xs text-[var(--text-secondary)]">
                                      {tierSourceLabel(ex)}
                                    </span>
                                  </div>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs tabular-nums text-[var(--text-secondary)]">
                                    <span>纸面净耗 {res.grossNetKcal} kcal</span>
                                    <span className="font-medium text-[var(--accent-primary)]">
                                      真实净增 +{res.effectiveNetKcal} kcal
                                    </span>
                                    {res.volumeKg > 0 && <span>容量 {res.volumeKg.toLocaleString()} kg</span>}
                                  </div>
                                </div>
                              </div>

                              <div className="no-print flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => startRestTimer(ex.restSec, ex.name)}
                                  aria-label={`启动 ${ex.restSec} 秒休息计时`}
                                  className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-[var(--accent-tint)] px-2 py-1 text-xs font-medium tabular-nums text-[var(--accent-primary)] cursor-pointer"
                                >
                                  <Timer className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                                  <span>{ex.restSec}s</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveExercise(day.id, ex.id, -1)}
                                  disabled={idx === 0}
                                  aria-label="上移"
                                  className="inline-flex min-h-[30px] min-w-[30px] items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] disabled:opacity-35 cursor-pointer"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveExercise(day.id, ex.id, 1)}
                                  disabled={idx === day.exercises.length - 1}
                                  aria-label="下移"
                                  className="inline-flex min-h-[30px] min-w-[30px] items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] disabled:opacity-35 cursor-pointer"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteExercise(day.id, ex.id)}
                                  aria-label={`删除 ${ex.name}`}
                                  className="inline-flex min-h-[30px] min-w-[30px] items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--macro-fat)] hover:bg-[var(--macro-fat-tint)] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                                </button>
                              </div>
                            </div>

                            {/* 行内参数槽 */}
                            <div className="no-print grid grid-cols-2 gap-2.5 pl-7 sm:grid-cols-3 lg:grid-cols-6">
                              <div>
                                <label
                                  htmlFor={`${uid}-sets-${day.id}-${ex.id}`}
                                  className="mb-1 block text-xs text-[var(--text-tertiary)]"
                                >
                                  组数
                                </label>
                                <input
                                  id={`${uid}-sets-${day.id}-${ex.id}`}
                                  name={`sets_${day.id}_${ex.id}`}
                                  type="number"
                                  min="1"
                                  max="20"
                                  value={ex.sets}
                                  onChange={(e) => {
                                    const v = Number(e.target.value);
                                    if (Number.isFinite(v) && v >= 1) {
                                      handleUpdateExercise(day.id, ex.id, { sets: Math.min(20, Math.round(v)) });
                                    }
                                  }}
                                  className="min-h-[34px] w-full rounded-lg bg-[var(--bg-elevated)] px-2.5 text-xs tabular-nums text-[var(--text-primary)]"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor={`${uid}-reps-${day.id}-${ex.id}`}
                                  className="mb-1 block text-xs text-[var(--text-tertiary)]"
                                >
                                  次数/时长
                                </label>
                                <input
                                  id={`${uid}-reps-${day.id}-${ex.id}`}
                                  name={`reps_${day.id}_${ex.id}`}
                                  type="text"
                                  value={ex.reps}
                                  onChange={(e) => handleUpdateExercise(day.id, ex.id, { reps: e.target.value })}
                                  className="min-h-[34px] w-full rounded-lg bg-[var(--bg-elevated)] px-2.5 text-xs tabular-nums text-[var(--text-primary)]"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor={`${uid}-weight-${day.id}-${ex.id}`}
                                  className="mb-1 block text-xs text-[var(--text-tertiary)]"
                                >
                                  负重 (kg)
                                </label>
                                <input
                                  id={`${uid}-weight-${day.id}-${ex.id}`}
                                  name={`weightKg_${day.id}_${ex.id}`}
                                  type="number"
                                  min="0"
                                  step="0.5"
                                  value={ex.weightKg}
                                  onChange={(e) => {
                                    const v = Number(e.target.value);
                                    if (Number.isFinite(v) && v >= 0) {
                                      handleUpdateExercise(day.id, ex.id, { weightKg: Math.min(500, v) });
                                    }
                                  }}
                                  className="min-h-[34px] w-full rounded-lg bg-[var(--bg-elevated)] px-2.5 text-xs tabular-nums text-[var(--text-primary)]"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor={`${uid}-rest-${day.id}-${ex.id}`}
                                  className="mb-1 block text-xs text-[var(--text-tertiary)]"
                                >
                                  休息 (秒)
                                </label>
                                <input
                                  id={`${uid}-rest-${day.id}-${ex.id}`}
                                  name={`restSec_${day.id}_${ex.id}`}
                                  type="number"
                                  min="15"
                                  max="600"
                                  step="15"
                                  value={ex.restSec}
                                  onChange={(e) => {
                                    const v = Number(e.target.value);
                                    if (Number.isFinite(v) && v >= 15) {
                                      handleUpdateExercise(day.id, ex.id, { restSec: Math.min(600, Math.round(v)) });
                                    }
                                  }}
                                  className="min-h-[34px] w-full rounded-lg bg-[var(--bg-elevated)] px-2.5 text-xs tabular-nums text-[var(--text-primary)]"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor={`${uid}-intensity-${day.id}-${ex.id}`}
                                  className="mb-1 block text-xs text-[var(--text-tertiary)]"
                                >
                                  强度等级
                                </label>
                                <AppleSelect
                                  id={`${uid}-intensity-${day.id}-${ex.id}`}
                                  name={`intensity_${day.id}_${ex.id}`}
                                  value={ex.intensity}
                                  onChange={(e) =>
                                    handleUpdateExercise(day.id, ex.id, {
                                      intensity: e.target.value as ExerciseIntensity,
                                    })
                                  }
                                  className="min-h-[34px] py-1 pl-2 pr-8 text-xs"
                                >
                                  {(Object.keys(INTENSITY_CONFIG) as ExerciseIntensity[]).map((k) => (
                                    <option key={k} value={k}>
                                      {INTENSITY_CONFIG[k].label} ({INTENSITY_CONFIG[k].rirText})
                                    </option>
                                  ))}
                                </AppleSelect>
                              </div>

                              <div>
                                <label
                                  htmlFor={`${uid}-tier-${day.id}-${ex.id}`}
                                  className="mb-1 block text-xs text-[var(--text-tertiary)]"
                                >
                                  代谢分级
                                </label>
                                <AppleSelect
                                  id={`${uid}-tier-${day.id}-${ex.id}`}
                                  name={`metabolicTier_${day.id}_${ex.id}`}
                                  value={ex.metabolicTier}
                                  onChange={(e) =>
                                    handleUpdateExercise(day.id, ex.id, {
                                      metabolicTier: e.target.value as ExerciseMetabolicTier,
                                      tierSource: 'manual',
                                    })
                                  }
                                  className="min-h-[34px] py-1 pl-2 pr-8 text-xs"
                                >
                                  {TIER_ENTRIES.map(([val, meta]) => (
                                    <option key={val} value={val}>
                                      {meta.label}
                                    </option>
                                  ))}
                                </AppleSelect>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 历史训练消耗日志 */}
      {sortedLogs.length > 0 && (
        <section className="no-print space-y-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={1.75} aria-hidden="true" />
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              历史训练消耗日志（{sortedLogs.length} 条）
            </h3>
          </div>

          <div className="apple-surface-card overflow-hidden rounded-2xl bg-[var(--bg-surface)]">
            <div className="divide-y divide-[var(--separator)]">
              {sortedLogs.slice(0, 12).map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 text-xs tabular-nums text-[var(--text-secondary)]">
                        {log.date}
                      </span>
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        {log.dayTitle}
                      </span>
                    </div>
                    <div className="text-xs tabular-nums text-[var(--text-secondary)]">
                      完成 {log.completedExercises} 项 / {log.totalSets} 组 · 容量{' '}
                      {log.totalVolumeKg.toLocaleString()} kg · 约 {log.estimatedMinutes} 分钟 · 纸面{' '}
                      {log.grossNetKcal} kcal →{' '}
                      <strong className="text-[var(--accent-primary)]">
                        真实净增 +{log.effectiveNetKcal} kcal
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteTrainingLog(log.id)}
                    aria-label={`删除 ${log.date} ${log.dayTitle} 日志`}
                    className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--macro-fat)] hover:bg-[var(--macro-fat-tint)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 2024 Adult Compendium 升级版有氧计算器 */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              2024 升级版有氧净消耗 &amp; 饮食置换
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              采用 2024 Adult Compendium 净 MET（扣去 1.0 静息）、大体重单调亚线性修正并扣除 28% 能量代偿
            </p>
          </div>

          <button
            type="button"
            onClick={handleSyncCardio}
            className="no-print inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[#031A09] transition-[background-color,transform] duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.98] cursor-pointer"
          >
            {syncSavedToast ? (
              <>
                <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>已同步到主饮食方案</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>同步此有氧到我的方案</span>
              </>
            )}
          </button>
        </div>

        <div className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] p-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <div>
                <label
                  htmlFor={`${uid}-calc-activity`}
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  选择有氧项目（{plan.bmi >= 28 ? '当前 BMI≥28，建议优先标有“护膝低冲击”项目' : '按真实连续运动时长算，扣除休息时间'}）
                </label>
                <AppleSelect
                  id={`${uid}-calc-activity`}
                  value={calcActivityId}
                  onChange={(e) => setCalcActivityId(e.target.value)}
                  className="min-h-[42px]"
                >
                  {CARDIO_ACTIVITIES.map((a) => (
                    <option key={a.id} value={a.id}>
                      [{a.category}] {a.name} — {a.met2024} MET（
                      {a.impact === 'low' ? '护膝低冲击' : a.impact === 'medium' ? '中等冲击' : '高冲击'}）
                    </option>
                  ))}
                </AppleSelect>
                <div className="mt-1.5 text-xs text-[var(--text-secondary)]">
                  {selectedActivity.subLabel}
                  {selectedActivity.note ? ` · ${selectedActivity.note}` : ''}
                </div>
              </div>

              <div>
                <label
                  htmlFor={`${uid}-calc-minutes`}
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  每周累计做此时长：
                  <strong className="ml-1.5 text-base font-bold tabular-nums text-[var(--accent-primary)]">
                    {calcMinutes} 分钟/周
                  </strong>
                  <span className="ml-2 tabular-nums text-[var(--text-secondary)]">
                    （折合每天约 {Math.round(calcMinutes / 7)} 分钟）
                  </span>
                </label>
                <div className="rounded-xl bg-[var(--bg-elevated)] px-4 py-3">
                  <input
                    id={`${uid}-calc-minutes`}
                    type="range"
                    min={0}
                    max={420}
                    step={15}
                    value={calcMinutes}
                    onChange={(e) => setCalcMinutes(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                  <div className="mt-1.5 flex justify-between text-xs tabular-nums text-[var(--text-secondary)]">
                    <span>0 分</span>
                    <span>120 分（常规推荐）</span>
                    <span>240 分</span>
                    <span>420 分</span>
                  </div>
                </div>
              </div>

              {plan.bmi >= 28 && selectedActivity.impact === 'high' && (
                <div className="flex items-start gap-2 rounded-xl bg-[var(--macro-fat-tint)] p-3.5 text-xs leading-relaxed text-[var(--text-primary)]">
                  <ShieldAlert
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--macro-fat)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-semibold text-[var(--macro-fat)]">高冲击预警：</strong>
                    当前项目对膝踝负荷较高，体重 {profile.weightKg}kg 建议优先选平地快走、5% 爬坡走、室内单车或游泳。
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-4 lg:col-span-6">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[var(--bg-elevated)] p-4">
                  <div className="text-xs text-[var(--text-secondary)]">纸面净消耗（1小时 / 日均）</div>
                  <div className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                    {cardioStats.grossNetPerHour}{' '}
                    <span className="text-xs font-normal text-[var(--text-secondary)]">kcal/h</span>
                  </div>
                  <div className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                    日均 {cardioStats.grossNetDaily} kcal/天
                  </div>
                </div>

                <div className="rounded-xl bg-[var(--accent-tint)] p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
                    <Flame className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>扣 28% 代偿后真实净增</span>
                  </div>
                  <div className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--accent-primary)]">
                    {cardioStats.effectiveNetPerHour}{' '}
                    <span className="text-xs font-normal text-[var(--text-primary)]">kcal/h</span>
                  </div>
                  <div className="mt-1 text-xs font-medium tabular-nums text-[var(--text-primary)]">
                    日均真实净增 {cardioStats.effectiveNetDaily} kcal/天
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[var(--bg-elevated)] p-4">
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  按真实净增（+{cardioStats.effectiveNetDaily} kcal/天）每天最多可等量多吃：
                </div>
                <div className="mt-3 grid grid-cols-3 divide-x divide-[var(--separator)] rounded-xl bg-[var(--bg-surface)] py-3 text-center text-xs">
                  <div className="px-2">
                    <div className="text-base font-bold tabular-nums text-[var(--macro-carb)]">
                      +{foodExchange.riceGrams} g
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--text-secondary)]">熟米饭</div>
                  </div>
                  <div className="px-2">
                    <div className="text-base font-bold tabular-nums text-[var(--macro-protein)]">
                      +{foodExchange.leanMeatGrams} g
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--text-secondary)]">熟瘦肉</div>
                  </div>
                  <div className="px-2">
                    <div className="text-base font-bold tabular-nums text-[var(--accent-primary)]">
                      +{foodExchange.eggsCount} 个
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--text-secondary)]">水煮全蛋</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 恢复系统推荐二次确认弹窗（限域磨砂 Sheet） */}
      {showResetModal && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="确认恢复系统推荐"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowResetModal(false);
          }}
        >
          <div className="apple-glass-sheet w-full max-w-md rounded-2xl p-6">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                确认恢复系统推荐课表？
              </h3>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                aria-label="关闭确认框"
                className="rounded-full bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              恢复后将清空你当前自由编辑的训练日与动作配置，并自动关闭「自定义力训同步计入 TDEE」。历史已归档的训练消耗日志不会被删除。
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="min-h-[38px] rounded-xl bg-[var(--bg-elevated)] px-4 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-active)] cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetCustomTrainingPlan();
                  setShowResetModal(false);
                }}
                className="min-h-[38px] rounded-xl bg-[var(--macro-fat)] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                确认恢复
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
