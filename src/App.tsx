import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  Download,
  Dumbbell,
  LayoutDashboard,
  LineChart,
  RotateCcw,
  Sliders,
  Upload,
  Utensils,
} from 'lucide-react';
import { KnowledgeHub } from './components/KnowledgeHub';
import { MealPlanBoard } from './components/MealPlanBoard';
import { OnboardingWizard } from './components/OnboardingWizard';
import { OverviewDashboard } from './components/OverviewDashboard';
import { ProgressTracker } from './components/ProgressTracker';
import { TrainingPlanBoard } from './components/TrainingPlanBoard';
import { PRESET_PROFILES, PresetProfileItem } from './data/knowledge';
import { calculateNutritionPlan } from './engine/nutrition';
import {
  convertCustomPlanToTrainingPlan,
  summarizeCustomTrainingPlan,
} from './engine/strengthBurn';
import { generateTrainingPlan } from './engine/training';
import {
  CustomFoodItem,
  CustomTrainingPlanState,
  FoodDiaryEntry,
  TrainingCheckinsMap,
  TrainingSessionLog,
  UserProfile,
  WeightLog,
} from './engine/types';
import {
  STORAGE_CUSTOM_FOODS_KEY,
  STORAGE_CUSTOM_TRAINING_KEY,
  STORAGE_FOOD_DIARY_KEY,
  STORAGE_LOGS_KEY,
  STORAGE_PROFILE_KEY,
  STORAGE_SYNC_STRENGTH_TDEE_KEY,
  STORAGE_TRAINING_CHECKINS_KEY,
  STORAGE_TRAINING_LOGS_KEY,
  buildBackupPayloadV2,
  parseAndSanitizeBackup,
  readStorageJson,
  sanitizeCustomFoods,
  sanitizeCustomTrainingPlan,
  sanitizeFoodDiary,
  sanitizeLogs,
  sanitizeProfile,
  sanitizeTrainingCheckins,
  sanitizeTrainingLogs,
  writeStorageJson,
} from './utils/storage';

type TabKey = 'setup' | 'overview' | 'meals' | 'training' | 'progress' | 'knowledge';

function loadInitialProfile(): UserProfile {
  const raw = readStorageJson<unknown>(STORAGE_PROFILE_KEY, null);
  return raw ? sanitizeProfile(raw) : PRESET_PROFILES[0].profile;
}

function loadInitialLogs(): WeightLog[] {
  const raw = readStorageJson<unknown>(STORAGE_LOGS_KEY, null);
  return raw ? sanitizeLogs(raw) : PRESET_PROFILES[0].sampleLogs;
}

function loadInitialCustomFoods(): CustomFoodItem[] {
  return sanitizeCustomFoods(readStorageJson<unknown>(STORAGE_CUSTOM_FOODS_KEY, []));
}

function loadInitialFoodDiary(): FoodDiaryEntry[] {
  return sanitizeFoodDiary(readStorageJson<unknown>(STORAGE_FOOD_DIARY_KEY, []));
}

function loadInitialCustomTraining(): CustomTrainingPlanState | null {
  return sanitizeCustomTrainingPlan(readStorageJson<unknown>(STORAGE_CUSTOM_TRAINING_KEY, null));
}

function loadInitialTrainingLogs(): TrainingSessionLog[] {
  return sanitizeTrainingLogs(readStorageJson<unknown>(STORAGE_TRAINING_LOGS_KEY, []));
}

function loadInitialTrainingCheckins(): TrainingCheckinsMap {
  return sanitizeTrainingCheckins(readStorageJson<unknown>(STORAGE_TRAINING_CHECKINS_KEY, {}));
}

function loadInitialSyncStrength(): boolean {
  return readStorageJson<unknown>(STORAGE_SYNC_STRENGTH_TDEE_KEY, false) === true;
}

