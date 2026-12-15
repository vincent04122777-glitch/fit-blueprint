import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Download,
  Flame,
  ImageDown,
  Printer,
  ShieldCheck,
  Target,
  TrendingDown,
  X,
} from 'lucide-react';
import { downloadDataUrl, renderPlanCardToDataUrl } from '../engine/exportCard';
import { NutritionPlan, TrainingPlan, UserProfile } from '../engine/types';

interface OverviewDashboardProps {
  profile: UserProfile;
  plan: NutritionPlan;
  trainingPlan: TrainingPlan;
  onToggleSimpleMode: (val: boolean) => void;
  onNavigateTab: (tab: 'meals' | 'training' | 'progress' | 'knowledge') => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  profile,
  plan,
  trainingPlan,
  onToggleSimpleMode,
  onNavigateTab,
}) => {
  const hasStrength = profile.trainingPlace !== 'none' && profile.daysPerWeek > 0;
  const maxBar = Math.max(plan.tdeeTraining, plan.targetTrainingKcal, 1);
  const [cardPreviewUrl, setCardPreviewUrl] = useState<string | null>(null);

  const handleOpenPngCard = () => {
    const url = renderPlanCardToDataUrl(profile, plan, trainingPlan);
    setCardPreviewUrl(url);
  };

  const handleDownloadPngCard = () => {
    if (!cardPreviewUrl) return;
    const safeName = (profile.name || 'my-plan').replace(/[\\/:*?"<>|]/g, '_');
    downloadDataUrl(
      cardPreviewUrl,
      `FitBlueprint_${safeName}_${new Date().toISOString().slice(0, 10)}.png`
    );
  };

  return (
    <div className="space-y-6">
      {/* 顶部个人方案头卡 + 打印 + 估算模式切换 */}
      <div className="print-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-extrabold text-slate-900">
              {profile.name || '我的'} · 专属科学执行蓝图
            </h2>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
              {profile.goal === 'cut'
                ? '科学减脂'
                : profile.goal === 'recomp'
                ? '身体重组（减脂+增肌）'
                : '干净增肌'}
            </span>
            {plan.redsTriggered ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                <AlertTriangle className="h-3.5 w-3.5" /> REDs 安全底线锁已激活
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700">
                <ShieldCheck className="h-3.5 w-3.5" /> 能量可用性处于安全范围
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            {profile.sex === 'male' ? '男' : '女'} · {profile.age}岁 · {profile.heightCm}cm ·{' '}
            {profile.weightKg}kg（BMI {plan.bmi} · {plan.bmiCategory}） · 估算体脂{' '}
            {plan.estimatedBodyFatPct}%（去脂体重 {plan.ffmKg} kg）
            {plan.whtr !== undefined ? ` · 腰高比 ${plan.whtr}` : ''}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
            <input
              type="checkbox"
              checked={profile.simpleEstimateMode}
              onChange={(e) => onToggleSimpleMode(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600"
            />
            外食简算缓冲（-8%）
          </label>
          <button
            type="button"
            onClick={handleOpenPngCard}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 cursor-pointer"
          >
            <ImageDown className="h-4 w-4" />
            保存方案长图 (PNG)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            打印一页纸方案
          </button>
        </div>
      </div>

      {/* 四大 KPI 卡片 */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="print-card rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
            <span>{hasStrength ? '力训日目标摄入' : '每日目标摄入'}</span>
            <Flame className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-black tabular-nums text-slate-900">
            {plan.targetTrainingKcal} <span className="text-sm font-semibold text-slate-500">kcal</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-600">
            {hasStrength
              ? `休息日：${plan.targetRestKcal} kcal`
              : `安全底线：≥ ${plan.minSafeKcal} kcal`}
            {profile.calorieAdjustmentKcal !== 0 &&
              `（含校准 ${profile.calorieAdjustmentKcal > 0 ? '+' : ''}${profile.calorieAdjustmentKcal}）`}
          </div>
        </div>

        <div className="print-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">每日蛋白质目标</div>
          <div className="mt-2 text-3xl font-black tabular-nums text-indigo-700">
            {plan.trainingDay.proteinG} <span className="text-sm font-semibold text-slate-500">g</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-600">
            按锚定体重 {plan.anchorWeightKg} kg × {plan.proteinPerKgAnchor} g/kg
            {plan.bmi > 25 ? '（肥胖去脂锚定不虚高）' : ''}
          </div>
        </div>

        <div className="print-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">
            {hasStrength ? '每日碳水目标（力训日）' : '每日碳水目标'}
          </div>
          <div className="mt-2 text-3xl font-black tabular-nums text-amber-600">
            {plan.trainingDay.carbsG} <span className="text-sm font-semibold text-slate-500">g</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-600">
            {hasStrength
              ? `休息日碳水：${plan.restDay.carbsG} g（主要放正餐与练后）`
              : '优先高饱腹淀粉主食（米饭/土豆/红薯/燕麦）'}
          </div>
        </div>

        <div className="print-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">每日脂肪配额</div>
          <div className="mt-2 text-3xl font-black tabular-nums text-rose-600">
            {plan.trainingDay.fatG} <span className="text-sm font-semibold text-slate-500">g</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-600">
            动态 {plan.fatPerKgAnchor} g/kg（不写死 50/60g），可用免称油实操法
          </div>
        </div>
      </div>

      {/* 能量消耗构成拆解 + 护栏提示 */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="print-card rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <h3 className="text-base font-bold text-slate-900">能量代谢拆分与安全底线透视</h3>
          <p className="mt-1 text-xs text-slate-500">
            已升级分级 NEAT（替代 BMR÷0.7）及 2024 有氧净耗能（已扣除约 28% 身体能量代偿）
          </p>

          <div className="mt-5 space-y-3.5">
            {[
              {
                label: '基础代谢 BMR（Mifflin-St Jeor）',
                val: plan.bmr,
                color: 'bg-slate-700',
              },
              {
                label: `无运动日常总消耗（×${plan.neatMultiplier} 分级 NEAT）`,
                val: plan.sedentaryTdee,
                color: 'bg-sky-600',
              },
              {
                label: hasStrength
                  ? `力训日总消耗（含力训 +${plan.strengthKcalPerSession} & 真实净有氧 +${plan.dailyCardioEffectiveKcal}）`
                  : `每日总消耗（含真实净有氧 +${plan.dailyCardioEffectiveKcal}）`,
                val: plan.tdeeTraining,
                color: 'bg-indigo-600',
              },
              {
                label: hasStrength ? '力训日实际应吃热量' : '每日实际应吃热量',
                val: plan.targetTrainingKcal,
                color: 'bg-emerald-600',
              },
              {
                label: 'REDs 生理安全底线（BMR & 30 kcal/kg FFM）',
                val: plan.minSafeKcal,
                color: 'bg-amber-500',
              },
            ].map((row) => (
              <div key={row.label}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-medium text-slate-700">{row.label}</span>
                  <span className="font-bold tabular-nums text-slate-900">{row.val} kcal</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${row.color}`}
                    style={{ width: `${Math.min(100, Math.round((row.val / maxBar) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {plan.dailyCardioGrossNetKcal > 0 && (
            <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              注：当前有氧日均纸面净消耗为 <strong>{plan.dailyCardioGrossNetKcal} kcal/天</strong>，扣除人体 ~28% 能量代偿后，计入 TDEE 的真实净增消耗为{' '}
              <strong className="text-emerald-700">{plan.dailyCardioEffectiveKcal} kcal/天</strong>。
            </div>
          )}
        </div>

        {/* 周期路线图与特别提示 */}
        <div className="print-card flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div className="space-y-4">
            <h3 className="text-base font-bold text-slate-900">周期路线图与关键护栏</h3>

            <div className="flex items-start gap-3 rounded-xl bg-emerald-50/70 p-3.5">
              <TrendingDown className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div className="text-xs leading-relaxed text-slate-700">
                <div className="font-bold text-slate-900">预期变化速度</div>
                {plan.expectedWeeklyRateText}
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-indigo-50/70 p-3.5">
              <Target className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
              <div className="text-xs leading-relaxed text-slate-700">
                <div className="font-bold text-slate-900">阶段终点联合判断</div>
                {plan.endpointGuidance}
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5">
              <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-slate-600" />
              <div className="text-xs leading-relaxed text-slate-700">
                <div className="font-bold text-slate-900">周期化饮食休息（防代谢适应）</div>
                {plan.dietBreakTip}
              </div>
            </div>
          </div>

          <div className="no-print mt-5 grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onNavigateTab('meals')}
              className="rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 cursor-pointer"
            >
              查看今日怎么吃 →
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('training')}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50 cursor-pointer"
            >
              {trainingPlan.weeklyDays > 0 ? '查看训练计划 →' : '查看有氧置换 →'}
            </button>
          </div>
        </div>
      </div>

      {/* 个性化科学提示列表 */}
      {plan.warnings.length > 0 && (
        <div className="print-card space-y-2.5 rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            个性化安全与纠偏提示（根据您的当前指标自动生成）
          </div>
          <ul className="space-y-1.5 text-xs leading-relaxed text-amber-950">
            {plan.warnings.map((w, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 高清方案长图预览与下载弹窗 */}
      {cardPreviewUrl && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="高清方案长图预览"
        >
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">高清个人方案长图已生成（1800px 超清）</h3>
                <p className="text-[11px] text-slate-500">
                  手机端可直接长按图片保存到相册，电脑端可点击右侧一键下载 PNG
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPngCard}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  一键下载 PNG
                </button>
                <button
                  type="button"
                  onClick={() => setCardPreviewUrl(null)}
                  className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                  aria-label="关闭预览"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="overflow-y-auto bg-slate-100 p-4 text-center">
              <img
                src={cardPreviewUrl}
                alt="FitBlueprint 个人健身减脂方案长图"
                className="mx-auto w-full max-w-[680px] rounded-xl shadow-md"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
