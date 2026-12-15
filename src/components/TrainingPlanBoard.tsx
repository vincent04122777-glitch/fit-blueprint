import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  Clock,
  Dumbbell,
  Flame,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  CARDIO_ACTIVITIES,
  calcCardioKcal,
  calcFoodExchangeFromEffectiveKcal,
  getCardioById,
} from '../engine/cardio';
import { NutritionPlan, TrainingPlan, UserProfile } from '../engine/types';

interface TrainingPlanBoardProps {
  profile: UserProfile;
  plan: NutritionPlan;
  trainingPlan: TrainingPlan;
  onChangeThreeDaySplit: (pref: 'full_body' | 'ppl') => void;
  onSyncCardioToProfile: (activityId: string, minutesPerWeek: number) => void;
}

export const TrainingPlanBoard: React.FC<TrainingPlanBoardProps> = ({
  profile,
  plan,
  trainingPlan,
  onChangeThreeDaySplit,
  onSyncCardioToProfile,
}) => {
  // 动作替换索引映射（key = dayId + '_' + exerciseId）
  const [altIndexMap, setAltIndexMap] = useState<Record<string, number>>({});

  // 组间休息倒计时器
  const [timerSec, setTimerSec] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [timerLabel, setTimerLabel] = useState<string>('');

  // 有氧计算器局部试算状态（初始化跟随 profile）
  const [calcActivityId, setCalcActivityId] = useState<string>(profile.cardioActivityId);
  const [calcMinutes, setCalcMinutes] = useState<number>(profile.cardioMinutesPerWeek || 120);
  const [syncSavedToast, setSyncSavedToast] = useState<boolean>(false);

  useEffect(() => {
    setCalcActivityId(profile.cardioActivityId);
    setCalcMinutes(profile.cardioMinutesPerWeek);
  }, [profile.cardioActivityId, profile.cardioMinutesPerWeek]);

  useEffect(() => {
    if (!timerRunning || timerSec <= 0) {
      if (timerSec <= 0 && timerRunning) {
        setTimerRunning(false);
      }
      return;
    }
    const id = window.setInterval(() => {
      setTimerSec((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerSec]);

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

  return (
    <div className="space-y-6">
      {/* 顶部力量训练概览 + 浮窗/固定倒计时条 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <Dumbbell className="h-5 w-5 text-indigo-600" />
              <h2 className="text-xl font-extrabold text-slate-900">{trainingPlan.splitTitle}</h2>
              {trainingPlan.isMedMode && (
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
                  MED 最小有效剂量保肌
                </span>
              )}
            </div>
            <p className="mt-1 text-sm font-medium text-slate-700">{trainingPlan.splitSummary}</p>
            <p className="mt-2 rounded-xl bg-indigo-50/70 p-3 text-xs leading-relaxed text-indigo-950">
              <strong>科学依据：</strong>
              {trainingPlan.scienceRationale}
            </p>
          </div>

          {profile.daysPerWeek === 3 && profile.trainingPlace !== 'none' && (
            <div className="no-print flex flex-col items-end gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500">3天分化偏好切换</span>
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => onChangeThreeDaySplit('full_body')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    profile.threeDaySplitPreference !== 'ppl'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  全身三练（高频率推荐）
                </button>
                <button
                  type="button"
                  onClick={() => onChangeThreeDaySplit('ppl')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    profile.threeDaySplitPreference === 'ppl'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  经典推拉腿
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
            {trainingPlan.doubleProgressionGuide}
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
            {trainingPlan.cardioBaselineGuide}
          </div>
        </div>
      </div>

      {/* 组间休息倒计时控制面板（有动作时展示） */}
      {trainingPlan.days.length > 0 && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <Clock className="h-5 w-5 text-indigo-600" />
            <div>
              <div className="text-xs font-bold text-indigo-950">
                组间休息计时器 {timerLabel ? `· ${timerLabel}` : '（点击任意动作右侧休息秒数启动）'}
              </div>
              <div className="text-[11px] text-indigo-800">
                大肌群复合建议 120–180s，小肌群孤立建议 60–90s；未喘匀前不要匆忙开下一组
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`min-w-[68px] text-center font-mono text-xl font-black tabular-nums ${
                timerSec > 0 ? 'text-indigo-700' : 'text-slate-400'
              }`}
            >
              {formatTimer(timerSec)}
            </span>
            {[60, 90, 120, 180].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => startRestTimer(sec, `${sec}秒快捷倒计时`)}
                className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
              >
                {sec}s
              </button>
            ))}
            {timerSec > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="rounded-lg bg-indigo-600 p-1.5 text-white hover:bg-indigo-700 cursor-pointer"
                  aria-label={timerRunning ? '暂停' : '继续'}
                >
                  {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSec(0);
                  }}
                  className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                  aria-label="重置"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* 训练日程卡片 */}
      {trainingPlan.days.length > 0 && (
        <div className="grid gap-5 lg:grid-cols-2">
          {trainingPlan.days.map((day) => (
            <div
              key={day.id}
              className="print-card flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="mb-3 flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">{day.dayTitle}</h3>
                  <p className="text-xs text-slate-500">{day.subtitle}</p>
                </div>
                <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                  约 {day.estimatedMinutes} 分钟
                </span>
              </div>

              <div className="space-y-3">
                {day.exercises.map((ex, idx) => {
                  const choices = [ex.name, ...ex.alternatives];
                  const activeIdx = altIndexMap[`${day.id}_${ex.id}`] ?? 0;
                  const activeName = choices[activeIdx];

                  return (
                    <div
                      key={ex.id}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 transition hover:border-indigo-200"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                            {idx + 1}
                          </span>
                          <div>
                            <div className="text-sm font-bold text-slate-900">{activeName}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500">
                              目标肌群：{ex.muscleGroup} · 关节活动：{ex.jointAction}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => cycleExercise(day.id, ex.id, choices.length)}
                          className="no-print inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 cursor-pointer"
                          title={`共 ${choices.length} 个等价替代动作，点击切换`}
                        >
                          <ArrowLeftRight className="h-3 w-3" />
                          换动作 ({activeIdx + 1}/{choices.length})
                        </button>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-md bg-white px-2 py-0.5 font-bold text-slate-800 border border-slate-200 tabular-nums">
                          {ex.sets} 组 × {ex.reps} 次
                        </span>
                        <span className="rounded-md bg-indigo-100 px-2 py-0.5 font-semibold text-indigo-800">
                          留余力 RIR {ex.rir}
                        </span>
                        <button
                          type="button"
                          onClick={() => startRestTimer(ex.restSec, activeName)}
                          className="no-print rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer tabular-nums"
                        >
                          ⏱ 休息 {ex.restSec}s
                        </button>
                      </div>

                      {ex.stretchHighlight && (
                        <div className="mt-2 text-[11px] font-medium text-amber-800">
                          {ex.stretchHighlight}
                        </div>
                      )}
                      {ex.safetyNote && (
                        <div className="mt-1 flex items-center gap-1 text-[11px] font-medium text-rose-700">
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                          {ex.safetyNote}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 2024 Adult Compendium 升级版有氧消耗与食物置换计算器 */}
      <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-emerald-600" />
              <h3 className="text-lg font-extrabold text-slate-900">
                2024 升级版有氧净消耗 &amp; 饮食置换计算器
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              已采用 2024 Adult Compendium 净 MET（扣去1.0静息）、大体重单调递增亚线性修正，并扣除 28% 能量代偿（Careau &amp; Pontzer 2021）
            </p>
          </div>

          <button
            type="button"
            onClick={handleSyncCardio}
            className="no-print inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            {syncSavedToast ? '已同步到主饮食方案 ✓' : '同步此有氧到我的方案'}
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                选择有氧项目（{plan.bmi >= 28 ? '当前 BMI≥28，建议优先标有“护膝低冲击”项目' : '按真实连续运动时长算，扣除休息时间'}）
              </label>
              <select
                value={calcActivityId}
                onChange={(e) => setCalcActivityId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
              >
                {CARDIO_ACTIVITIES.map((a) => (
                  <option key={a.id} value={a.id}>
                    [{a.category}] {a.name} — {a.met2024} MET（
                    {a.impact === 'low' ? '护膝低冲击' : a.impact === 'medium' ? '中等冲击' : '高冲击'}）
                  </option>
                ))}
              </select>
              <div className="mt-1.5 text-xs text-slate-500">
                {selectedActivity.subLabel}
                {selectedActivity.note ? ` · ${selectedActivity.note}` : ''}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                每周累计做此时长：
                <strong className="ml-1 text-base text-emerald-700 tabular-nums">
                  {calcMinutes} 分钟/周
                </strong>
                <span className="ml-2 text-slate-500">
                  （折合每天约 {Math.round(calcMinutes / 7)} 分钟）
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={420}
                step={15}
                value={calcMinutes}
                onChange={(e) => setCalcMinutes(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
              <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                <span>0 分钟</span>
                <span>120 分钟（常规推荐）</span>
                <span>240 分钟</span>
                <span>420 分钟</span>
              </div>
            </div>

            {plan.bmi >= 28 && selectedActivity.impact === 'high' && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <strong>高冲击预警：</strong>当前项目对膝踝负荷较高，体重 {profile.weightKg}kg 建议优先选平地快走、5% 爬坡走、室内单车或游泳。
              </div>
            )}
          </div>

          <div className="space-y-4 lg:col-span-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-4">
                <div className="text-xs text-slate-500">纸面净消耗（1小时 / 日均）</div>
                <div className="mt-1 text-xl font-extrabold tabular-nums text-slate-700">
                  {cardioStats.grossNetPerHour} kcal/h
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  日均 {cardioStats.grossNetDaily} kcal/天
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="flex items-center gap-1 text-xs font-bold text-emerald-900">
                  <Flame className="h-3.5 w-3.5 text-emerald-600" />
                  扣28%代偿后真实净增
                </div>
                <div className="mt-1 text-xl font-black tabular-nums text-emerald-700">
                  {cardioStats.effectiveNetPerHour} kcal/h
                </div>
                <div className="text-xs font-semibold text-emerald-800 tabular-nums">
                  日均真实净增 {cardioStats.effectiveNetDaily} kcal/天
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="text-xs font-bold text-slate-800">
                如果你原本无有氧太饿，按真实净增（+{cardioStats.effectiveNetDaily} kcal/天）每天最多可多吃：
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-white p-2 border border-slate-200">
                  <div className="font-black text-amber-600 text-sm tabular-nums">
                    +{foodExchange.riceGrams} g
                  </div>
                  <div className="text-[11px] text-slate-500">熟米饭</div>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-200">
                  <div className="font-black text-indigo-600 text-sm tabular-nums">
                    +{foodExchange.leanMeatGrams} g
                  </div>
                  <div className="text-[11px] text-slate-500">熟瘦肉</div>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-200">
                  <div className="font-black text-emerald-600 text-sm tabular-nums">
                    +{foodExchange.eggsCount} 个
                  </div>
                  <div className="text-[11px] text-slate-500">水煮全蛋</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
