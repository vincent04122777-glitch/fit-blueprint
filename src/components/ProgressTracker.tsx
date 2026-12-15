import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  LineChart,
  Plus,
  RotateCcw,
  SlidersHorizontal,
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
  const todayStr = new Date().toISOString().slice(0, 10);
  const [dateInput, setDateInput] = useState(todayStr);
  const [weightInput, setWeightInput] = useState(String(profile.weightKg));
  const [waistInput, setWaistInput] = useState(profile.waistCm ? String(profile.waistCm) : '');
  const [checkedBlinds, setCheckedBlinds] = useState<string[]>([]);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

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
  };

  // 构建响应式 SVG 折线图参数
  const chartGeom = useMemo(() => {
    if (rollingPoints.length === 0) return null;
    const width = 680;
    const height = 240;
    const padL = 44;
    const padR = 20;
    const padT = 20;
    const padB = 30;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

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
      return { ...pt, x, yRaw, yAvg };
    });

    const avgPath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yAvg.toFixed(1)}`)
      .join(' ');
    const rawPath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yRaw.toFixed(1)}`)
      .join(' ');

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      y: padT + t * plotH,
      label: (maxVal - t * spanY).toFixed(1),
    }));

    return { width, height, padL, padR, padT, padB, coords, avgPath, rawPath, yTicks };
  }, [rollingPoints]);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 左侧记录表单与列表 */}
        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-extrabold text-slate-900">记录晨起空腹体重与腰围</h2>
            <p className="mt-1 text-xs text-slate-500">
              每天脂肪变化仅 30–50g，请忽略单日水分涨跌，专注看右侧 7 日均线
            </p>

            <form onSubmit={handleAdd} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">测量日期</label>
                <input
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    体重 (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={30}
                    max={250}
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    腰围 (cm 选填)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={40}
                    max={180}
                    value={waistInput}
                    onChange={(e) => setWaistInput(e.target.value)}
                    placeholder="肚脐一圈"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                添加记录
              </button>
            </form>

            <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={loadPlateauDemo}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                模拟“3周平台期”数据
              </button>
              <button
                type="button"
                onClick={() => onReplaceLogs([])}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                清空记录
              </button>
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-2 text-xs font-bold text-slate-700">
              历史打卡记录（共 {logs.length} 条）
            </div>
            {logs.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                暂无记录，请在上方添加或点击预设演示
              </div>
            ) : (
              <div className="space-y-1.5">
                {[...logs]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs"
                    >
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="text-slate-500">{item.date}</span>
                        <span className="font-bold text-slate-900">{item.weightKg} kg</span>
                        {item.waistCm && (
                          <span className="text-indigo-700">腰 {item.waistCm}cm</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteLog(item.id)}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        aria-label="删除"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>

        {/* 右侧 7日移动均线趋势图表 */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <LineChart className="h-5 w-5 text-emerald-600" />
              <h3 className="text-base font-extrabold text-slate-900">
                7 日移动平均体重趋势（过滤食糜与水分波动）
              </h3>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-slate-500">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-slate-300" />
                单日原始称重
              </span>
              <span className="flex items-center gap-1.5 font-bold text-emerald-700">
                <span className="inline-block h-1 w-4 rounded bg-emerald-600" />
                7日移动均线
              </span>
            </div>
          </div>

          {chartGeom ? (
            <div className="relative overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartGeom.width} ${chartGeom.height}`}
                className="w-full min-w-[460px] select-none"
              >
                {chartGeom.yTicks.map((tick, i) => (
                  <g key={i}>
                    <line
                      x1={chartGeom.padL}
                      x2={chartGeom.width - chartGeom.padR}
                      y1={tick.y}
                      y2={tick.y}
                      stroke="#e2e8f0"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={chartGeom.padL - 8}
                      y={tick.y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px]"
                    >
                      {tick.label}
                    </text>
                  </g>
                ))}

                {/* 原始体重虚线 */}
                {chartGeom.coords.length > 1 && (
                  <path
                    d={chartGeom.rawPath}
                    fill="none"
                    stroke="#cbd5e1"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                )}

                {/* 7日均线主线 */}
                {chartGeom.coords.length > 1 && (
                  <path
                    d={chartGeom.avgPath}
                    fill="none"
                    stroke="#059669"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* 数据点与日期刻度 */}
                {chartGeom.coords.map((c, idx) => (
                  <g
                    key={c.date}
                    onMouseEnter={() => setHoverIndex(idx)}
                    onMouseLeave={() => setHoverIndex(null)}
                    className="cursor-pointer"
                  >
                    <circle cx={c.x} cy={c.yRaw} r="3.5" fill="#94a3b8" />
                    <circle
                      cx={c.x}
                      cy={c.yAvg}
                      r={hoverIndex === idx ? '6' : '4.5'}
                      fill="#059669"
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    {(idx === 0 ||
                      idx === chartGeom.coords.length - 1 ||
                      idx % Math.max(1, Math.floor(chartGeom.coords.length / 5)) === 0) && (
                      <text
                        x={c.x}
                        y={chartGeom.height - 8}
                        textAnchor="middle"
                        className="fill-slate-500 text-[10px]"
                      >
                        {c.date.slice(5)}
                      </text>
                    )}
                  </g>
                ))}
              </svg>

              {hoverIndex !== null && chartGeom.coords[hoverIndex] && (
                <div className="mt-2 flex flex-wrap items-center justify-between rounded-xl bg-slate-50 px-4 py-2 text-xs text-slate-700">
                  <span>
                    日期：<strong>{chartGeom.coords[hoverIndex].date}</strong>
                  </span>
                  <span>
                    当日称重：<strong className="tabular-nums">{chartGeom.coords[hoverIndex].weightKg} kg</strong>
                  </span>
                  <span className="text-emerald-700">
                    7日均重：<strong className="tabular-nums">{chartGeom.coords[hoverIndex].rolling7Avg} kg</strong>
                  </span>
                  {chartGeom.coords[hoverIndex].waistCm && (
                    <span>
                      腰围：<strong>{chartGeom.coords[hoverIndex].waistCm} cm</strong>
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex h-56 items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-400">
              录入体重后即刻绘制 7 日移动均线
            </div>
          )}
        </div>
      </div>

      {/* 2 周停滞排查与自适应 TDEE 校准面板 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-indigo-600" />
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                2 周停滞诊断与自适应 TDEE 校准器
              </h3>
              <p className="text-xs text-slate-500">
                先自查右侧是否存在以下 10 项常见执行盲点；若全部排除仍停滞，再应用热量微调
              </p>
            </div>
          </div>

          {profile.calorieAdjustmentKcal !== 0 && (
            <button
              type="button"
              onClick={onResetCalorieAdjustment}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重置已应用的校准（当前 {profile.calorieAdjustmentKcal > 0 ? '+' : ''}
              {profile.calorieAdjustmentKcal} kcal）
            </button>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* 执行盲点勾选清单 */}
          <div className="space-y-2 lg:col-span-7">
            <div className="mb-2 text-xs font-bold text-slate-700">
              请如实勾选你近 2 周内出现过的情况（没有则保持不选）：
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {EXECUTION_BLIND_SPOTS.map((spot) => {
                const checked = checkedBlinds.includes(spot.id);
                return (
                  <label
                    key={spot.id}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition ${
                      checked
                        ? 'border-amber-400 bg-amber-50/70'
                        : 'border-slate-200 bg-slate-50/40 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleBlind(spot.id)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-amber-600"
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-900">{spot.title}</div>
                      <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                        {spot.desc}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 诊断结论与一键应用 */}
          <div className="lg:col-span-5">
            <div
              className={`flex h-full flex-col justify-between rounded-2xl border p-5 ${
                calibration.status === 'on_track'
                  ? 'border-emerald-200 bg-emerald-50/60'
                  : calibration.status === 'plateau_ready' || calibration.status === 'bulk_stalled'
                  ? 'border-indigo-200 bg-indigo-50/60'
                  : calibration.status === 'fix_execution_first' || calibration.status === 'too_fast'
                  ? 'border-amber-300 bg-amber-50/70'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  {calibration.status === 'on_track' ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-indigo-600" />
                  )}
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                    系统自动诊断结论
                  </span>
                </div>
                <h4 className="mt-2 text-base font-extrabold text-slate-900">
                  {calibration.headline}
                </h4>
                <p className="mt-2 text-xs leading-relaxed text-slate-700">{calibration.detail}</p>

                {calibration.recent7Avg !== undefined && calibration.baseline7Avg !== undefined && (
                  <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-white/80 p-3 text-xs">
                    <div>
                      <div className="text-slate-500">两周前参考均重</div>
                      <div className="font-bold tabular-nums text-slate-900">
                        {calibration.baseline7Avg} kg
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">近7日最新均重</div>
                      <div className="font-bold tabular-nums text-slate-900">
                        {calibration.recent7Avg} kg
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 space-y-2">
                {calibration.recommendedKcalDelta !== 0 && (
                  <button
                    type="button"
                    onClick={() => onApplyCalorieAdjustment(calibration.recommendedKcalDelta)}
                    className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 cursor-pointer"
                  >
                    一键应用热量微调（{calibration.recommendedKcalDelta > 0 ? '+' : ''}
                    {calibration.recommendedKcalDelta} kcal/天）到个人方案
                  </button>
                )}
                {calibration.recommendedStepDelta > 0 && (
                  <div className="rounded-xl border border-emerald-200 bg-white p-3 text-xs font-semibold text-emerald-800">
                    运动破局建议：每天增加约 +{calibration.recommendedStepDelta} 步快走（或在有氧计算器每周新增 90 分钟低冲击有氧），无需硬砍饮食！
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
