import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  HeartPulse,
  Sparkles,
  UserCheck,
  Utensils,
} from 'lucide-react';
import { CARDIO_ACTIVITIES } from '../engine/cardio';
import {
  ActivityLevel,
  ExperienceLevel,
  GoalType,
  HealthTag,
  MealPattern,
  NutritionPlan,
  TrainingFocus,
  TrainingPlace,
  TrainingTimeSlot,
  UserProfile,
} from '../engine/types';
import { PRESET_PROFILES, PresetProfileItem } from '../data/knowledge';

interface OnboardingWizardProps {
  profile: UserProfile;
  plan: NutritionPlan;
  onChange: (next: UserProfile) => void;
  onSelectPreset: (preset: PresetProfileItem) => void;
  onGoToOverview: () => void;
}

const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string; desc: string }[] = [
  { value: 'sedentary', label: '久坐办公', desc: '日行 <4000 步 / 学生、程序员、坐班' },
  { value: 'light', label: '轻度走动', desc: '日行 5000–7500 步 / 通勤步行+家务' },
  { value: 'moderate', label: '中等活跃', desc: '日行 8000–10000 步 / 经常站立走动' },
  { value: 'active', label: '高体力消耗', desc: '日行 >12000 步 / 体力或频繁跑动工作' },
];

const TIME_OPTIONS: { value: TrainingTimeSlot; label: string }[] = [
  { value: 'early_morning', label: '早饭后练（早起版：练后加一餐再吃午饭）' },
  { value: 'late_morning', label: '早饭后练（晚起版：练完直接吃午饭）' },
  { value: 'pre_lunch', label: '午饭前练（午饭即为练后大餐）' },
  { value: 'post_lunch', label: '午饭后练（午饭作为练前垫底）' },
  { value: 'pre_dinner', label: '晚饭前练（晚饭即为练后大餐）' },
  { value: 'post_dinner', label: '晚饭后练（晚饭垫底，练后再吃加餐）' },
  { value: 'night', label: '深夜练（白天匀碳水，夜练后轻量恢复）' },
];

interface NumericFieldProps {
  value: number | undefined;
  onChange: (val: number | undefined) => void;
  min: number;
  max: number;
  allowDecimal?: boolean;
  optional?: boolean;
  placeholder?: string;
  ariaLabel?: string;
}

/**
 * 支持自由清空与连续多位数键入的数字输入框：
 * 输入过程中不强制钳位改写，合法数值实时同步，失焦或按回车时自动规范化至有效边界。
 */
