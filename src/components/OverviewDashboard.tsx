import React, { useEffect, useId, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  ChevronRight,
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
  const uid = useId();
  const hasStrength = plan.hasStrengthTraining;
  const maxBar = Math.max(plan.tdeeTraining, plan.targetTrainingKcal, plan.minSafeKcal, 1);
  const redsPct = Math.min(100, Math.max(0, (plan.minSafeKcal / maxBar) * 100));
  const intakePct = Math.min(100, Math.max(0, (plan.targetTrainingKcal / maxBar) * 100));
  const [cardPreviewUrl, setCardPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!cardPreviewUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCardPreviewUrl(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cardPreviewUrl]);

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

  const goalLabel =
    profile.goal === 'cut'
      ? '科学减脂'
      : profile.goal === 'recomp'
      ? '身体重组（减脂+增肌）'
      : '干净增肌';

  const macroRows = [
    {
      label: '每日蛋白质目标',
      value: plan.trainingDay.proteinG,
      sub: `锚定 ${plan.anchorWeightKg} kg × ${plan.proteinPerKgAnchor} g/kg${
        plan.bmi > 25 ? '（肥胖去脂锚定不虚高）' : ''
      }`,
      dotColor: 'var(--macro-protein)',
    },
    {
      label: hasStrength ? '每日碳水目标（力训日）' : '每日碳水目标',
      value: plan.trainingDay.carbsG,
      sub: hasStrength
        ? `休息日 ${plan.restDay.carbsG} g（主要放正餐与练后）`
        : '优先高饱腹淀粉主食（米饭/土豆/红薯/燕麦）',
      dotColor: 'var(--macro-carb)',
    },
    {
      label: '每日脂肪配额',
      value: plan.trainingDay.fatG,
      sub: `动态 ${plan.fatPerKgAnchor} g/kg（不写死 50/60g），可用免称油实操法`,
      dotColor: 'var(--macro-fat)',
    },
  ];

  const metabolismRows = [
    {
      label: '基础代谢 BMR（Mifflin-St Jeor）',
      val: plan.bmr,
      color: '#636366',
    },
    {
      label: `无运动日常总消耗（×${plan.neatMultiplier} 分级 NEAT）`,
      val: plan.sedentaryTdee,
      color: '#8E8E93',
    },
    {
      label: hasStrength
        ? `力训日总消耗（含${
            plan.strengthKcalSource === 'custom' ? '自定义力训净增' : '力训'
          } +${plan.strengthKcalPerSession} & 真实净有氧 +${plan.dailyCardioEffectiveKcal}）`
        : `每日总消耗（含真实净有氧 +${plan.dailyCardioEffectiveKcal}）`,
      val: plan.tdeeTraining,
      color: 'var(--macro-protein)',
      isRedsFloor: false,
    },
    {
      label: hasStrength ? '力训日实际应吃热量' : '每日实际应吃热量',
      val: plan.targetTrainingKcal,
      color: 'var(--accent-primary)',
      isRedsFloor: false,
    },
    {
      label: 'REDs 生理安全底线（BMR & 30 kcal/kg FFM）',
      val: plan.minSafeKcal,
      color: 'var(--status-warn)',
      isRedsFloor: true,
    },
  ];

  return (
    <div className="space-y-8">
      {/* 顶部大标题与核心操作区：直接落于纯黑画布，无外框包裹 */}
      <section className="print-card flex flex-wrap items-end justify-between gap-5 pt-1">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
            <span className="text-[var(--accent-primary)]">{goalLabel}</span>
            <span className="text-[var(--text-tertiary)]" aria-hidden="true">·</span>
            {plan.redsTriggered ? (
              <span className="inline-flex items-center gap-1.5 text-[var(--status-warn)]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                REDs 安全底线锁已激活
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" strokeWidth={1.75} aria-hidden="true" />
                能量可用性处于安全范围
              </span>
            )}
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-[30px]">
            {profile.name || '我的'} · 专属科学执行蓝图
          </h2>

          <p className="text-sm tabular-nums text-[var(--text-secondary)]">
            {profile.sex === 'male' ? '男' : '女'} · {profile.age} 岁 · {profile.heightCm} cm ·{' '}
            {profile.weightKg} kg（BMI {plan.bmi} {plan.bmiCategory}） · 估算体脂{' '}
            {plan.estimatedBodyFatPct}%（去脂体重 {plan.ffmKg} kg）
            {plan.whtr !== undefined ? ` · 腰高比 ${plan.whtr}` : ''}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          {/* 外食简算缓冲：Apple Switch 控件 */}
          <label htmlFor={`${uid}-simple-mode`} className="flex min-h-[42px] cursor-pointer items-center gap-3 rounded-xl bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-elevated)]">
            <span>外食简算缓冲（-8%）</span>
            <span className="relative inline-flex shrink-0 items-center">
              <input
                id={`${uid}-simple-mode`}
                name="simpleEstimateMode"
                type="checkbox"
                checked={profile.simpleEstimateMode}
                onChange={(e) => onToggleSimpleMode(e.target.checked)}
                className="peer sr-only"
              />
              <span className="h-6 w-11 rounded-full bg-[#39393D] transition-colors duration-200 ease-[var(--ease-apple)] peer-checked:bg-[var(--accent-primary)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--accent-primary)]/60" />
              <span className="pointer-events-none absolute left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[var(--ease-apple)] peer-checked:translate-x-5" />
            </span>
          </label>

          <button
            type="button"
            onClick={handleOpenPngCard}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[#031A09] transition-[background-color,transform] duration-150 ease-[var(--ease-apple)] hover:bg-[var(--accent-hover)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/70 cursor-pointer"
          >
            <ImageDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>保存方案长图 (PNG)</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-[background-color,transform] duration-150 ease-[var(--ease-apple)] hover:bg-[var(--bg-elevated)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 cursor-pointer"
          >
            <Printer className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.75} aria-hidden="true" />
            <span>打印一页纸方案</span>
          </button>
        </div>
      </section>

      {/* 核心营养模块：非对称 1 主（热量大锚点）+ 3 辅（Inset Grouped 宏量营养素） */}
      <section aria-label="核心营养指标" className="grid gap-5 lg:grid-cols-12">
        {/* 主热量卡片 */}
        <div className="print-card apple-surface-card flex flex-col justify-between rounded-2xl bg-[var(--bg-surface)] p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[var(--text-secondary)]">
                {hasStrength ? '力训日目标摄入热量' : '每日目标摄入热量'}
              </span>
              <Flame className="h-5 w-5 text-[var(--accent-primary)]" strokeWidth={1.75} aria-hidden="true" />
            </div>

            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-[42px] leading-none font-bold tracking-tight tabular-nums text-[var(--text-primary)] sm:text-[46px]">
                {plan.targetTrainingKcal}
              </span>
              <span className="text-base font-medium text-[var(--text-secondary)]">kcal</span>
            </div>

            <p className="mt-2.5 text-sm tabular-nums text-[var(--text-secondary)]">
              {hasStrength
                ? `休息日目标：${plan.targetRestKcal} kcal`
                : `安全底线：≥ ${plan.minSafeKcal} kcal`}
              {profile.calorieAdjustmentKcal !== 0 &&
                `（含校准 ${profile.calorieAdjustmentKcal > 0 ? '+' : ''}${profile.calorieAdjustmentKcal}）`}
            </p>
          </div>

          {/* 极克制热量相对 TDEE 与 REDs 底线比例尺 */}
          <div className="mt-6 border-t border-[var(--separator)] pt-4">
            <div className="mb-2 flex items-center justify-between text-xs tabular-nums text-[var(--text-secondary)]">
              <span>占总消耗 {Math.round((plan.targetTrainingKcal / Math.max(plan.tdeeTraining, 1)) * 100)}%</span>
              <span className="text-[var(--status-warn)]">REDs 底线 {plan.minSafeKcal} kcal</span>
            </div>
            <div className="relative h-2.5 w-full rounded-full bg-[var(--bg-elevated)]">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-300 ease-[var(--ease-apple)]"
                style={{ width: `${intakePct}%` }}
              />
              <div
                className="pointer-events-none absolute -top-1 -bottom-1 w-0.5 rounded-full bg-[var(--status-warn)]"
                style={{ left: `${redsPct}%` }}
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* 右侧三大宏量营养素：Inset Grouped 无硬框分组块 */}
        <div className="print-card apple-surface-card flex flex-col justify-center rounded-2xl bg-[var(--bg-surface)] px-6 py-2 lg:col-span-7">
          {macroRows.map((row, idx) => (
            <React.Fragment key={row.label}>
              {idx > 0 && <div className="ml-4 h-px bg-[var(--separator)]" aria-hidden="true" />}
              <div className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: row.dotColor }}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-semibold text-[var(--text-primary)]">{row.label}</span>
                  </div>
                  <p className="mt-1 pl-[18px] text-xs leading-relaxed text-[var(--text-secondary)]">
                    {row.sub}
                  </p>
                </div>

                <div className="shrink-0 pl-[18px] text-right sm:pl-0">
                  <span className="text-[28px] leading-none font-bold tracking-tight tabular-nums text-[var(--text-primary)] sm:text-[32px]">
                    {row.value}
                  </span>
                  <span className="ml-1 text-sm font-medium text-[var(--text-secondary)]">g</span>
                </div>
              </div>
            </React.Fragment>
          ))}
        </div>
      </section>

      {/* 能量代谢拆解 + 周期路线图：纯黑画布分区大标题 + 无外框 #1C1C1E 模块 */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="flex min-w-0 flex-col lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              能量代谢拆分与安全底线
            </h3>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium tabular-nums text-[var(--status-warn)]">
              <span className="h-2 w-2 rounded-full bg-[var(--status-warn)]" aria-hidden="true" />
              REDs 参考刻度：{plan.minSafeKcal} kcal
            </span>
          </div>

          <div className="print-card apple-surface-card flex-1 rounded-2xl bg-[var(--bg-surface)] p-6">
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              采用分级 NEAT（替代 BMR÷0.7）与 2024 有氧净耗能（已扣除约 28% 身体能量代偿）。
            </p>

            {/* 每条轨道内部独立标记 REDs 垂直刻度，绝不穿过上方文字 */}
            <div className="mt-5 space-y-4">
              {metabolismRows.map((row) => (
                <div key={row.label}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs">
                    <span className="font-medium text-[var(--text-secondary)]">{row.label}</span>
                    <span className="shrink-0 font-semibold tabular-nums text-[var(--text-primary)]">
                      {row.val} kcal
                    </span>
                  </div>
                  <div className="relative h-2 w-full rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full transition-[width] duration-300 ease-[var(--ease-apple)]"
                      style={{
                        width: `${Math.min(100, Math.round((row.val / maxBar) * 100))}%`,
                        backgroundColor: row.color,
                      }}
                    />
                    {!row.isRedsFloor && (
                      <div
                        className="pointer-events-none absolute -top-0.5 -bottom-0.5 w-0.5 rounded-full bg-[var(--status-warn)]"
                        style={{ left: `${redsPct}%` }}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>

            {plan.dailyCardioGrossNetKcal > 0 && (
              <div className="mt-5 border-t border-[var(--separator)] pt-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                注：当前有氧日均纸面净消耗为{' '}
                <strong className="font-semibold tabular-nums text-[var(--text-primary)]">
                  {plan.dailyCardioGrossNetKcal} kcal/天
                </strong>
                ，扣除人体约 28% 能量代偿后，计入 TDEE 的真实净增消耗为{' '}
                <strong className="font-semibold tabular-nums text-[var(--accent-primary)]">
                  {plan.dailyCardioEffectiveKcal} kcal/天
                </strong>
                。
              </div>
            )}
          </div>
        </section>

        {/* 周期路线图与关键护栏 */}
        <section className="flex min-w-0 flex-col lg:col-span-5">
          <h3 className="mb-3 text-lg font-semibold tracking-tight text-[var(--text-primary)]">
            周期路线图与关键护栏
          </h3>

          <div className="print-card apple-surface-card flex flex-1 flex-col justify-between rounded-2xl bg-[var(--bg-surface)] p-6">
            <div>
              <div className="flex items-start gap-3.5 pb-4">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--accent-primary)]">
                  <TrendingDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="min-w-0 text-xs leading-relaxed">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">预期变化速度</div>
                  <p className="mt-1 text-[var(--text-secondary)]">{plan.expectedWeeklyRateText}</p>
                </div>
              </div>

              <div className="ml-[46px] h-px bg-[var(--separator)]" aria-hidden="true" />

              <div className="flex items-start gap-3.5 py-4">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--macro-protein)]">
                  <Target className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="min-w-0 text-xs leading-relaxed">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">阶段终点联合判断</div>
                  <p className="mt-1 text-[var(--text-secondary)]">{plan.endpointGuidance}</p>
                </div>
              </div>

              <div className="ml-[46px] h-px bg-[var(--separator)]" aria-hidden="true" />

              <div className="flex items-start gap-3.5 pt-4">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                  <CalendarClock className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="min-w-0 text-xs leading-relaxed">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">周期化饮食休息（防代谢适应）</div>
                  <p className="mt-1 text-[var(--text-secondary)]">{plan.dietBreakTip}</p>
                </div>
              </div>
            </div>

            <div className="no-print mt-5 grid grid-cols-2 gap-2.5 border-t border-[var(--separator)] pt-4">
              <button
                type="button"
                onClick={() => onNavigateTab('meals')}
                className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition-[background-color,transform] duration-150 ease-[var(--ease-apple)] hover:bg-[var(--bg-active)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer"
              >
                <span>查看今日怎么吃</span>
                <ChevronRight className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('training')}
                className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition-[background-color,transform] duration-150 ease-[var(--ease-apple)] hover:bg-[var(--bg-active)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer"
              >
                <span>{trainingPlan.weeklyDays > 0 ? '查看训练计划' : '查看有氧置换'}</span>
                <ChevronRight className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* 个性化安全提示列表：纯黑画布小标题 + 无外框 #1C1C1E 模块 */}
      {plan.warnings.length > 0 && (
        <section>
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--status-warn)]" strokeWidth={1.75} aria-hidden="true" />
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              个性化安全与纠偏提示
            </h3>
          </div>

          <div className="print-card apple-surface-card rounded-2xl bg-[var(--bg-surface)] px-6 py-2">
            {plan.warnings.map((w, i) => (
              <React.Fragment key={i}>
                {i > 0 && <div className="ml-4 h-px bg-[var(--separator)]" aria-hidden="true" />}
                <div className="flex items-start gap-2.5 py-3.5 text-[13px] leading-relaxed text-[var(--text-primary)]">
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--status-warn)]"
                    aria-hidden="true"
                  />
                  <span>{w}</span>
                </div>
              </React.Fragment>
            ))}
          </div>
        </section>
      )}

      {/* 高清方案长图预览弹窗（限域暗色磨砂 Sheet） */}
      {cardPreviewUrl && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-label="高清方案长图预览"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCardPreviewUrl(null);
          }}
        >
          <div className="apple-glass-sheet flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl overscroll-contain">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--separator)] px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  高清个人方案长图已生成（1800px 超清）
                </h3>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  手机端可直接长按图片保存到相册，电脑端可点击右侧一键下载 PNG
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPngCard}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-semibold text-[#031A09] transition-colors duration-150 hover:bg-[var(--accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/70 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>一键下载 PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCardPreviewUrl(null)}
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full bg-[var(--bg-elevated)] p-2 text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-active)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 cursor-pointer"
                  aria-label="关闭预览"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="overflow-y-auto bg-[var(--bg-canvas)] p-4 text-center overscroll-contain">
              <img
                src={cardPreviewUrl}
                alt="FitBlueprint 个人健身减脂方案长图"
                width={900}
                className="mx-auto w-full max-w-[680px] rounded-xl"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
