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
import { CARDIO_ACTIVITIES } from './engine/cardio';
import { calculateNutritionPlan } from './engine/nutrition';
import { generateTrainingPlan } from './engine/training';
import { UserProfile, WeightLog } from './engine/types';

type TabKey = 'setup' | 'overview' | 'meals' | 'training' | 'progress' | 'knowledge';

const STORAGE_PROFILE_KEY = 'fitblueprint_profile_v1';
const STORAGE_LOGS_KEY = 'fitblueprint_logs_v1';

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

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || Number.isNaN(val) || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

function sanitizeProfile(raw: unknown): UserProfile {
  const base = PRESET_PROFILES[0].profile;
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;

  const waistRaw = r.waistCm;
  const waistCm =
    typeof waistRaw === 'number' && !Number.isNaN(waistRaw) && waistRaw >= 40 && waistRaw <= 180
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

function sanitizeLogs(raw: unknown): WeightLog[] {
  if (!Array.isArray(raw)) return PRESET_PROFILES[0].sampleLogs;
  const cleaned: WeightLog[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(rec.date)) continue;
    if (typeof rec.weightKg !== 'number' || Number.isNaN(rec.weightKg)) continue;
    if (rec.weightKg < 30 || rec.weightKg > 250) continue;
    const waistCm =
      typeof rec.waistCm === 'number' && !Number.isNaN(rec.waistCm) && rec.waistCm >= 40 && rec.waistCm <= 180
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

function loadInitialProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILE_KEY);
    if (raw) return sanitizeProfile(JSON.parse(raw));
  } catch {
    // ignore storage errors
  }
  return PRESET_PROFILES[0].profile;
}

function loadInitialLogs(): WeightLog[] {
  try {
    const raw = localStorage.getItem(STORAGE_LOGS_KEY);
    if (raw) return sanitizeLogs(JSON.parse(raw));
  } catch {
    // ignore storage errors
  }
  return PRESET_PROFILES[0].sampleLogs;
}

export function App() {
  const [profile, setProfile] = useState<UserProfile>(loadInitialProfile);
  const [logs, setLogs] = useState<WeightLog[]>(loadInitialLogs);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // ignore storage errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LOGS_KEY, JSON.stringify(logs));
    } catch {
      // ignore storage errors
    }
  }, [logs]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const nutritionPlan = useMemo(() => calculateNutritionPlan(profile), [profile]);
  const trainingPlan = useMemo(() => generateTrainingPlan(profile), [profile]);

  const handleSelectPreset = (preset: PresetProfileItem) => {
    setProfile(preset.profile);
    setLogs(preset.sampleLogs);
    showToast(`已切换示例：${preset.title}`);
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      profile,
      logs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FitBlueprint_${profile.name || 'plan'}_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('个人档案与打卡记录已导出 JSON');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (data?.profile && typeof data.profile === 'object') {
          setProfile(sanitizeProfile(data.profile));
          if (Array.isArray(data.logs)) setLogs(sanitizeLogs(data.logs));
          showToast('备份恢复成功');
        } else {
          showToast('备份文件缺少有效的档案字段');
        }
      } catch {
        showToast('备份文件格式有误，无法导入');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDefault = () => {
    setProfile(PRESET_PROFILES[0].profile);
    setLogs(PRESET_PROFILES[0].sampleLogs);
    showToast('已恢复默认示例配置');
  };

  const navItems: { id: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'setup', label: '1. 画像设置', icon: Sliders },
    { id: 'overview', label: '2. 方案总览', icon: LayoutDashboard },
    { id: 'meals', label: '3. 饮食与换算', icon: Utensils },
    { id: 'training', label: '4. 训练与有氧', icon: Dumbbell },
    { id: 'progress', label: '5. 打卡与校准', icon: LineChart },
    { id: 'knowledge', label: '6. 循证科普百科', icon: BookOpen },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* 顶部主导航 */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-black tracking-tight text-slate-900">FitBlueprint</h1>
                <span className="hidden rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 sm:inline-block">
                  科学循证 · 零登录纯本地
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                全人群科学减脂 / 身体重组 / 干净增肌执行系统
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              title="导出 JSON 备份"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">导出备份</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              title="导入 JSON 备份"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">导入</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleImportJson}
            />
            <button
              type="button"
              onClick={handleResetDefault}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              title="恢复默认示例"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* 6 大功能 Tabs */}
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2.5 sm:px-6">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Toast 提示 */}
      {toast && (
        <div className="no-print fixed right-4 bottom-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* 主体内容 */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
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
            trainingPlan={trainingPlan}
            onToggleSimpleMode={(val) => setProfile((p) => ({ ...p, simpleEstimateMode: val }))}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'meals' && <MealPlanBoard profile={profile} plan={nutritionPlan} />}

        {activeTab === 'training' && (
          <TrainingPlanBoard
            profile={profile}
            plan={nutritionPlan}
            trainingPlan={trainingPlan}
            onChangeThreeDaySplit={(pref) =>
              setProfile((p) => ({ ...p, threeDaySplitPreference: pref }))
            }
            onSyncCardioToProfile={(activityId, minutesPerWeek) => {
              setProfile((p) => ({ ...p, cardioActivityId: activityId, cardioMinutesPerWeek: minutesPerWeek }));
              showToast('有氧项目与时长已同步至总能量方案');
            }}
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

      <footer className="no-print border-t border-slate-200 bg-white px-4 py-5 text-center text-xs text-slate-500">
        <p>
          FitBlueprint · 基于 2023–2026 循证运动营养与抗阻训练共识（IOC REDs 2023、Adult Compendium 2024、Careau &amp; Pontzer 2021、Trommelen 2023、Robinson &amp; Pelland 2024）构建 · 所有个人数据仅存于本机浏览器
        </p>
        <p className="mt-1 text-[11px] text-slate-400">
          免责声明：本工具仅用于运动营养科普与个人日常规划参考，不构成医疗诊断或临床营养处方；孕产妇、未成年人、进食障碍史及慢性病患者请在医生或临床营养师指导下执行。
        </p>
      </footer>
    </div>
  );
}

export default App;