export function App() {
  const [profile, setProfile] = useState<UserProfile>(loadInitialProfile);
  const [logs, setLogs] = useState<WeightLog[]>(loadInitialLogs);
  const [customFoods, setCustomFoods] = useState<CustomFoodItem[]>(loadInitialCustomFoods);
  const [foodDiary, setFoodDiary] = useState<FoodDiaryEntry[]>(loadInitialFoodDiary);
  const [customTrainingPlan, setCustomTrainingPlan] = useState<CustomTrainingPlanState | null>(
    loadInitialCustomTraining
  );
  const [trainingLogs, setTrainingLogs] = useState<TrainingSessionLog[]>(loadInitialTrainingLogs);
  const [trainingCheckins, setTrainingCheckins] = useState<TrainingCheckinsMap>(
    loadInitialTrainingCheckins
  );
  const [syncCustomStrengthToTdee, setSyncCustomStrengthToTdee] = useState<boolean>(
    loadInitialSyncStrength
  );

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => writeStorageJson(STORAGE_PROFILE_KEY, profile), [profile]);
  useEffect(() => writeStorageJson(STORAGE_LOGS_KEY, logs), [logs]);
  useEffect(() => writeStorageJson(STORAGE_CUSTOM_FOODS_KEY, customFoods), [customFoods]);
  useEffect(() => writeStorageJson(STORAGE_FOOD_DIARY_KEY, foodDiary), [foodDiary]);
  useEffect(
    () => writeStorageJson(STORAGE_CUSTOM_TRAINING_KEY, customTrainingPlan),
    [customTrainingPlan]
  );
  useEffect(() => writeStorageJson(STORAGE_TRAINING_LOGS_KEY, trainingLogs), [trainingLogs]);
  useEffect(
    () => writeStorageJson(STORAGE_TRAINING_CHECKINS_KEY, trainingCheckins),
    [trainingCheckins]
  );
  useEffect(
    () => writeStorageJson(STORAGE_SYNC_STRENGTH_TDEE_KEY, syncCustomStrengthToTdee),
    [syncCustomStrengthToTdee]
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  };

  // 计算系统推荐计划、自定义力量摘要与联动后的全局营养/训练视图
  const systemTrainingPlan = useMemo(() => generateTrainingPlan(profile), [profile]);
  const customStrengthSummary = useMemo(
    () => summarizeCustomTrainingPlan(customTrainingPlan, profile.weightKg, profile.age),
    [customTrainingPlan, profile.weightKg, profile.age]
  );

  const nutritionPlan = useMemo(() => {
    const useCustom = syncCustomStrengthToTdee && Boolean(customTrainingPlan?.enabled);
    if (!useCustom) return calculateNutritionPlan(profile);
    return calculateNutritionPlan(profile, {
      customStrengthSessionEffectiveKcal: customStrengthSummary.avgEffectivePerSession,
      customStrengthWeeklyDays: customStrengthSummary.activeDayCount,
    });
  }, [profile, syncCustomStrengthToTdee, customTrainingPlan, customStrengthSummary]);

  const effectiveTrainingPlan = useMemo(() => {
    if (customTrainingPlan?.enabled) {
      return convertCustomPlanToTrainingPlan(
        customTrainingPlan,
        systemTrainingPlan,
        profile.weightKg,
        profile.age
      );
    }
    return systemTrainingPlan;
  }, [customTrainingPlan, systemTrainingPlan, profile.weightKg, profile.age]);

  const pauseCustomTrainingOnPresetSwitch = (): boolean => {
    const hadCustomOrSync = Boolean(customTrainingPlan?.enabled) || syncCustomStrengthToTdee;
    setSyncCustomStrengthToTdee(false);
    setCustomTrainingPlan((prev) => (prev ? { ...prev, enabled: false } : null));
    return hadCustomOrSync;
  };

  const handleSelectPreset = (preset: PresetProfileItem) => {
    const paused = pauseCustomTrainingOnPresetSwitch();
    setProfile(preset.profile);
    setLogs(preset.sampleLogs);
    showToast(
      paused
        ? `已切换示例：${preset.title}（已暂停自定义课表与 TDEE 同步）`
        : `已切换示例：${preset.title}`
    );
  };

  const handleResetDefault = () => {
    const paused = pauseCustomTrainingOnPresetSwitch();
    setProfile(PRESET_PROFILES[0].profile);
    setLogs(PRESET_PROFILES[0].sampleLogs);
    showToast(
      paused
        ? '已恢复默认示例配置（已暂停自定义课表与 TDEE 同步）'
        : '已恢复默认示例配置'
    );
  };

  const handleExportJson = () => {
    const payload = buildBackupPayloadV2({
      profile,
      logs,
      customFoods,
      foodDiary,
      customTrainingPlan,
      trainingLogs,
      trainingCheckins,
      syncCustomStrengthToTdee,
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FitBlueprint_${profile.name || 'plan'}_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('全站数据已导出 JSON（v2 备份，不含临时条码缓存）');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = JSON.parse(String(reader.result));
        const parsed = parseAndSanitizeBackup(raw);
        if (!parsed) {
          showToast('备份文件缺少有效的档案字段');
          return;
        }
        setProfile(parsed.profile);
        if (parsed.logs !== null) setLogs(parsed.logs);
        setCustomFoods(parsed.customFoods);
        setFoodDiary(parsed.foodDiary);
        setCustomTrainingPlan(parsed.customTrainingPlan);
        setTrainingLogs(parsed.trainingLogs);
        setTrainingCheckins(parsed.trainingCheckins);
        setSyncCustomStrengthToTdee(parsed.syncCustomStrengthToTdee);
        showToast(
          parsed.sourceVersion === 1
            ? '旧版 v1 备份已兼容恢复（新字段已自动补默认值）'
            : 'v2 完整备份恢复成功'
        );
      } catch {
        showToast('备份文件格式有误，无法导入');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveCustomFood = (food: CustomFoodItem) => {
    setCustomFoods((prev) => {
      const idx = prev.findIndex((f) => f.id === food.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = food;
        return copy;
      }
      return [food, ...prev];
    });
  };

  const handleDeleteCustomFood = (id: string) => {
    setCustomFoods((prev) => prev.filter((f) => f.id !== id));
  };

  const handleAddDiaryEntry = (entry: FoodDiaryEntry) => {
    setFoodDiary((prev) => [entry, ...prev]);
    showToast(`已记入：${entry.foodName}（${entry.kcal} kcal）`);
  };

  const handleUpdateDiaryAmount = (id: string, nextAmount: number) => {
    setFoodDiary((prev) =>
      prev.map((entry) => {
        if (entry.id !== id || entry.amount <= 0) return entry;
        const ratio = nextAmount / entry.amount;
        const r1 = (n: number) => Math.round(n * 10) / 10;
        return {
          ...entry,
          amount: nextAmount,
          kcal: Math.round(entry.kcal * ratio),
          carbs: r1(entry.carbs * ratio),
          protein: r1(entry.protein * ratio),
          fat: r1(entry.fat * ratio),
        };
      })
    );
  };

  const handleDeleteDiaryEntry = (id: string) => {
    setFoodDiary((prev) => prev.filter((e) => e.id !== id));
  };

  const handleClearDayDiary = (date: string) => {
    setFoodDiary((prev) => prev.filter((e) => e.date !== date));
    showToast(`已清空 ${date} 的自由饮食记录`);
  };

  const handleToggleExerciseCheckin = (date: string, checkinKey: string) => {
    setTrainingCheckins((prev) => {
      const list = prev[date] ?? [];
      const exists = list.includes(checkinKey);
      const nextList = exists ? list.filter((x) => x !== checkinKey) : [...list, checkinKey];
      return { ...prev, [date]: nextList };
    });
  };

  const navItems: {
    id: TabKey;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }[] = [
    { id: 'setup', label: '1. 画像设置', icon: Sliders },
    { id: 'overview', label: '2. 方案总览', icon: LayoutDashboard },
    { id: 'meals', label: '3. 饮食与换算', icon: Utensils },
    { id: 'training', label: '4. 训练与有氧', icon: Dumbbell },
    { id: 'progress', label: '5. 打卡与校准', icon: LineChart },
    { id: 'knowledge', label: '6. 循证科普百科', icon: BookOpen },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-[var(--accent-primary)] focus:px-3.5 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#031A09]"
      >
        跳至主内容
      </a>

      {/* Apple 暗色磨砂吸顶导航栏 + Segmented Control 主分页 */}
      <header className="no-print apple-glass-nav sticky top-0 z-30">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pt-3 pb-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--bg-surface)] text-[var(--accent-primary)]">
              <Activity className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1
                translate="no"
                className="text-[17px] leading-tight font-semibold tracking-tight text-[var(--text-primary)]"
              >
                FitBlueprint
              </h1>
              <p className="truncate text-xs text-[var(--text-secondary)]">
                全人群科学减脂与身体重组 · 零登录纯本地
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-[background-color,color] duration-150 ease-[var(--ease-apple)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer sm:px-3"
              aria-label="导出 JSON 备份"
              title="导出 JSON 备份（v2）"
            >
              <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden sm:inline">导出备份</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-[background-color,color] duration-150 ease-[var(--ease-apple)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer sm:px-3"
              aria-label="导入 JSON 备份"
              title="导入 JSON 备份（兼容 v1/v2）"
            >
              <Upload className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden sm:inline">导入</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              aria-label="选择 JSON 备份文件"
              className="hidden"
              onChange={handleImportJson}
            />
            <button
              type="button"
              onClick={handleResetDefault}
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg px-2 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-[background-color,color] duration-150 ease-[var(--ease-apple)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer"
              aria-label="恢复默认示例"
              title="恢复默认示例"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 6 大功能 Apple Segmented Control */}
        <div className="mx-auto max-w-6xl px-4 pb-3 sm:px-6">
          <nav
            aria-label="主功能导航"
            className="nav-scroll-clean flex w-full gap-1 overflow-x-auto rounded-xl bg-[var(--bg-surface)] p-1 lg:grid lg:grid-cols-6"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] px-3.5 py-1.5 text-[13px] transition-[background-color,color,box-shadow] duration-200 ease-[var(--ease-apple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.35),inset_0_0.5px_0_rgba(255,255,255,0.12)]'
                      : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'}`}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Toast 提示（限域磨砂 Popover） */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print apple-glass-popover fixed right-4 bottom-5 z-50 rounded-xl px-4 py-2.5 text-xs font-medium text-[var(--text-primary)]"
        >
          {toast}
        </div>
      )}

      {/* 主体内容 */}
      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'setup' && (
          <OnboardingWizard
            profile={profile}
            plan={nutritionPlan}
            onChange={setProfile}
            onSelectPreset={handleSelectPreset}
            onGoToOverview={() => setActiveTab('overview')}
          />
        )}

        {activeTab === 'overview' && (
          <OverviewDashboard
            profile={profile}
            plan={nutritionPlan}
            trainingPlan={effectiveTrainingPlan}
            onToggleSimpleMode={(val) => setProfile((p) => ({ ...p, simpleEstimateMode: val }))}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'meals' && (
          <MealPlanBoard
            profile={profile}
            plan={nutritionPlan}
            customFoods={customFoods}
            diaryEntries={foodDiary}
            onSaveCustomFood={handleSaveCustomFood}
            onDeleteCustomFood={handleDeleteCustomFood}
            onAddDiaryEntry={handleAddDiaryEntry}
            onUpdateDiaryAmount={handleUpdateDiaryAmount}
            onDeleteDiaryEntry={handleDeleteDiaryEntry}
            onClearDayDiary={handleClearDayDiary}
            onNotify={showToast}
          />
        )}

        {activeTab === 'training' && (
          <TrainingPlanBoard
            profile={profile}
            plan={nutritionPlan}
            systemTrainingPlan={systemTrainingPlan}
            customTrainingPlan={customTrainingPlan}
            trainingLogs={trainingLogs}
            trainingCheckins={trainingCheckins}
            syncCustomStrengthToTdee={syncCustomStrengthToTdee}
            onChangeThreeDaySplit={(pref) =>
              setProfile((p) => ({ ...p, threeDaySplitPreference: pref }))
            }
            onSyncCardioToProfile={(activityId, minutesPerWeek) => {
              setProfile((p) => ({
                ...p,
                cardioActivityId: activityId,
                cardioMinutesPerWeek: minutesPerWeek,
              }));
              showToast('有氧项目与时长已同步至总能量方案');
            }}
            onUpdateCustomTrainingPlan={setCustomTrainingPlan}
            onResetCustomTrainingPlan={() => {
              setCustomTrainingPlan(null);
              setSyncCustomStrengthToTdee(false);
              showToast('已恢复系统推荐课表并关闭自定义力训 TDEE 同步');
            }}
            onToggleSyncStrengthToTdee={(val) => {
              setSyncCustomStrengthToTdee(val);
              showToast(
                val
                  ? '已开启自定义力训净消耗同步至总览 TDEE'
                  : '已关闭自定义力训 TDEE 同步，恢复固定估算'
              );
            }}
            onToggleExerciseCheckin={handleToggleExerciseCheckin}
            onSaveTrainingLog={(log) => setTrainingLogs((prev) => [log, ...prev])}
            onDeleteTrainingLog={(id) =>
              setTrainingLogs((prev) => prev.filter((item) => item.id !== id))
            }
            onNotify={showToast}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressTracker
            profile={profile}
            plan={nutritionPlan}
            logs={logs}
            onAddLog={(newLog) => {
              const id = `log_${Date.now()}`;
              setLogs((prev) => {
                const filtered = prev.filter((x) => x.date !== newLog.date);
                return [...filtered, { ...newLog, id }];
              });
              showToast(`已记录 ${newLog.date}：${newLog.weightKg} kg`);
            }}
            onDeleteLog={(id) => setLogs((prev) => prev.filter((x) => x.id !== id))}
            onReplaceLogs={(next) => {
              setLogs(next);
              showToast(next.length > 0 ? '已载入演示打卡记录' : '已清空打卡记录');
            }}
            onApplyCalorieAdjustment={(delta) => {
              setProfile((p) => ({ ...p, calorieAdjustmentKcal: p.calorieAdjustmentKcal + delta }));
              showToast(`已应用热量校准 ${delta > 0 ? '+' : ''}${delta} kcal/天`);
            }}
            onResetCalorieAdjustment={() => {
              setProfile((p) => ({ ...p, calorieAdjustmentKcal: 0 }));
              showToast('已重置手动热量校准');
            }}
          />
        )}

        {activeTab === 'knowledge' && <KnowledgeHub />}
      </main>

      <footer className="no-print border-t border-[var(--separator-subtle)] bg-[var(--bg-canvas)] px-4 py-8 text-center text-xs leading-relaxed text-[var(--text-secondary)]">
        <div className="mx-auto max-w-4xl space-y-2">
          <p>
            <span translate="no" className="font-semibold text-[var(--text-primary)]">FitBlueprint</span> · 基于 2023–2026 循证运动营养与抗阻训练共识（IOC REDs 2023、Adult Compendium 2024、Careau &amp; Pontzer 2021、Trommelen 2023、Robinson &amp; Pelland 2024）构建 · 所有个人数据仅存于本机浏览器
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            免责声明：本工具仅用于运动营养科普与个人日常规划参考，不构成医疗诊断或临床营养处方；孕产妇、未成年人、进食障碍史及慢性病患者请在医生或临床营养师指导下执行。
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
