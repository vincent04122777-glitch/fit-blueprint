import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  Barcode,
  Calendar,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { calcFoodAmountMacros, searchFoodCatalog } from '../data/foodCatalog';
import {
  DiaryMealTag,
  FoodCatalogItem,
  FoodDiaryEntry,
  NutritionPlan,
} from '../engine/types';
import { isValidBarcode, normalizeBarcode } from '../utils/openFoodFacts';
import { getPurineMeta, getTodayDateStr } from '../utils/uiText';

interface FoodDiaryPanelProps {
  allFoods: FoodCatalogItem[];
  diaryEntries: FoodDiaryEntry[];
  plan: NutritionPlan;
  activeMode: 'training' | 'rest';
  pendingQuickFood?: FoodCatalogItem | null;
  onConsumePendingQuickFood?: () => void;
  onAddEntry: (entry: FoodDiaryEntry) => void;
  onUpdateEntryAmount: (id: string, nextAmount: number) => void;
  onDeleteEntry: (id: string) => void;
  onClearDayEntries: (date: string) => void;
  onOpenBarcodeLookup: (barcode: string) => void;
}

const MEAL_TAGS: DiaryMealTag[] = ['早餐', '午餐', '晚餐', '加餐'];

export const FoodDiaryPanel: React.FC<FoodDiaryPanelProps> = ({
  allFoods,
  diaryEntries,
  plan,
  activeMode,
  pendingQuickFood,
  onConsumePendingQuickFood,
  onAddEntry,
  onUpdateEntryAmount,
  onDeleteEntry,
  onClearDayEntries,
  onOpenBarcodeLookup,
}) => {
  const uid = useId();
  const [date, setDate] = useState<string>(getTodayDateStr);
  const [query, setQuery] = useState('');
  const [pickedFood, setPickedFood] = useState<FoodCatalogItem | null>(null);
  const [amountStr, setAmountStr] = useState('100');
  const [mealTag, setMealTag] = useState<DiaryMealTag>('午餐');
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (pendingQuickFood) {
      setPickedFood(pendingQuickFood);
      setAmountStr(pendingQuickFood.basis === 'perUnit' ? '1' : '100');
      onConsumePendingQuickFood?.();
    }
  }, [pendingQuickFood, onConsumePendingQuickFood]);

  const targets = activeMode === 'training' ? plan.trainingDay : plan.restDay;
  const dayEntries = useMemo(
    () => diaryEntries.filter((e) => e.date === date),
    [diaryEntries, date]
  );

  const totals = useMemo(() => {
    let kcal = 0;
    let carbs = 0;
    let protein = 0;
    let fat = 0;
    for (const e of dayEntries) {
      kcal += e.kcal;
      carbs += e.carbs;
      protein += e.protein;
      fat += e.fat;
    }
    const r1 = (n: number) => Math.round(n * 10) / 10;
    return { kcal: Math.round(kcal), carbs: r1(carbs), protein: r1(protein), fat: r1(fat) };
  }, [dayEntries]);

  const searchHits = useMemo(() => {
    if (!query.trim()) return allFoods.slice(0, 12);
    return searchFoodCatalog(query, allFoods).slice(0, 18);
  }, [query, allFoods]);

  const looksLikeBarcode = isValidBarcode(query);

  const pickedPreview = useMemo(() => {
    if (!pickedFood) return null;
    const amt = Number(amountStr);
    return calcFoodAmountMacros(pickedFood, Number.isFinite(amt) && amt > 0 ? amt : 0);
  }, [pickedFood, amountStr]);

  const handleSelectFood = (item: FoodCatalogItem) => {
    setPickedFood(item);
    setAmountStr(item.basis === 'perUnit' ? '1' : '100');
  };

  const handleConfirmAdd = () => {
    if (!pickedFood) return;
    const amt = Number(amountStr);
    if (!Number.isFinite(amt) || amt <= 0) return;
    const macros = calcFoodAmountMacros(pickedFood, amt);
    onAddEntry({
      id: `diary_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      date,
      foodId: pickedFood.id,
      foodName: pickedFood.name,
      basis: pickedFood.basis,
      unitLabel: pickedFood.basis === 'perUnit' ? pickedFood.unitLabel.split('（')[0] : 'g',
      amount: Math.round(amt * 10) / 10,
      kcal: macros.kcal,
      carbs: macros.carbs,
      protein: macros.protein,
      fat: macros.fat,
      mealTag,
      createdAt: new Date().toISOString(),
    });
    setPickedFood(null);
    setQuery('');
  };

  const renderBar = (
    label: string,
    actual: number,
    target: number,
    unit: string,
    colorVar: string
  ) => {
    const safeTarget = Math.max(1, target);
    const pct = Math.round((actual / safeTarget) * 100);
    const barPct = Math.min(100, Math.max(0, (actual / safeTarget) * 100));
    const diff = Math.round((target - actual) * 10) / 10;
    const isOver = diff < 0;

    return (
      <div key={label} className="space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs tabular-nums">
          <span className="font-medium text-[var(--text-primary)]">{label}</span>
          <span className="text-[var(--text-secondary)]">
            <strong className="font-semibold text-[var(--text-primary)]">
              {actual}
            </strong>{' '}
            / {target} {unit} ·{' '}
            <span className={isOver ? 'font-medium text-[var(--status-warn)]' : 'text-[var(--accent-primary)]'}>
              {pct}%（{isOver ? `超出 ${Math.abs(diff)}` : `剩余 ${diff}`} {unit}）
            </span>
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)]">
          <div
            className="h-full rounded-full transition-[width] duration-300 ease-[var(--ease-apple)]"
            style={{
              width: `${barPct}%`,
              backgroundColor: isOver ? 'var(--status-warn)' : colorVar,
            }}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* 顶部日期 + 实时目标配额核销进度 */}
      <section className="apple-surface-card space-y-5 rounded-2xl bg-[var(--bg-surface)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              今日自由配餐与营养核销台
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              当前对照：{plan.hasStrengthTraining ? (activeMode === 'training' ? '力训日配额' : '休息日配额') : '每日配额'}（{targets.kcal} kcal）
            </p>
          </div>

          <label htmlFor={`${uid}-diary-date`} className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
            <Calendar className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <input
              id={`${uid}-diary-date`}
              name="diaryDate"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value || getTodayDateStr());
                setConfirmClear(false);
              }}
              aria-label="选择核销日期"
              className="bg-transparent text-xs font-medium tabular-nums text-[var(--text-primary)] focus-visible:outline-none"
            />
          </label>
        </div>

        <div className="space-y-4">
          {renderBar('总热量', totals.kcal, targets.kcal, 'kcal', 'var(--accent-primary)')}
          <div className="grid gap-4 pt-1 sm:grid-cols-3">
            {renderBar('碳水化合物', totals.carbs, targets.carbsG, 'g', 'var(--macro-carb)')}
            {renderBar('蛋白质', totals.protein, targets.proteinG, 'g', 'var(--macro-protein)')}
            {renderBar('脂肪', totals.fat, targets.fatG, 'g', 'var(--macro-fat)')}
          </div>
        </div>
      </section>

      {/* 快搜添加面板 */}
      <section className="apple-surface-card space-y-4 rounded-2xl bg-[var(--bg-surface)] p-5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            id={`${uid}-diary-search`}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索食物中文 / 英文 / 别名（如 鸡胸、chicken、牛油果、美式），或直接粘贴条码"
            aria-label="搜索食物添加到今日核销"
            className="min-h-[44px] w-full rounded-xl bg-[var(--bg-elevated)] py-2.5 pr-10 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="清空搜索词"
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </div>

        {looksLikeBarcode && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--accent-tint)] px-3.5 py-2.5 text-xs">
            <span className="inline-flex items-center gap-2 text-[var(--text-primary)]">
              <Barcode className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={1.75} aria-hidden="true" />
              检测到商品条码 <strong className="tabular-nums">{normalizeBarcode(query)}</strong>
            </span>
            <button
              type="button"
              onClick={() => onOpenBarcodeLookup(normalizeBarcode(query))}
              className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 font-semibold text-[#031A09] cursor-pointer"
            >
              去在线查询条码
            </button>
          </div>
        )}

        {pickedFood ? (
          <div className="space-y-3 rounded-xl bg-[var(--bg-elevated)] p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {pickedFood.name}
                </div>
                <div className="mt-0.5 text-xs tabular-nums text-[var(--text-secondary)]">
                  基准：{pickedFood.basis === 'perUnit' ? `每${pickedFood.unitLabel}` : '每100g'}（
                  {pickedFood.kcal} kcal / {pickedFood.carbs}C / {pickedFood.protein}P / {pickedFood.fat}F）
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPickedFood(null)}
                aria-label="取消选中"
                className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label
                  htmlFor={`${uid}-amt`}
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  实际{pickedFood.basis === 'perUnit' ? '份数' : '克重 (g)'}
                </label>
                <input
                  id={`${uid}-amt`}
                  type="number"
                  min="0.1"
                  step={pickedFood.basis === 'perUnit' ? '0.5' : '5'}
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  className="min-h-[40px] w-28 rounded-xl bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-semibold tabular-nums text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60"
                />
              </div>

              <div>
                <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  餐次标记
                </span>
                <div className="inline-flex rounded-xl bg-[var(--bg-surface)] p-1">
                  {MEAL_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setMealTag(tag)}
                      className={`min-h-[30px] rounded-lg px-2.5 text-xs cursor-pointer ${
                        mealTag === tag
                          ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleConfirmAdd}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[#031A09] hover:bg-[var(--accent-hover)] cursor-pointer"
              >
                <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>记入核销</span>
              </button>
            </div>

            {pickedPreview && (
              <div className="border-t border-[var(--separator)] pt-2.5 text-xs tabular-nums text-[var(--text-secondary)]">
                本次新增：
                <strong className="ml-1 text-[var(--text-primary)]">{pickedPreview.kcal} kcal</strong>
                <span className="ml-3 text-[var(--macro-carb)]">{pickedPreview.carbs}g 碳</span>
                <span className="ml-2.5 text-[var(--macro-protein)]">{pickedPreview.protein}g 蛋</span>
                <span className="ml-2.5 text-[var(--macro-fat)]">{pickedPreview.fat}g 脂</span>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {searchHits.length === 0 ? (
              <span className="text-xs text-[var(--text-secondary)]">
                未找到匹配食物，可切换至「食物库与条码」查条码或新建自定义食物。
              </span>
            ) : (
              searchHits.map((item) => {
                const purine = getPurineMeta(item.purineLevel);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectFood(item)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-active)] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={2} aria-hidden="true" />
                    <span>{item.name}</span>
                    {item.purineLevel === 'high' && (
                      <span className={`rounded px-1 text-xs ${purine.className}`}>{purine.label}</span>
                    )}
                    <span className="tabular-nums text-[var(--text-tertiary)]">
                      {item.kcal}kcal
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </section>

      {/* 当日已录入明细 */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-base font-semibold text-[var(--text-primary)]">
            {date} 已记录明细（{dayEntries.length} 条）
          </h4>
          {dayEntries.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClear ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onClearDayEntries(date);
                      setConfirmClear(false);
                    }}
                    className="rounded-lg bg-[var(--macro-fat-tint)] px-3 py-1.5 text-xs font-semibold text-[var(--macro-fat)] cursor-pointer"
                  >
                    确认清空当日
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] cursor-pointer"
                  >
                    取消
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--macro-fat)] cursor-pointer"
                >
                  清空当日记录
                </button>
              )}
            </div>
          )}
        </div>

        <div className="apple-surface-card overflow-hidden rounded-2xl bg-[var(--bg-surface)]">
          {dayEntries.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
              当日暂无自由记录，可在上方搜索添加食物实时核销营养配额。
            </div>
          ) : (
            <div className="divide-y divide-[var(--separator)]">
              {dayEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {entry.mealTag && (
                        <span className="rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 text-xs text-[var(--text-secondary)]">
                          {entry.mealTag}
                        </span>
                      )}
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        {entry.foodName}
                      </span>
                    </div>
                    <div className="text-xs tabular-nums text-[var(--text-secondary)]">
                      <span className="font-semibold text-[var(--text-primary)]">{entry.kcal} kcal</span>
                      <span className="ml-2.5 text-[var(--macro-carb)]">{entry.carbs}C</span>
                      <span className="ml-2 text-[var(--macro-protein)]">{entry.protein}P</span>
                      <span className="ml-2 text-[var(--macro-fat)]">{entry.fat}F</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] px-2 py-1">
                      <input
                        id={`${uid}-entry-amt-${entry.id}`}
                        name={`diaryAmount_${entry.id}`}
                        type="number"
                        min="0.1"
                        step={entry.basis === 'perUnit' ? '0.5' : '5'}
                        value={entry.amount}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v) && v > 0) {
                            onUpdateEntryAmount(entry.id, Math.round(v * 10) / 10);
                          }
                        }}
                        aria-label={`修改 ${entry.foodName} 份量`}
                        className="w-16 bg-transparent text-right text-xs font-semibold tabular-nums text-[var(--text-primary)] focus-visible:outline-none"
                      />
                      <span className="text-xs text-[var(--text-secondary)]">{entry.unitLabel}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={`删除 ${entry.foodName}`}
                      className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--macro-fat)] hover:bg-[var(--macro-fat-tint)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