const NumericField: React.FC<NumericFieldProps> = ({
  value,
  onChange,
  min,
  max,
  allowDecimal = false,
  optional = false,
  placeholder,
  ariaLabel,
}) => {
  const [draft, setDraft] = useState<string>(value === undefined ? '' : String(value));
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) {
      setDraft(value === undefined ? '' : String(value));
    }
  }, [value]);

  const commitDraft = (text: string) => {
    const trimmed = text.trim();
    if (trimmed === '') {
      if (optional) {
        setDraft('');
        onChange(undefined);
      } else {
        setDraft(value === undefined ? String(min) : String(value));
      }
      return;
    }

    const parsed = Number(trimmed);
    if (Number.isNaN(parsed)) {
      setDraft(value === undefined ? '' : String(value));
      return;
    }

    const clamped = Math.min(max, Math.max(min, parsed));
    const finalVal = allowDecimal ? Number(clamped.toFixed(1)) : Math.round(clamped);
    setDraft(String(finalVal));
    onChange(finalVal);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // 兼容中文输入法全角数字与句号
    const normalized = e.target.value
      .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
      .replace(/。/g, '.');

    const pattern = allowDecimal ? /^\d*\.?\d*$/ : /^\d*$/;
    if (!pattern.test(normalized)) return;

    setDraft(normalized);

    if (normalized === '') {
      if (optional) onChange(undefined);
      return;
    }

    if (!normalized.endsWith('.')) {
      const parsed = Number(normalized);
      if (!Number.isNaN(parsed) && parsed >= min && parsed <= max) {
        onChange(allowDecimal ? Number(parsed.toFixed(1)) : Math.round(parsed));
      }
    }
  };

  const numPreview = draft !== '' ? Number(draft) : NaN;
  const outOfRange =
    draft !== '' && !Number.isNaN(numPreview) && (numPreview < min || numPreview > max);

  return (
    <div>
      <input
        type="text"
        inputMode={allowDecimal ? 'decimal' : 'numeric'}
        aria-label={ariaLabel}
        value={draft}
        placeholder={placeholder}
        onFocus={() => {
          focusedRef.current = true;
        }}
        onBlur={() => {
          focusedRef.current = false;
          commitDraft(draft);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            commitDraft(draft);
            (e.currentTarget as HTMLInputElement).blur();
          }
        }}
        onChange={handleChange}
        className={`w-full rounded-lg border px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 ${
          outOfRange
            ? 'border-amber-400 bg-amber-50/40 focus:border-amber-500 focus:ring-amber-500/20'
            : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20'
        }`}
      />
      {outOfRange && (
        <div className="mt-1 text-[11px] text-amber-700">
          请输入 {min}–{max} 之间的数值
        </div>
      )}
    </div>
  );
};

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  profile,
  plan,
  onChange,
  onSelectPreset,
  onGoToOverview,
}) => {
  const update = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    const next = { ...profile, [key]: value };
    if (key === 'trainingPlace' && value === 'none') {
      next.daysPerWeek = 0;
      next.trainingTime = 'none';
    } else if (key === 'trainingPlace' && value !== 'none' && next.daysPerWeek === 0) {
      next.daysPerWeek = 3;
      if (next.trainingTime === 'none') next.trainingTime = 'post_dinner';
    }
    if (key === 'daysPerWeek' && typeof value === 'number') {
      if (value === 0) {
        next.trainingPlace = 'none';
        next.trainingTime = 'none';
      } else if (next.trainingPlace === 'none') {
        next.trainingPlace = 'gym';
        if (next.trainingTime === 'none') next.trainingTime = 'post_dinner';
      }
    }
    onChange(next);
  };

  return (
    <div className="space-y-6">
      {/* 顶部典型人群一键体验预设 */}
      <section className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/70 p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">
              一键体验典型人群方案（也可直接在下方自由输入您的真实数据）
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            含配套 3 周体重记录演示，点击即刻切换全场数值
          </span>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {PRESET_PROFILES.map((preset) => {
            const active = profile.name === preset.profile.name;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`group rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-emerald-600 bg-white ring-2 ring-emerald-500/20 shadow-sm'
                    : 'border-slate-200 bg-white/80 hover:border-emerald-400 hover:bg-white'
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                    {preset.badge}
                  </span>
                  {active && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                </div>
                <div className="font-bold text-slate-900">{preset.title}</div>
                <div className="mt-1 text-xs text-slate-600">{preset.subtitle}</div>
                <div className="mt-2 text-xs text-emerald-700">{preset.highlightNote}</div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* 左侧表单主区 */}
        <div className="space-y-6 lg:col-span-8">
          {/* 1. 基础身体档案 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <UserCheck className="h-5 w-5 text-emerald-600" />
              <h3 className="text-lg font-bold text-slate-900">1. 基础身体档案与健康标签</h3>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              <div className="sm:col-span-2 md:col-span-1">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">称呼 / 方案名</label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => update('name', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  placeholder="例如：小王"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">生理性别</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['male', 'female'] as const).map((sex) => (
                    <button
                      key={sex}
                      type="button"
                      onClick={() => update('sex', sex)}
                      className={`rounded-lg border py-2 text-sm font-medium cursor-pointer transition ${
                        profile.sex === sex
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {sex === 'male' ? '男性' : '女性'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">年龄（岁）</label>
                <NumericField
                  ariaLabel="年龄"
                  value={profile.age}
                  min={16}
                  max={85}
                  allowDecimal={false}
                  onChange={(val) => {
                    if (val !== undefined) update('age', val);
                  }}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">身高（cm）</label>
                <NumericField
                  ariaLabel="身高"
                  value={profile.heightCm}
                  min={135}
                  max={220}
                  allowDecimal={true}
                  onChange={(val) => {
                    if (val !== undefined) update('heightCm', val);
                  }}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">当前体重（kg）</label>
                <NumericField
                  ariaLabel="当前体重"
                  value={profile.weightKg}
                  min={35}
                  max={200}
                  allowDecimal={true}
                  onChange={(val) => {
                    if (val !== undefined) update('weightKg', val);
                  }}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  晨起腰围（cm，选填更准）
                </label>
                <NumericField
                  ariaLabel="晨起腰围"
                  value={profile.waistCm}
                  min={45}
                  max={160}
                  allowDecimal={true}
                  optional={true}
                  placeholder="肚脐水平一圈"
                  onChange={(val) => update('waistCm', val)}
                />
              </div>
            </div>

            <div className="mt-5">
              <label className="mb-2 block text-xs font-semibold text-slate-700">
                <HeartPulse className="mr-1 inline h-4 w-4 text-rose-500" />
                特殊代谢/健康标签（按现代临床营养指南自动适配）
              </label>
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  { id: 'normal', label: '普通健康人群', sub: '常规标准碳蛋脂配比' },
                  { id: 'insulin_resistance', label: '控糖 / 胰岛素抵抗', sub: '蛋白微增，主食优选低GI+先菜后饭' },
                  { id: 'hyperuricemia', label: '高尿酸 / 痛风管理', sub: '蛋白适度限顶，优选蛋奶/乳清/豆制品' },
                ].map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => update('healthTag', tag.id as HealthTag)}
                    className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                      profile.healthTag === tag.id
                        ? 'border-emerald-600 bg-emerald-50/70 text-emerald-900'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-sm font-semibold">{tag.label}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{tag.sub}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 2. 目标与日常活动 NEAT */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Activity className="h-5 w-5 text-emerald-600" />
              <h3 className="text-lg font-bold text-slate-900">2. 阶段目标与日常活动度（NEAT）</h3>
            </div>

            <div className="mb-5">
              <label className="mb-2 block text-xs font-semibold text-slate-700">当前核心目标</label>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  {
                    id: 'cut' as GoalType,
                    title: '科学减脂',
                    desc: '按体脂分级 14%–23% 温和缺口，内置 REDs 安全底线锁',
                  },
                  {
                    id: 'recomp' as GoalType,
                    title: '身体重组（减脂+增肌）',
                    desc: '力训日微缺口/维持+高蛋白，适合新手、泡芙人与回归者',
                    recommended: plan.isSkinnyFatSuggested,
                  },
                  {
                    id: 'bulk' as GoalType,
                    title: '干净增肌',
                    desc: '5%–7% 精准小盈余，月增重 ≤0.5–1kg，防增成大肚腩',
                  },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => update('goal', g.id)}
                    className={`relative rounded-xl border p-3.5 text-left transition cursor-pointer ${
                      profile.goal === g.id
                        ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-500/30'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {g.recommended && (
                      <span className="mb-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-800">
                        检测到泡芙人特征 · 推荐
                      </span>
                    )}
                    <div className="font-bold text-slate-900">{g.title}</div>
                    <div className="mt-1 text-xs text-slate-600">{g.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-5">
              <label className="mb-2 block text-xs font-semibold text-slate-700">
                非运动日常活动度（NEAT，按真实日常步数分级估算）
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                {ACTIVITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => update('activityLevel', opt.value)}
                    className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                      profile.activityLevel === opt.value
                        ? 'border-emerald-600 bg-emerald-50/70'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-sm font-semibold text-slate-900">{opt.label}</div>
                    <div className="text-xs text-slate-500">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <input
                type="checkbox"
                checked={profile.simpleEstimateMode}
                onChange={(e) => update('simpleEstimateMode', e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  开启「外食简算缓冲模式」（免称炒菜油、自动预留 8% 估算余地）
                </div>
                <div className="text-xs text-slate-600">
                  开启后目标热量将自动多留约 8% 余地，用以对冲外食估算与主食隐性蛋白/脂肪误差，且严格受 REDs 安全底线保护；如果你用电子秤严格记录每一口，保持关闭即可。
                </div>
              </div>
            </label>
          </div>

          {/* 3. 训练安排与餐次习惯 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Dumbbell className="h-5 w-5 text-emerald-600" />
              <h3 className="text-lg font-bold text-slate-900">3. 力量训练、有氧与日常作息餐次</h3>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">力量训练场所</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'gym' as TrainingPlace, label: '健身房' },
                    { id: 'home' as TrainingPlace, label: '居家哑铃' },
                    { id: 'none' as TrainingPlace, label: '暂不力训' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => update('trainingPlace', p.id)}
                      className={`rounded-lg border py-2 text-sm font-medium cursor-pointer transition ${
                        profile.trainingPlace === p.id
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  每周实际可练几天？（1–2天自动切 MED 保肌模式）
                </label>
                <div className="grid grid-cols-7 gap-1">
                  {[0, 1, 2, 3, 4, 5, 6].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => update('daysPerWeek', d)}
                      className={`rounded-lg border py-2 text-sm font-semibold tabular-nums cursor-pointer transition ${
                        profile.daysPerWeek === d
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              {profile.trainingPlace !== 'none' && profile.daysPerWeek > 0 && (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">力训经验</label>
                    <select
                      value={profile.experience}
                      onChange={(e) => update('experience', e.target.value as ExperienceLevel)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="novice">新手（系统练 &lt;6个月）</option>
                      <option value="intermediate">有基础（6个月–2年）</option>
                      <option value="advanced">老手（&gt;2年）</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      审美 / 功能侧重（替代性别限制）
                    </label>
                    <select
                      value={profile.focus}
                      onChange={(e) => update('focus', e.target.value as TrainingFocus)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="balanced">全身均衡发展（推荐）</option>
                      <option value="glutes_legs">臀腿与核心侧重（保留上肢抗圆肩）</option>
                      <option value="upper_v">上肢肩背倒三角侧重</option>
                      <option value="minimal_preserve">极简保肌省时（每动作精简组数）</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      力训日通常何时锻炼？（按日常作息自动匹配 7 种练前/练后餐序）
                    </label>
                    <select
                      value={profile.trainingTime}
                      onChange={(e) => update('trainingTime', e.target.value as TrainingTimeSlot)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                    >
                      {TIME_OPTIONS.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  <Utensils className="mr-1 inline h-4 w-4 text-emerald-600" />
                  每日餐次习惯（Trommelen 2023 已证实蛋白无25g单餐上限，按习惯自由选）
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { id: '3meals' as MealPattern, label: '规律三餐制', sub: '最省心好坚持' },
                    { id: '4meals' as MealPattern, label: '三正餐+1加餐', sub: '抗饿兼顾练前后' },
                    { id: '5meals' as MealPattern, label: '经典五餐制', sub: '练前练后拆分细' },
                    { id: 'if168' as MealPattern, label: '16+8 限时进食', sub: '跳过早饭吃两三顿' },
                  ].map((mp) => (
                    <button
                      key={mp.id}
                      type="button"
                      onClick={() => update('mealPattern', mp.id)}
                      className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                        profile.mealPattern === mp.id
                          ? 'border-emerald-600 bg-emerald-50/70'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900">{mp.label}</div>
                      <div className="text-[11px] text-slate-500">{mp.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  主动有氧项目（2024 Adult Compendium）
                </label>
                <select
                  value={profile.cardioActivityId}
                  onChange={(e) => update('cardioActivityId', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                >
                  {CARDIO_ACTIVITIES.map((a) => (
                    <option key={a.id} value={a.id}>
                      [{a.category}] {a.name}（{a.met2024} MET{a.impact === 'low' ? ' · 护膝' : ''}）
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  每周计划有氧总时长（分钟/周）
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={420}
                    step={15}
                    value={profile.cardioMinutesPerWeek}
                    onChange={(e) => update('cardioMinutesPerWeek', Number(e.target.value))}
                    className="w-full accent-emerald-600"
                  />
                  <span className="w-20 shrink-0 text-right text-sm font-bold tabular-nums text-emerald-700">
                    {profile.cardioMinutesPerWeek} 分
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 右侧实时评测反馈卡 */}
        <div className="lg:col-span-4">
          <div className="sticky top-20 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">实时人体指标与方案预览</h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">BMI 指数</div>
                <div className="mt-0.5 text-xl font-extrabold tabular-nums text-slate-900">
                  {plan.bmi}
                </div>
                <div className="text-xs font-medium text-emerald-700">{plan.bmiCategory}</div>
              </div>

              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">估算体脂 / 去脂</div>
                <div className="mt-0.5 text-xl font-extrabold tabular-nums text-slate-900">
                  {plan.estimatedBodyFatPct}%
                </div>
                <div className="text-xs text-slate-600">FFM ≈ {plan.ffmKg} kg</div>
              </div>
            </div>

            {plan.whtr !== undefined && (
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">腰高比（WHtR）</span>
                  <span className="font-bold tabular-nums text-slate-900">{plan.whtr}</span>
                </div>
                <div className="mt-1 text-xs font-medium text-indigo-700">{plan.whtrStatus}</div>
              </div>
            )}

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-emerald-900">
                  {profile.daysPerWeek > 0 && profile.trainingPlace !== 'none'
                    ? '力训日目标摄入'
                    : '每日目标摄入'}
                </span>
                <span className="text-2xl font-extrabold tabular-nums text-emerald-700">
                  {plan.targetTrainingKcal} kcal
                </span>
              </div>
              {profile.daysPerWeek > 0 && profile.trainingPlace !== 'none' && (
                <div className="mt-1 flex items-center justify-between text-xs text-emerald-800">
                  <span>休息日目标摄入</span>
                  <span className="font-bold tabular-nums">{plan.targetRestKcal} kcal</span>
                </div>
              )}
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-emerald-200/80 pt-3 text-center">
                <div>
                  <div className="text-[11px] text-emerald-800">碳水</div>
                  <div className="text-sm font-bold tabular-nums text-slate-900">
                    {plan.trainingDay.carbsG}g
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-emerald-800">蛋白质</div>
                  <div className="text-sm font-bold tabular-nums text-slate-900">
                    {plan.trainingDay.proteinG}g
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-emerald-800">脂肪</div>
                  <div className="text-sm font-bold tabular-nums text-slate-900">
                    {plan.trainingDay.fatG}g
                  </div>
                </div>
              </div>
            </div>

            {plan.redsTriggered && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                <strong>REDs 安全锁已启动：</strong>已为您守住 {plan.minSafeKcal} kcal 安全下限，绝不复刻极低热量伤害内分泌。
              </div>
            )}

            <button
              type="button"
              onClick={onGoToOverview}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 cursor-pointer"
            >
              生成并查看完整执行看板
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
