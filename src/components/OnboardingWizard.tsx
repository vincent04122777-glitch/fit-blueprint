import React, { useEffect, useId, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  ShieldAlert,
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
import { AppleSelect } from './AppleSelect';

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
  id?: string;
  name?: string;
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
  id,
  name,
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
    <div className="w-full">
      <input
        id={id}
        name={name}
        type="text"
        inputMode={allowDecimal ? 'decimal' : 'numeric'}
        autoComplete="off"
        aria-label={ariaLabel}
        aria-invalid={outOfRange || undefined}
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
        className={`w-full min-h-[40px] rounded-xl px-3.5 py-2 text-sm tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 ${
          outOfRange
            ? 'bg-[var(--status-warn-tint)] focus-visible:ring-[var(--status-warn)]/70'
            : 'bg-[var(--bg-elevated)] focus-visible:ring-[var(--accent-primary)]/60'
        }`}
      />
      {outOfRange && (
        <div className="mt-1 text-xs font-medium text-[var(--status-warn)]">
          请输入 {min}–{max} 之间的数值
        </div>
      )}
    </div>
  );
};

const FIELD_INPUT_CLS =
  'w-full min-h-[40px] rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60';

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  profile,
  plan,
  onChange,
  onSelectPreset,
  onGoToOverview,
}) => {
  const uid = useId();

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
    <div className="space-y-8">
      {/* 顶部典型人群一键体验预设：纯黑画布大标题 + 无外框浮起卡片 */}
      <section>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
            典型人群预设
          </h2>
          <span className="text-xs text-[var(--text-secondary)]">
            点击切换全站数值与 3 周体重记录演示，也可在下方自由输入真实数据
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
                className={`flex flex-col justify-between rounded-2xl p-4 text-left transition-[background-color,transform] duration-150 ease-[var(--ease-apple)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-elevated)] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)]'
                    : 'apple-surface-card bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]/80'
                }`}
              >
                <div>
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${
                        active
                          ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {preset.badge}
                    </span>
                    {active && (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">{preset.title}</div>
                  <div className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {preset.subtitle}
                  </div>
                </div>
                <div className="mt-3 text-xs font-medium text-[var(--accent-primary)]">
                  {preset.highlightNote}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* 左侧表单主区：Apple Inset Grouped 分组列表 */}
        <div className="min-w-0 space-y-8 lg:col-span-8">
          {/* 1. 基础身体档案 */}
          <section className="space-y-4">
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              1. 基础身体档案
            </h3>

            <div className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] px-5 py-1">
              {/* 称呼 */}
              <div className="grid gap-2 py-3.5 sm:grid-cols-12 sm:items-center">
                <label
                  htmlFor={`${uid}-name`}
                  className="text-sm font-medium text-[var(--text-primary)] sm:col-span-4"
                >
                  称呼 / 方案名
                </label>
                <div className="sm:col-span-8">
                  <input
                    id={`${uid}-name`}
                    name="profileName"
                    type="text"
                    autoComplete="off"
                    value={profile.name}
                    onChange={(e) => update('name', e.target.value)}
                    className={FIELD_INPUT_CLS}
                    placeholder="例如：小王…"
                  />
                </div>
              </div>

              <div className="h-px bg-[var(--separator)]" aria-hidden="true" />

              {/* 生理性别：Apple Segmented Control */}
              <div className="grid gap-2 py-3.5 sm:grid-cols-12 sm:items-center">
                <span className="text-sm font-medium text-[var(--text-primary)] sm:col-span-4">
                  生理性别
                </span>
                <div className="sm:col-span-8">
                  <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
                    {(['male', 'female'] as const).map((sex) => {
                      const active = profile.sex === sex;
                      return (
                        <button
                          key={sex}
                          type="button"
                          onClick={() => update('sex', sex)}
                          aria-pressed={active}
                          className={`min-h-[36px] rounded-[9px] text-sm transition-[background-color,color] duration-150 ease-[var(--ease-apple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer ${
                            active
                              ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
                              : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {sex === 'male' ? '男性' : '女性'}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="h-px bg-[var(--separator)]" aria-hidden="true" />

              {/* 年龄 */}
              <div className="grid gap-2 py-3.5 sm:grid-cols-12 sm:items-center">
                <label
                  htmlFor={`${uid}-age`}
                  className="text-sm font-medium text-[var(--text-primary)] sm:col-span-4"
                >
                  年龄（岁）
                </label>
                <div className="sm:col-span-8">
                  <NumericField
                    id={`${uid}-age`}
                    name="age"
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
              </div>

              <div className="h-px bg-[var(--separator)]" aria-hidden="true" />

              {/* 身高 */}
              <div className="grid gap-2 py-3.5 sm:grid-cols-12 sm:items-center">
                <label
                  htmlFor={`${uid}-height`}
                  className="text-sm font-medium text-[var(--text-primary)] sm:col-span-4"
                >
                  身高（cm）
                </label>
                <div className="sm:col-span-8">
                  <NumericField
                    id={`${uid}-height`}
                    name="heightCm"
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
              </div>

              <div className="h-px bg-[var(--separator)]" aria-hidden="true" />

              {/* 体重 */}
              <div className="grid gap-2 py-3.5 sm:grid-cols-12 sm:items-center">
                <label
                  htmlFor={`${uid}-weight`}
                  className="text-sm font-medium text-[var(--text-primary)] sm:col-span-4"
                >
                  当前体重（kg）
                </label>
                <div className="sm:col-span-8">
                  <NumericField
                    id={`${uid}-weight`}
                    name="weightKg"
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
              </div>

              <div className="h-px bg-[var(--separator)]" aria-hidden="true" />

              {/* 腰围 */}
              <div className="grid gap-2 py-3.5 sm:grid-cols-12 sm:items-center">
                <label
                  htmlFor={`${uid}-waist`}
                  className="text-sm font-medium text-[var(--text-primary)] sm:col-span-4"
                >
                  晨起腰围（cm，选填）
                </label>
                <div className="sm:col-span-8">
                  <NumericField
                    id={`${uid}-waist`}
                    name="waistCm"
                    ariaLabel="晨起腰围"
                    value={profile.waistCm}
                    min={45}
                    max={160}
                    allowDecimal={true}
                    optional={true}
                    placeholder="肚脐水平一圈，选填更准…"
                    onChange={(val) => update('waistCm', val)}
                  />
                </div>
              </div>
            </div>

            {/* 特殊代谢/健康标签：Inset Grouped 勾选行 */}
            <div>
              <div className="mb-2 pl-1 text-xs font-medium text-[var(--text-secondary)]">
                特殊代谢 / 健康标签（按现代临床营养指南自动适配）
              </div>
              <div className="apple-surface-card overflow-hidden rounded-2xl bg-[var(--bg-surface)]">
                {[
                  { id: 'normal', label: '普通健康人群', sub: '常规标准碳蛋脂配比' },
                  { id: 'insulin_resistance', label: '控糖 / 胰岛素抵抗', sub: '蛋白微增，主食优选低GI+先菜后饭' },
                  { id: 'hyperuricemia', label: '高尿酸 / 痛风管理', sub: '蛋白适度限顶，优选蛋奶/乳清/豆制品' },
                ].map((tag, idx) => {
                  const active = profile.healthTag === tag.id;
                  return (
                    <React.Fragment key={tag.id}>
                      {idx > 0 && <div className="ml-5 h-px bg-[var(--separator)]" aria-hidden="true" />}
                      <button
                        type="button"
                        onClick={() => update('healthTag', tag.id as HealthTag)}
                        aria-pressed={active}
                        className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-3 text-left transition-colors duration-150 hover:bg-[var(--bg-elevated)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[var(--text-primary)]">{tag.label}</div>
                          <div className="mt-0.5 text-xs text-[var(--text-secondary)]">{tag.sub}</div>
                        </div>
                        {active && (
                          <Check
                            className="h-5 w-5 shrink-0 text-[var(--accent-primary)]"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 2. 阶段目标与日常活动度 NEAT */}
          <section className="space-y-4">
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              2. 阶段目标与日常活动度（NEAT）
            </h3>

            {/* 当前核心目标：Inset Grouped 勾选列表 */}
            <div>
              <div className="mb-2 pl-1 text-xs font-medium text-[var(--text-secondary)]">当前核心目标</div>
              <div className="apple-surface-card overflow-hidden rounded-2xl bg-[var(--bg-surface)]">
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
                ].map((g, idx) => {
                  const active = profile.goal === g.id;
                  return (
                    <React.Fragment key={g.id}>
                      {idx > 0 && <div className="ml-5 h-px bg-[var(--separator)]" aria-hidden="true" />}
                      <button
                        type="button"
                        onClick={() => update('goal', g.id)}
                        aria-pressed={active}
                        className="flex min-h-[60px] w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors duration-150 hover:bg-[var(--bg-elevated)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[var(--text-primary)]">{g.title}</span>
                            {g.recommended && (
                              <span className="rounded bg-[var(--status-warn-tint)] px-2 py-0.5 text-xs font-medium text-[var(--status-warn)]">
                                检测到泡芙人特征 · 推荐
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {g.desc}
                          </div>
                        </div>
                        {active && (
                          <Check
                            className="h-5 w-5 shrink-0 text-[var(--accent-primary)]"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* 非运动日常活动度 NEAT：Inset Grouped 勾选列表 */}
            <div>
              <div className="mb-2 pl-1 text-xs font-medium text-[var(--text-secondary)]">
                非运动日常活动度（NEAT，按真实日常步数分级估算）
              </div>
              <div className="apple-surface-card overflow-hidden rounded-2xl bg-[var(--bg-surface)]">
                {ACTIVITY_OPTIONS.map((opt, idx) => {
                  const active = profile.activityLevel === opt.value;
                  return (
                    <React.Fragment key={opt.value}>
                      {idx > 0 && <div className="ml-5 h-px bg-[var(--separator)]" aria-hidden="true" />}
                      <button
                        type="button"
                        onClick={() => update('activityLevel', opt.value)}
                        aria-pressed={active}
                        className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-3 text-left transition-colors duration-150 hover:bg-[var(--bg-elevated)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[var(--text-primary)]">{opt.label}</div>
                          <div className="mt-0.5 text-xs text-[var(--text-secondary)]">{opt.desc}</div>
                        </div>
                        {active && (
                          <Check
                            className="h-5 w-5 shrink-0 text-[var(--accent-primary)]"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* 外食简算缓冲开关：Inset Grouped iOS Switch 行 */}
            <label htmlFor={`${uid}-simple-estimate`} className="apple-surface-card flex min-h-[64px] cursor-pointer items-center justify-between gap-4 rounded-2xl bg-[var(--bg-surface)] px-5 py-4 transition-colors duration-150 hover:bg-[var(--bg-elevated)]/70">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  开启「外食简算缓冲模式」（免称油 · 预留 8% 余地）
                </div>
                <div className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  开启后目标热量自动多留约 8% 余地对冲外食误差，且受 REDs 安全底线保护；用电子秤严格称重时保持关闭即可。
                </div>
              </div>
              <span className="relative inline-flex shrink-0 items-center">
                <input
                  id={`${uid}-simple-estimate`}
                  name="simpleEstimateModeWizard"
                  type="checkbox"
                  checked={profile.simpleEstimateMode}
                  onChange={(e) => update('simpleEstimateMode', e.target.checked)}
                  className="peer sr-only"
                />
                <span className="h-7 w-12 rounded-full bg-[#39393D] transition-colors duration-200 ease-[var(--ease-apple)] peer-checked:bg-[var(--accent-primary)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--accent-primary)]/60" />
                <span className="pointer-events-none absolute left-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[var(--ease-apple)] peer-checked:translate-x-5" />
              </span>
            </label>
          </section>

          {/* 3. 力量训练、有氧与日常作息 */}
          <section className="space-y-4">
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              3. 力量训练、有氧与日常作息餐次
            </h3>

            <div className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] px-5 py-1">
              {/* 训练场所：Segmented Control */}
              <div className="grid gap-2.5 py-4 sm:grid-cols-12 sm:items-center">
                <span className="text-sm font-medium text-[var(--text-primary)] sm:col-span-4">
                  力量训练场所
                </span>
                <div className="sm:col-span-8">
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
                    {[
                      { id: 'gym' as TrainingPlace, label: '健身房' },
                      { id: 'home' as TrainingPlace, label: '居家哑铃' },
                      { id: 'none' as TrainingPlace, label: '暂不力训' },
                    ].map((p) => {
                      const active = profile.trainingPlace === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => update('trainingPlace', p.id)}
                          aria-pressed={active}
                          className={`min-h-[36px] rounded-[9px] text-sm transition-[background-color,color] duration-150 ease-[var(--ease-apple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer ${
                            active
                              ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
                              : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="h-px bg-[var(--separator)]" aria-hidden="true" />

              {/* 每周天数：Segmented Control (0-6) */}
              <div className="grid gap-2.5 py-4 sm:grid-cols-12 sm:items-center">
                <div className="sm:col-span-4">
                  <div className="text-sm font-medium text-[var(--text-primary)]">每周可练天数</div>
                  <div className="mt-0.5 text-xs text-[var(--text-secondary)]">1–2 天自动切 MED 保肌</div>
                </div>
                <div className="sm:col-span-8">
                  <div className="grid grid-cols-7 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
                    {[0, 1, 2, 3, 4, 5, 6].map((d) => {
                      const active = profile.daysPerWeek === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => update('daysPerWeek', d)}
                          aria-pressed={active}
                          className={`min-h-[36px] rounded-[9px] text-sm tabular-nums transition-[background-color,color] duration-150 ease-[var(--ease-apple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer ${
                            active
                              ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
                              : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {profile.trainingPlace !== 'none' && profile.daysPerWeek > 0 && (
                <>
                  <div className="h-px bg-[var(--separator)]" aria-hidden="true" />
                  <div className="grid gap-2 py-3.5 sm:grid-cols-12 sm:items-center">
                    <label
                      htmlFor={`${uid}-experience`}
                      className="text-sm font-medium text-[var(--text-primary)] sm:col-span-4"
                    >
                      力训经验
                    </label>
                    <div className="sm:col-span-8">
                      <AppleSelect
                        id={`${uid}-experience`}
                        value={profile.experience}
                        onChange={(e) => update('experience', e.target.value as ExperienceLevel)}
                        className="min-h-[40px]"
                      >
                        <option value="novice">新手（系统练 &lt;6个月）</option>
                        <option value="intermediate">有基础（6个月–2年）</option>
                        <option value="advanced">老手（&gt;2年）</option>
                      </AppleSelect>
                    </div>
                  </div>

                  <div className="h-px bg-[var(--separator)]" aria-hidden="true" />
                  <div className="grid gap-2 py-3.5 sm:grid-cols-12 sm:items-center">
                    <label
                      htmlFor={`${uid}-focus`}
                      className="text-sm font-medium text-[var(--text-primary)] sm:col-span-4"
                    >
                      审美 / 功能侧重
                    </label>
                    <div className="sm:col-span-8">
                      <AppleSelect
                        id={`${uid}-focus`}
                        value={profile.focus}
                        onChange={(e) => update('focus', e.target.value as TrainingFocus)}
                        className="min-h-[40px]"
                      >
                        <option value="balanced">全身均衡发展（推荐）</option>
                        <option value="glutes_legs">臀腿与核心侧重（保留上肢抗圆肩）</option>
                        <option value="upper_v">上肢肩背倒三角侧重</option>
                        <option value="minimal_preserve">极简保肌省时（每动作精简组数）</option>
                      </AppleSelect>
                    </div>
                  </div>

                  <div className="h-px bg-[var(--separator)]" aria-hidden="true" />
                  <div className="grid gap-2 py-3.5 sm:grid-cols-12 sm:items-center">
                    <label
                      htmlFor={`${uid}-training-time`}
                      className="text-sm font-medium text-[var(--text-primary)] sm:col-span-4"
                    >
                      力训日通常何时练
                    </label>
                    <div className="sm:col-span-8">
                      <AppleSelect
                        id={`${uid}-training-time`}
                        value={profile.trainingTime}
                        onChange={(e) => update('trainingTime', e.target.value as TrainingTimeSlot)}
                        className="min-h-[40px]"
                      >
                        {TIME_OPTIONS.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </AppleSelect>
                    </div>
                  </div>
                </>
              )}

              <div className="h-px bg-[var(--separator)]" aria-hidden="true" />

              {/* 每日餐次习惯 */}
              <div className="py-4">
                <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--text-primary)]">每日餐次习惯</span>
                  <span className="text-xs text-[var(--text-secondary)]">
                    Trommelen 2023 证实蛋白无 25g 单餐上限
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1 sm:grid-cols-4">
                  {[
                    { id: '3meals' as MealPattern, label: '规律三餐制', sub: '省心好坚持' },
                    { id: '4meals' as MealPattern, label: '3正餐+1加餐', sub: '兼顾练前后' },
                    { id: '5meals' as MealPattern, label: '经典五餐制', sub: '练前后细拆' },
                    { id: 'if168' as MealPattern, label: '16+8 限时', sub: '跳过早饭' },
                  ].map((mp) => {
                    const active = profile.mealPattern === mp.id;
                    return (
                      <button
                        key={mp.id}
                        type="button"
                        onClick={() => update('mealPattern', mp.id)}
                        aria-pressed={active}
                        className={`rounded-[9px] px-2.5 py-2 text-left transition-[background-color,color] duration-150 ease-[var(--ease-apple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer ${
                          active
                            ? 'bg-[var(--bg-active)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <div className="text-xs font-semibold">{mp.label}</div>
                        <div className="mt-0.5 text-xs opacity-80">{mp.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="h-px bg-[var(--separator)]" aria-hidden="true" />

              {/* 主动有氧项目 */}
              <div className="grid gap-2 py-3.5 sm:grid-cols-12 sm:items-center">
                <label
                  htmlFor={`${uid}-cardio-id`}
                  className="text-sm font-medium text-[var(--text-primary)] sm:col-span-4"
                >
                  主动有氧项目
                </label>
                <div className="sm:col-span-8">
                  <AppleSelect
                    id={`${uid}-cardio-id`}
                    value={profile.cardioActivityId}
                    onChange={(e) => update('cardioActivityId', e.target.value)}
                    className="min-h-[40px]"
                  >
                    {CARDIO_ACTIVITIES.map((a) => (
                      <option key={a.id} value={a.id}>
                        [{a.category}] {a.name}（{a.met2024} MET{a.impact === 'low' ? ' · 护膝' : ''}）
                      </option>
                    ))}
                  </AppleSelect>
                </div>
              </div>

              <div className="h-px bg-[var(--separator)]" aria-hidden="true" />

              {/* 每周有氧时长 */}
              <div className="grid gap-2 py-3.5 sm:grid-cols-12 sm:items-center">
                <label
                  htmlFor={`${uid}-cardio-min`}
                  className="text-sm font-medium text-[var(--text-primary)] sm:col-span-4"
                >
                  每周计划有氧（分钟）
                </label>
                <div className="flex min-h-[40px] items-center gap-3 rounded-xl bg-[var(--bg-elevated)] px-3.5 sm:col-span-8">
                  <input
                    id={`${uid}-cardio-min`}
                    type="range"
                    min={0}
                    max={420}
                    step={15}
                    value={profile.cardioMinutesPerWeek}
                    onChange={(e) => update('cardioMinutesPerWeek', Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                  <span className="w-16 shrink-0 text-right text-sm font-semibold tabular-nums text-[var(--accent-primary)]">
                    {profile.cardioMinutesPerWeek} 分
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* 右侧 Sticky 实时评测反馈卡 */}
        <aside className="lg:col-span-4">
          <div className="sticky top-32 space-y-3">
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              实时人体指标预览
            </h3>

            <div className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] px-5 py-2">
              <div className="grid grid-cols-2 gap-4 py-4">
                <div>
                  <div className="text-xs text-[var(--text-secondary)]">BMI 指数</div>
                  <div className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
                    {plan.bmi}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[var(--accent-primary)]">
                    {plan.bmiCategory}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[var(--text-secondary)]">估算体脂 / 去脂</div>
                  <div className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
                    {plan.estimatedBodyFatPct}%
                  </div>
                  <div className="mt-0.5 text-xs tabular-nums text-[var(--text-secondary)]">
                    FFM ≈ {plan.ffmKg} kg
                  </div>
                </div>
              </div>

              {plan.whtr !== undefined && (
                <>
                  <div className="h-px bg-[var(--separator)]" aria-hidden="true" />
                  <div className="py-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-secondary)]">腰高比（WHtR）</span>
                      <span className="font-semibold tabular-nums text-[var(--text-primary)]">{plan.whtr}</span>
                    </div>
                    <div className="mt-1 text-xs font-medium text-[var(--macro-protein)]">{plan.whtrStatus}</div>
                  </div>
                </>
              )}

              <div className="h-px bg-[var(--separator)]" aria-hidden="true" />

              <div className="py-4">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    {profile.daysPerWeek > 0 && profile.trainingPlace !== 'none'
                      ? '力训日目标摄入'
                      : '每日目标摄入'}
                  </span>
                  <span className="text-[28px] leading-none font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
                    {plan.targetTrainingKcal}
                    <span className="ml-1 text-xs font-medium text-[var(--text-secondary)]">kcal</span>
                  </span>
                </div>
                {profile.daysPerWeek > 0 && profile.trainingPlace !== 'none' && (
                  <div className="mt-2 flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span>休息日目标摄入</span>
                    <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                      {plan.targetRestKcal} kcal
                    </span>
                  </div>
                )}

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--separator)] pt-3.5 text-center">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--macro-carb)]" aria-hidden="true" />
                      碳水
                    </div>
                    <div className="mt-1 text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                      {plan.trainingDay.carbsG} g
                    </div>
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--macro-protein)]" aria-hidden="true" />
                      蛋白质
                    </div>
                    <div className="mt-1 text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                      {plan.trainingDay.proteinG} g
                    </div>
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--macro-fat)]" aria-hidden="true" />
                      脂肪
                    </div>
                    <div className="mt-1 text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                      {plan.trainingDay.fatG} g
                    </div>
                  </div>
                </div>
              </div>

              {plan.redsTriggered && (
                <>
                  <div className="h-px bg-[var(--separator)]" aria-hidden="true" />
                  <div className="flex items-start gap-2.5 py-3.5 text-xs leading-relaxed text-[var(--text-primary)]">
                    <ShieldAlert
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warn)]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="font-semibold text-[var(--status-warn)]">REDs 安全锁已启动：</strong>
                      已守住 {plan.minSafeKcal} kcal 安全下限，避免极低热量损伤内分泌。
                    </span>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onGoToOverview}
              className="flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-2xl bg-[var(--accent-primary)] px-4 py-3 text-sm font-semibold text-[#031A09] transition-[background-color,transform] duration-150 ease-[var(--ease-apple)] hover:bg-[var(--accent-hover)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/70 cursor-pointer"
            >
              <span>生成并查看完整执行看板</span>
              <ChevronRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
