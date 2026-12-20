import React, { useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  LineChart,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  EXECUTION_BLIND_SPOTS,
  computeRollingAverage,
  diagnoseAndCalibrate,
} from '../engine/calibrator';
import { NutritionPlan, UserProfile, WeightLog } from '../engine/types';

interface ProgressTrackerProps {
  profile: UserProfile;
  plan: NutritionPlan;
  logs: WeightLog[];
  onAddLog: (log: Omit<WeightLog, 'id'>) => void;
  onDeleteLog: (id: string) => void;
  onReplaceLogs: (logs: WeightLog[]) => void;
  onApplyCalorieAdjustment: (deltaKcal: number) => void;
  onResetCalorieAdjustment: () => void;
}

/**
 * Fritsch-Carlson 单调三次 Hermite 曲线插值：
 * 平滑还原 Apple Health 趋势线走势，同时保证不出现人工过冲假峰值。
 */
function buildSmoothCurvePath(pts: { x: number; y: number }[]): string {
  const n = pts.length;
  if (n === 0) return '';
  if (n === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  if (n === 2) {
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(1)} ${pts[1].y.toFixed(1)}`;
  }

  const dx: number[] = [];
  const dy: number[] = [];
  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const h = pts[i + 1].x - pts[i].x;
    const d = pts[i + 1].y - pts[i].y;
    dx.push(h);
    dy.push(d);
    slopes.push(h > 0 ? d / h : 0);
  }

  const tangents: number[] = new Array(n).fill(0);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (slopes[i - 1] + slopes[i]) / 2;
    }
  }

  // 防止过冲限制
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(slopes[i]) < 1e-6) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = tangents[i] / slopes[i];
      const b = tangents[i + 1] / slopes[i];
      const s = a * a + b * b;
      if (s > 9) {
        const tau = 3 / Math.sqrt(s);
        tangents[i] = tau * a * slopes[i];
        tangents[i + 1] = tau * b * slopes[i];
      }
    }
  }

  const segs = [`M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`];
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i];
    const cp1x = pts[i].x + h / 3;
    const cp1y = pts[i].y + (tangents[i] * h) / 3;
    const cp2x = pts[i + 1].x - h / 3;
    const cp2y = pts[i + 1].y - (tangents[i + 1] * h) / 3;
    segs.push(
      `C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${pts[i + 1].x.toFixed(1)} ${pts[i + 1].y.toFixed(1)}`
    );
  }
  return segs.join(' ');
}

export const ProgressTracker: React.FC<ProgressTrackerProps> = ({
  profile,
  plan,
  logs,
  onAddLog,
  onDeleteLog,
  onReplaceLogs,
  onApplyCalorieAdjustment,
  onResetCalorieAdjustment,
}) => {
  const uid = useId();
  const areaGradId = `fb-apple-area-${uid.replace(/[:]/g, '')}`;
  const todayStr = new Date().toISOString().slice(0, 10);
  const [dateInput, setDateInput] = useState(todayStr);
  const [weightInput, setWeightInput] = useState(String(profile.weightKg));
  const [waistInput, setWaistInput] = useState(profile.waistCm ? String(profile.waistCm) : '');
  const [checkedBlinds, setCheckedBlinds] = useState<string[]>([]);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ leftPx: number; topPx: number } | null>(null);
  const chartWrapRef = useRef<HTMLDivElement>(null);

  const selectChartPoint = (idx: number, anchorEl: SVGGElement | null) => {
    setHoverIndex(idx);
    const wrap = chartWrapRef.current;
    if (!wrap || !anchorEl) return;
    const wrapRect = wrap.getBoundingClientRect();
    const dotCircle = anchorEl.querySelector<SVGCircleElement>('[data-avg-dot="true"]');
    const targetRect = (dotCircle || anchorEl).getBoundingClientRect();
    const dotX = targetRect.left + targetRect.width / 2 - wrapRect.left;
    const dotY = targetRect.top + targetRect.height / 2 - wrapRect.top;
    const tipWidth = 196;
    const preferRight = dotX + 12 + tipWidth <= wrapRect.width - 8;
    const rawLeft = preferRight ? dotX + 12 : dotX - tipWidth - 12;
    const leftPx = Math.max(8, Math.min(Math.max(8, wrapRect.width - tipWidth - 8), rawLeft));
    const topPx = Math.max(12, Math.min(Math.max(12, wrapRect.height - 126), dotY - 52));
    setTooltipPos({ leftPx, topPx });
  };

  const clearChartHover = () => {
    setHoverIndex(null);
    setTooltipPos(null);
  };

  const rollingPoints = useMemo(() => computeRollingAverage(logs), [logs]);
  const calibration = useMemo(
    () => diagnoseAndCalibrate(logs, profile, plan, checkedBlinds),
    [logs, profile, plan, checkedBlinds]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Number(weightInput);
    if (!dateInput || Number.isNaN(w) || w < 30 || w > 250) return;
    const waist = waistInput.trim() === '' ? undefined : Number(waistInput);
    onAddLog({
      date: dateInput,
      weightKg: Number(w.toFixed(2)),
      waistCm: waist && !Number.isNaN(waist) ? Number(waist.toFixed(1)) : undefined,
    });
  };

  const toggleBlind = (id: string) => {
    setCheckedBlinds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const loadPlateauDemo = () => {
    const mkDate = (daysAgo: number) => {
      const d = new Date();
      d.setDate(d.getDate() - daysAgo);
      return d.toISOString().slice(0, 10);
    };
    const base = profile.weightKg;
    const demo: WeightLog[] = [
      { id: 'd1', date: mkDate(20), weightKg: Number((base + 0.1).toFixed(1)), waistCm: profile.waistCm },
      { id: 'd2', date: mkDate(17), weightKg: Number((base - 0.1).toFixed(1)) },
      { id: 'd3', date: mkDate(14), weightKg: Number((base + 0.2).toFixed(1)) },
      { id: 'd4', date: mkDate(10), weightKg: Number((base - 0.2).toFixed(1)) },
      { id: 'd5', date: mkDate(7), weightKg: Number((base + 0.1).toFixed(1)) },
      { id: 'd6', date: mkDate(3), weightKg: Number((base - 0.1).toFixed(1)) },
      { id: 'd7', date: mkDate(0), weightKg: Number(base.toFixed(1)), waistCm: profile.waistCm },
    ];
    onReplaceLogs(demo);
    setCheckedBlinds([]);
    clearChartHover();
  };

  // 构建 Apple Health 平滑 SVG 趋势图坐标
  const chartGeom = useMemo(() => {
    if (rollingPoints.length === 0) return null;
    const width = 660;
    const height = 250;
    const padL = 48;
    const padR = 84;
    const padT = 22;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const baseY = padT + plotH;

    const allVals = rollingPoints.flatMap((p) => [p.weightKg, p.rolling7Avg]);
    const minVal = Math.min(...allVals) - 0.6;
    const maxVal = Math.max(...allVals) + 0.6;
    const spanY = Math.max(1, maxVal - minVal);

    const coords = rollingPoints.map((pt, idx) => {
      const x =
        rollingPoints.length === 1
          ? padL + plotW / 2
          : padL + (idx / (rollingPoints.length - 1)) * plotW;
      const yRaw = padT + (1 - (pt.weightKg - minVal) / spanY) * plotH;
      const yAvg = padT + (1 - (pt.rolling7Avg - minVal) / spanY) * plotH;
      const hitHalfW =
        rollingPoints.length === 1
          ? 28
          : Math.max(16, Math.min(36, plotW / (rollingPoints.length * 1.4)));
      return { ...pt, x, yRaw, yAvg, hitHalfW };
    });

    const avgPath = buildSmoothCurvePath(coords.map((c) => ({ x: c.x, y: c.yAvg })));
    const avgAreaPath =
      coords.length > 1
        ? `${avgPath} L ${coords[coords.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`
        : '';

    const rawPath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yRaw.toFixed(1)}`)
      .join(' ');

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      y: padT + t * plotH,
      label: (maxVal - t * spanY).toFixed(1),
    }));

    return {
      width,
      height,
      padL,
      padR,
      padT,
      padB,
      baseY,
      coords,
      avgPath,
      avgAreaPath,
      rawPath,
      yTicks,
    };
  }, [rollingPoints]);

  const activePoint =
    hoverIndex !== null && chartGeom && chartGeom.coords[hoverIndex]
      ? chartGeom.coords[hoverIndex]
      : null;

  const activeDeltaFromPrev =
    activePoint && hoverIndex !== null && hoverIndex > 0 && chartGeom
      ? Number((activePoint.rolling7Avg - chartGeom.coords[hoverIndex - 1].rolling7Avg).toFixed(2))
      : null;

  const latestPoint = chartGeom ? chartGeom.coords[chartGeom.coords.length - 1] : null;

  const diagnosisColor =
    calibration.status === 'on_track'
      ? 'var(--accent-primary)'
      : calibration.status === 'plateau_ready' || calibration.status === 'bulk_stalled'
      ? 'var(--macro-protein)'
      : calibration.status === 'fix_execution_first' || calibration.status === 'too_fast'
      ? 'var(--status-warn)'
      : 'var(--text-secondary)';

  const fieldCls =
    'w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60';

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 左侧记录表单与历史清单 */}
        <div className="min-w-0 space-y-5 lg:col-span-4">
          <div>
            <h2 className="mb-3 text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              晨起空腹打卡
            </h2>
            <div className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] p-5">
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                每天脂肪变化仅 30–50g，请忽略单日水分涨跌，专注右侧 7 日均线趋势。
              </p>

              <form onSubmit={handleAdd} className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor={`${uid}-log-date`}
                    className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    测量日期
                  </label>
                  <input
                    id={`${uid}-log-date`}
                    type="date"
                    value={dateInput}
                    onChange={(e) => setDateInput(e.target.value)}
                    className={fieldCls}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor={`${uid}-log-weight`}
                      className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      体重 (kg)
                    </label>
                    <input
                      id={`${uid}-log-weight`}
                      type="number"
                      step="0.1"
                      min={30}
                      max={250}
                      value={weightInput}
                      onChange={(e) => setWeightInput(e.target.value)}
                      className={`${fieldCls} tabular-nums`}
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`${uid}-log-waist`}
                      className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      腰围 (cm 选填)
                    </label>
                    <input
                      id={`${uid}-log-waist`}
                      type="number"
                      step="0.5"
                      min={40}
                      max={180}
                      value={waistInput}
                      onChange={(e) => setWaistInput(e.target.value)}
                      placeholder="肚脐一圈…"
                      className={`${fieldCls} tabular-nums`}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[#031A09] transition-[background-color,transform] duration-150 ease-[var(--ease-apple)] hover:bg-[var(--accent-hover)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/70 cursor-pointer"
                >
                  <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>添加记录</span>
                </button>
              </form>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--separator)] pt-3.5">
                <button
                  type="button"
                  onClick={loadPlateauDemo}
                  className="min-h-[34px] rounded-xl bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-active)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer"
                >
                  模拟“3 周平台期”数据
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onReplaceLogs([]);
                    clearChartHover();
                  }}
                  className="min-h-[34px] rounded-xl bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--macro-fat)] transition-colors duration-150 hover:bg-[var(--macro-fat-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--macro-fat)]/60 cursor-pointer"
                >
                  清空记录
                </button>
              </div>
            </div>
          </div>

          <section className="apple-surface-card max-h-64 overflow-y-auto rounded-2xl bg-[var(--bg-surface)] p-4">
            <div className="mb-2.5 text-xs font-semibold text-[var(--text-secondary)]">
              历史打卡记录（共 <span className="tabular-nums text-[var(--text-primary)]">{logs.length}</span> 条）
            </div>
            {logs.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--text-secondary)]">
                暂无记录，请在上方添加或载入模拟数据
              </div>
            ) : (
              <div className="divide-y divide-[var(--separator)]">
                {[...logs]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-3 tabular-nums">
                        <span className="text-[var(--text-secondary)]">{item.date}</span>
                        <span className="font-semibold text-[var(--text-primary)]">{item.weightKg} kg</span>
                        {item.waistCm && (
                          <span className="text-[var(--macro-protein)]">腰 {item.waistCm}cm</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteLog(item.id)}
                        className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--macro-fat-tint)] hover:text-[var(--macro-fat)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--macro-fat)]/60 cursor-pointer"
                        aria-label={`删除 ${item.date} 记录`}
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </section>
        </div>

        {/* 右侧 Apple Health 暗黑 7 日移动均线趋势图表 */}
        <section className="flex min-w-0 flex-col lg:col-span-8">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              7 日移动平均体重趋势
            </h3>
            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                <span className="inline-block h-2 w-2 rounded-full bg-[#636366]" aria-hidden="true" />
                单日称重
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-primary)]">
                <span className="inline-block h-0.5 w-4 rounded bg-[var(--accent-primary)]" aria-hidden="true" />
                7 日均线
              </span>
            </div>
          </div>

          <div className="apple-surface-card flex flex-1 flex-col justify-between rounded-2xl bg-[var(--bg-surface)] p-5 sm:p-6">
            <div className="mb-3 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <LineChart className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={1.75} aria-hidden="true" />
              <span>平滑过滤食糜与水分波动 · 悬停、点击或键盘聚焦任意数据点查看详情</span>
            </div>

            {chartGeom ? (
              <div ref={chartWrapRef} className="relative" onMouseLeave={clearChartHover}>
                <div className="w-full overflow-x-auto pb-1">
                  <div className="relative min-w-[460px]">
                    <svg
                      viewBox={`0 0 ${chartGeom.width} ${chartGeom.height}`}
                      className="w-full select-none overflow-visible"
                      role="group"
                      aria-label="7日移动平均体重折线图"
                    >
                      <defs>
                        <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#30D158" stopOpacity="0.26" />
                          <stop offset="100%" stopColor="#30D158" stopOpacity="0" />
                        </linearGradient>
                      </defs>

                      {/* 极淡水平参考线（Apple Health 趋势风格，无多余垂直网线） */}
                      {chartGeom.yTicks.map((tick, i) => (
                        <g key={i} aria-hidden="true">
                          <line
                            x1={chartGeom.padL}
                            x2={chartGeom.width - chartGeom.padR}
                            y1={tick.y}
                            y2={tick.y}
                            stroke="rgba(255, 255, 255, 0.06)"
                          />
                          <text
                            x={chartGeom.padL - 8}
                            y={tick.y + 4}
                            textAnchor="end"
                            fontSize="12"
                            className="fill-[#98989D] tabular-nums"
                          >
                            {tick.label}
                          </text>
                        </g>
                      ))}

                      {/* 7 日均线底部柔和渐隐面积 */}
                      {chartGeom.avgAreaPath && (
                        <path d={chartGeom.avgAreaPath} fill={`url(#${areaGradId})`} aria-hidden="true" />
                      )}

                      {/* 单日称重连线 */}
                      {chartGeom.coords.length > 1 && (
                        <path
                          d={chartGeom.rawPath}
                          fill="none"
                          stroke="#636366"
                          strokeWidth="1.25"
                          strokeDasharray="3 3"
                          aria-hidden="true"
                        />
                      )}

                      {/* 7 日均线平滑主线 */}
                      {chartGeom.coords.length > 1 && (
                        <path
                          d={chartGeom.avgPath}
                          fill="none"
                          stroke="#30D158"
                          strokeWidth="2.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        />
                      )}

                      {/* 悬停垂直准星线 */}
                      {activePoint && (
                        <line
                          x1={activePoint.x}
                          x2={activePoint.x}
                          y1={chartGeom.padT}
                          y2={chartGeom.baseY}
                          stroke="rgba(255, 255, 255, 0.25)"
                          strokeDasharray="3 3"
                          aria-hidden="true"
                        />
                      )}

                      {/* 最新 7 日均重高亮标注 */}
                      {latestPoint && (
                        <g aria-hidden="true">
                          <circle
                            cx={latestPoint.x}
                            cy={latestPoint.yAvg}
                            r="9"
                            fill="rgba(48, 209, 88, 0.18)"
                          />
                          <rect
                            x={latestPoint.x + 10}
                            y={Math.max(chartGeom.padT, Math.min(chartGeom.baseY - 24, latestPoint.yAvg - 12))}
                            width="68"
                            height="24"
                            rx="7"
                            fill="#2C2C2E"
                          />
                          <text
                            x={latestPoint.x + 44}
                            y={Math.max(chartGeom.padT, Math.min(chartGeom.baseY - 24, latestPoint.yAvg - 12)) + 16}
                            textAnchor="middle"
                            fontSize="12"
                            fontWeight="600"
                            className="fill-[#30D158] tabular-nums"
                          >
                            {latestPoint.rolling7Avg} kg
                          </text>
                        </g>
                      )}

                      {/* 数据点与日期刻度 + 宽触控热区 */}
                      {chartGeom.coords.map((c, idx) => {
                        const isActive = hoverIndex === idx;
                        return (
                          <g
                            key={c.date}
                            data-point-idx={idx}
                            tabIndex={0}
                            role="button"
                            aria-label={`${c.date} 称重 ${c.weightKg}kg，7日均重 ${c.rolling7Avg}kg`}
                            onMouseEnter={(e) => selectChartPoint(idx, e.currentTarget)}
                            onClick={(e) => {
                              if (hoverIndex === idx) {
                                clearChartHover();
                              } else {
                                selectChartPoint(idx, e.currentTarget);
                              }
                            }}
                            onFocus={(e) => selectChartPoint(idx, e.currentTarget)}
                            onBlur={() => {
                              if (hoverIndex === idx) clearChartHover();
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                                e.preventDefault();
                                const targetIdx =
                                  e.key === 'ArrowRight'
                                    ? Math.min(chartGeom.coords.length - 1, idx + 1)
                                    : Math.max(0, idx - 1);
                                const targetEl = chartWrapRef.current?.querySelector<SVGGElement>(
                                  `[data-point-idx="${targetIdx}"]`
                                );
                                if (targetEl) {
                                  targetEl.focus();
                                  selectChartPoint(targetIdx, targetEl);
                                } else {
                                  selectChartPoint(targetIdx, null);
                                }
                              }
                            }}
                            className="cursor-pointer focus-visible:outline-none"
                          >
                            <rect
                              x={c.x - c.hitHalfW / 2}
                              y={chartGeom.padT}
                              width={c.hitHalfW}
                              height={chartGeom.baseY - chartGeom.padT}
                              fill="transparent"
                            />
                            <circle
                              cx={c.x}
                              cy={c.yRaw}
                              r={isActive ? '4' : '2.8'}
                              fill={isActive ? '#FFFFFF' : '#636366'}
                            />
                            <circle
                              data-avg-dot="true"
                              cx={c.x}
                              cy={c.yAvg}
                              r={isActive ? '5.5' : '4'}
                              fill="#30D158"
                              stroke="#1C1C1E"
                              strokeWidth="2"
                            />
                            {(idx === 0 ||
                              idx === chartGeom.coords.length - 1 ||
                              idx % Math.max(1, Math.floor(chartGeom.coords.length / 5)) === 0) && (
                              <text
                                x={c.x}
                                y={chartGeom.height - 8}
                                textAnchor="middle"
                                fontSize="12"
                                className="fill-[#98989D] tabular-nums"
                              >
                                {c.date.slice(5)}
                              </text>
                            )}
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>

                {/* 跟随式磨砂玻璃悬浮 Popover（视口夹逼防裁切） */}
                {activePoint && (
                  <div
                    role="tooltip"
                    className="apple-glass-popover pointer-events-none absolute z-20 w-48 rounded-xl p-3 text-xs"
                    style={
                      tooltipPos
                        ? { left: `${tooltipPos.leftPx}px`, top: `${tooltipPos.topPx}px` }
                        : {
                            left: `${(activePoint.x / chartGeom.width) * 100}%`,
                            top: '24%',
                            transform:
                              activePoint.x / chartGeom.width > 0.55
                                ? 'translateX(calc(-100% - 12px))'
                                : 'translateX(12px)',
                          }
                    }
                  >
                    <div className="border-b border-[var(--separator)] pb-1.5 font-semibold tabular-nums text-[var(--text-primary)]">
                      {activePoint.date}
                    </div>
                    <div className="mt-1.5 space-y-1 tabular-nums">
                      <div className="flex justify-between gap-2 text-[var(--text-secondary)]">
                        <span>当日称重</span>
                        <span className="font-medium text-[var(--text-primary)]">
                          {activePoint.weightKg} kg
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 text-[var(--text-secondary)]">
                        <span>7 日均重</span>
                        <span className="font-semibold text-[var(--accent-primary)]">
                          {activePoint.rolling7Avg} kg
                        </span>
                      </div>
                      {activeDeltaFromPrev !== null && (
                        <div className="flex justify-between gap-2 text-[var(--text-secondary)]">
                          <span>较上条均线</span>
                          <span
                            className={
                              activeDeltaFromPrev <= 0
                                ? 'font-medium text-[var(--accent-primary)]'
                                : 'font-medium text-[var(--status-warn)]'
                            }
                          >
                            {activeDeltaFromPrev > 0 ? '+' : ''}
                            {activeDeltaFromPrev} kg
                          </span>
                        </div>
                      )}
                      {activePoint.waistCm !== undefined && (
                        <div className="flex justify-between gap-2 text-[var(--text-secondary)]">
                          <span>晨起腰围</span>
                          <span className="font-medium text-[var(--macro-protein)]">
                            {activePoint.waistCm} cm
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-56 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)]">
                录入体重后即刻绘制 7 日移动均线
              </div>
            )}
          </div>
        </section>
      </div>

      {/* 2 周停滞排查与自适应 TDEE 校准：纯黑画布标题 + 无外框 Inset Grouped 列表 */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              2 周停滞诊断与自适应 TDEE 校准
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              先如实勾选近 2 周出现过的执行盲点；若全部排除仍停滞，再应用热量微调
            </p>
          </div>

          {profile.calorieAdjustmentKcal !== 0 && (
            <button
              type="button"
              onClick={onResetCalorieAdjustment}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium tabular-nums text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-elevated)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.75} aria-hidden="true" />
              <span>
                重置校准（当前 {profile.calorieAdjustmentKcal > 0 ? '+' : ''}
                {profile.calorieAdjustmentKcal} kcal）
              </span>
            </button>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* 执行盲点勾选清单：无外框 Inset Grouped 列表 */}
          <div className="min-w-0 lg:col-span-7">
            <div className="apple-surface-card overflow-hidden rounded-2xl bg-[var(--bg-surface)]">
              {EXECUTION_BLIND_SPOTS.map((spot, idx) => {
                const checked = checkedBlinds.includes(spot.id);
                return (
                  <React.Fragment key={spot.id}>
                    {idx > 0 && <div className="ml-12 h-px bg-[var(--separator)]" aria-hidden="true" />}
                    <label
                      className={`flex cursor-pointer items-start gap-3.5 px-5 py-3.5 transition-colors duration-150 ${
                        checked ? 'bg-[var(--status-warn-tint)]' : 'hover:bg-[var(--bg-elevated)]/60'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleBlind(spot.id)}
                        className="sr-only peer"
                      />
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--status-warn)]/70 ${
                          checked
                            ? 'bg-[var(--status-warn)] text-[#1C1000]'
                            : 'bg-[var(--bg-elevated)] text-transparent'
                        }`}
                        aria-hidden="true"
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[var(--text-primary)]">{spot.title}</div>
                        <div className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {spot.desc}
                        </div>
                      </div>
                    </label>
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* 右侧诊断结论模块（零 2px 彩条、零外框） */}
          <div className="min-w-0 lg:col-span-5">
            <div className="apple-surface-card flex h-full flex-col justify-between rounded-2xl bg-[var(--bg-surface)] p-6">
              <div>
                <div className="flex items-center gap-2">
                  {calibration.status === 'on_track' ? (
                    <CheckCircle2
                      className="h-5 w-5 shrink-0 text-[var(--accent-primary)]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertCircle
                      className="h-5 w-5 shrink-0"
                      style={{ color: diagnosisColor }}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  )}
                  <span className="text-xs font-semibold" style={{ color: diagnosisColor }}>
                    系统自动诊断结论
                  </span>
                </div>

                <h4 className="mt-3 text-lg font-bold tracking-tight text-[var(--text-primary)]">
                  {calibration.headline}
                </h4>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {calibration.detail}
                </p>

                {calibration.recent7Avg !== undefined && calibration.baseline7Avg !== undefined && (
                  <div className="mt-5 grid grid-cols-2 divide-x divide-[var(--separator)] rounded-xl bg-[var(--bg-elevated)] py-3.5 text-xs">
                    <div className="px-4">
                      <div className="text-[var(--text-secondary)]">两周前参考均重</div>
                      <div className="mt-1 text-lg font-bold tabular-nums text-[var(--text-primary)]">
                        {calibration.baseline7Avg} kg
                      </div>
                    </div>
                    <div className="px-4">
                      <div className="text-[var(--text-secondary)]">近 7 日最新均重</div>
                      <div className="mt-1 text-lg font-bold tabular-nums text-[var(--accent-primary)]">
                        {calibration.recent7Avg} kg
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 space-y-3">
                {calibration.recommendedKcalDelta !== 0 && (
                  <button
                    type="button"
                    onClick={() => onApplyCalorieAdjustment(calibration.recommendedKcalDelta)}
                    className="min-h-[44px] w-full rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-[#031A09] transition-[background-color,transform] duration-150 ease-[var(--ease-apple)] hover:bg-[var(--accent-hover)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/70 cursor-pointer"
                  >
                    一键应用热量微调（{calibration.recommendedKcalDelta > 0 ? '+' : ''}
                    {calibration.recommendedKcalDelta} kcal/天）到个人方案
                  </button>
                )}
                {calibration.recommendedStepDelta > 0 && (
                  <div className="rounded-xl bg-[var(--accent-tint)] p-3.5 text-xs font-medium leading-relaxed text-[var(--accent-primary)]">
                    运动破局建议：每天增加约 +{calibration.recommendedStepDelta} 步快走（或在有氧计算器每周新增 90 分钟低冲击有氧），无需硬砍饮食。
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
