import React, { useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Apple,
  Ban,
  Barcode,
  Check,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  Info,
  Search,
  ShieldAlert,
  Sparkles,
  Star,
  Wine,
} from 'lucide-react';
import {
  FOOD_CATALOG,
  calcSuggestedMealPortion,
  getFoodMealSwapRoles,
  searchFoodCatalog,
} from '../data/foodCatalog';
import {
  ALCOHOL_ITEMS,
  calcCardioKcal,
  calcMinutesNeededToOffsetKcal,
  getCardioById,
} from '../engine/cardio';
import {
  ABSORB_OIL_DISH_WARNINGS,
  CARB_FOODS,
  FRUIT_EXCHANGES,
  HIGH_FAT_MEAT_BLACKLIST,
  LOW_CAL_SNACKS,
  PROTEIN_FOODS,
  SUGAR_OIL_BLACKLIST,
  TAKEOUT_GUIDE,
} from '../engine/foods';
import {
  CustomFoodItem,
  FoodCatalogItem,
  FoodDiaryEntry,
  MealSlot,
  NutritionPlan,
  UserProfile,
} from '../engine/types';
import { getPurineMeta, hasWarningMarker, stripDecorativeEmoji } from '../utils/uiText';
import { AppleSelect } from './AppleSelect';
import { FoodDiaryPanel } from './FoodDiaryPanel';
import { FoodLibraryModal } from './FoodLibraryModal';

interface MealPlanBoardProps {
  profile: UserProfile;
  plan: NutritionPlan;
  customFoods: CustomFoodItem[];
  diaryEntries: FoodDiaryEntry[];
  onSaveCustomFood: (food: CustomFoodItem) => void;
  onDeleteCustomFood: (id: string) => void;
  onAddDiaryEntry: (entry: FoodDiaryEntry) => void;
  onUpdateDiaryAmount: (id: string, nextAmount: number) => void;
  onDeleteDiaryEntry: (id: string) => void;
  onClearDayDiary: (date: string) => void;
  onNotify: (msg: string) => void;
}

type MealSubTab = 'planner' | 'diary' | 'library';

const LEGACY_CARB_IDS = new Set(CARB_FOODS.map((f) => f.id));
const LEGACY_PROT_IDS = new Set(PROTEIN_FOODS.map((f) => f.id));

export const MealPlanBoard: React.FC<MealPlanBoardProps> = ({
  profile,
  plan,
  customFoods,
  diaryEntries,
  onSaveCustomFood,
  onDeleteCustomFood,
  onAddDiaryEntry,
  onUpdateDiaryAmount,
  onDeleteDiaryEntry,
  onClearDayDiary,
  onNotify,
}) => {
  const uid = useId();
  const hasStrength = plan.hasStrengthTraining;
  const [subTab, setSubTab] = useState<MealSubTab>('planner');
  const [dayMode, setDayMode] = useState<'training' | 'rest'>(hasStrength ? 'training' : 'rest');

  // 餐次选择与换算池默认折叠状态（收尾 Apple Dark 视觉抛光 #1）
  const [selectedCarbsByMeal, setSelectedCarbsByMeal] = useState<Record<string, string[]>>({});
  const [selectedProtsByMeal, setSelectedProtsByMeal] = useState<Record<string, string[]>>({});
  const [expandedMeals, setExpandedMeals] = useState<Record<string, boolean>>({});
  const [mealSearchBySlot, setMealSearchBySlot] = useState<Record<string, string>>({});

  // 子页跨跳桥接：条码预填 / 快捷记入今日核销
  const [prefillBarcode, setPrefillBarcode] = useState<string>('');
  const [pendingQuickFood, setPendingQuickFood] = useState<FoodCatalogItem | null>(null);

  // 水果置换器状态
  const [fruitId, setFruitId] = useState(FRUIT_EXCHANGES[0].id);
  const [fruitGrams, setFruitGrams] = useState(180);

  // 酒水/奶茶对冲器状态
  const [alcoholId, setAlcoholId] = useState(ALCOHOL_ITEMS[1].id);
  const [alcoholQty, setAlcoholQty] = useState(2);

  const activeMode = hasStrength ? dayMode : 'rest';
  const meals: MealSlot[] = activeMode === 'training' ? plan.trainingMeals : plan.restMeals;

  // 合并自定义食物 + 权威食物库
  const allFoods = useMemo<FoodCatalogItem[]>(
    () => [...customFoods, ...FOOD_CATALOG],
    [customFoods]
  );

  const foodById = useMemo(() => {
    const map = new Map<string, FoodCatalogItem>();
    for (const f of allFoods) map.set(f.id, f);
    return map;
  }, [allFoods]);

  // 严格按阈值筛选可入主食/蛋白替换池的食物（含合格自定义食物）
  const carbPoolFoods = useMemo(() => {
    const qualifying = allFoods.filter((f) => getFoodMealSwapRoles(f).canSwapCarb);
    return qualifying;
  }, [allFoods]);

  const proteinPoolFoods = useMemo(() => {
    const qualifying = allFoods.filter((f) => getFoodMealSwapRoles(f).canSwapProtein);
    return qualifying;
  }, [allFoods]);

  // 默认展开池标签：原高频主食/蛋白 + 符合阈值的自定义食物
  const quickCarbOptions = useMemo(() => {
    const customEligible = customFoods.filter((f) => getFoodMealSwapRoles(f).canSwapCarb);
    const defaults = FOOD_CATALOG.filter((f) => LEGACY_CARB_IDS.has(f.id));
    return [...customEligible, ...defaults];
  }, [customFoods]);

  const quickProtOptions = useMemo(() => {
    const customEligible = customFoods.filter((f) => getFoodMealSwapRoles(f).canSwapProtein);
    const defaults = FOOD_CATALOG.filter((f) => LEGACY_PROT_IDS.has(f.id));
    return [...customEligible, ...defaults];
  }, [customFoods]);

  const getMealCarbs = (mealId: string): string[] => {
    const picked = selectedCarbsByMeal[mealId];
    if (picked) {
      const valid = picked.filter((id) => foodById.has(id));
      if (valid.length > 0) return valid;
    }
    if (mealId === 'm1' || mealId === 'r1') {
      return profile.healthTag === 'insulin_resistance'
        ? ['oat_bran']
        : ['toast_bread', 'instant_oats'];
    }
    return profile.healthTag === 'insulin_resistance'
      ? ['sweet_potato', 'whole_wheat_pasta_cooked']
      : ['cooked_rice'];
  };

  const getMealProts = (mealId: string): string[] => {
    const picked = selectedProtsByMeal[mealId];
    if (picked) {
      const valid = picked.filter((id) => foodById.has(id));
      if (valid.length > 0) return valid;
    }
    if (mealId === 'm1' || mealId === 'r1') {
      return ['whole_egg', 'milk_250'];
    }
    if (profile.healthTag === 'hyperuricemia') {
      return ['cooked_lean_meat', 'whey_powder', 'firm_tofu'];
    }
    return ['cooked_lean_meat'];
  };

  const toggleSelection = (
    setter: React.Dispatch<React.SetStateAction<Record<string, string[]>>>,
    currentList: string[],
    mealId: string,
    foodId: string
  ) => {
    const exists = currentList.includes(foodId);
    let next = exists ? currentList.filter((x) => x !== foodId) : [...currentList, foodId];
    if (next.length === 0) next = [foodId];
    setter((prev) => ({ ...prev, [mealId]: next }));
  };

  const toggleMealExpand = (mealId: string) => {
    setExpandedMeals((prev) => ({ ...prev, [mealId]: !prev[mealId] }));
  };

  // 水果置换计算
  const fruitInfo = useMemo(() => {
    const item = FRUIT_EXCHANGES.find((f) => f.id === fruitId) ?? FRUIT_EXCHANGES[0];
    const fruitCarbs = Math.round((fruitGrams * item.carbPer100g) / 100);
    const riceOffsetG = Math.round(fruitCarbs / 0.26);
    return { item, fruitCarbs, riceOffsetG };
  }, [fruitId, fruitGrams]);

  // 酒水真实净有氧计算
  const alcoholInfo = useMemo(() => {
    const drink = ALCOHOL_ITEMS.find((a) => a.id === alcoholId) ?? ALCOHOL_ITEMS[0];
    const totalKcal = drink.kcalPerUnit * alcoholQty;
    const cardio = getCardioById(profile.cardioActivityId);
    const cardioRate = calcCardioKcal(cardio.met2024, profile.weightKg, profile.age, 60);
    const neededMinutes = calcMinutesNeededToOffsetKcal(totalKcal, cardioRate.effectiveNetPerHour);
    const naiveMinutes = calcMinutesNeededToOffsetKcal(totalKcal, cardioRate.grossNetPerHour);
    return { drink, totalKcal, cardio, cardioRate, neededMinutes, naiveMinutes };
  }, [alcoholId, alcoholQty, profile]);

  const dayTotals = activeMode === 'training' ? plan.trainingDay : plan.restDay;
  const customIdSet = useMemo(() => new Set(customFoods.map((f) => f.id)), [customFoods]);

  return (
    <div className="space-y-8">
      {/* 顶部标题 + 三段模式切换 + 力训/休息日切换 */}
      <section className="space-y-4 pt-1">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-[28px]">
              每日可执行食谱与营养核销
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              内置 {FOOD_CATALOG.length} 条权威食物数据，支持免 Key 条码查包装、kJ 换算与今日自由核销
            </p>
          </div>

          {hasStrength && (
            <div className="no-print inline-flex rounded-xl bg-[var(--bg-surface)] p-1">
              <button
                type="button"
                onClick={() => setDayMode('training')}
                aria-pressed={activeMode === 'training'}
                className={`min-h-[36px] rounded-[9px] px-3.5 py-1.5 text-xs tabular-nums transition-[background-color,color] duration-150 ease-[var(--ease-apple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer ${
                  activeMode === 'training'
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
                    : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                力训日（{plan.trainingDay.kcal} kcal）
              </button>
              <button
                type="button"
                onClick={() => setDayMode('rest')}
                aria-pressed={activeMode === 'rest'}
                className={`min-h-[36px] rounded-[9px] px-3.5 py-1.5 text-xs tabular-nums transition-[background-color,color] duration-150 ease-[var(--ease-apple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer ${
                  activeMode === 'rest'
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
                    : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                休息日（{plan.restDay.kcal} kcal）
              </button>
            </div>
          )}
        </div>

        {/* 饮食模块三级 Apple Segmented Control */}
        <div
          role="tablist"
          aria-label="饮食模块视图"
          className="no-print inline-flex w-full gap-1 rounded-xl bg-[var(--bg-surface)] p-1 sm:w-auto"
        >
          {[
            { id: 'planner' as MealSubTab, label: '按餐配额换算' },
            { id: 'diary' as MealSubTab, label: `今日核销台` },
            {
              id: 'library' as MealSubTab,
              label: `食物库与条码${customFoods.length > 0 ? ` (${customFoods.length})` : ''}`,
            },
          ].map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`min-h-[36px] flex-1 whitespace-nowrap rounded-[9px] px-3.5 py-1.5 text-xs transition-[background-color,color] duration-150 ease-[var(--ease-apple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer sm:flex-none ${
                  active
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
                    : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {subTab === 'diary' && (
        <FoodDiaryPanel
          allFoods={allFoods}
          diaryEntries={diaryEntries}
          plan={plan}
          activeMode={activeMode}
          pendingQuickFood={pendingQuickFood}
          onConsumePendingQuickFood={() => setPendingQuickFood(null)}
          onAddEntry={onAddDiaryEntry}
          onUpdateEntryAmount={onUpdateDiaryAmount}
          onDeleteEntry={onDeleteDiaryEntry}
          onClearDayEntries={onClearDayDiary}
          onOpenBarcodeLookup={(code) => {
            setPrefillBarcode(code);
            setSubTab('library');
          }}
        />
      )}

      {subTab === 'library' && (
        <FoodLibraryModal
          allFoods={allFoods}
          customFoods={customFoods}
          prefillBarcode={prefillBarcode}
          onConsumePrefillBarcode={() => setPrefillBarcode('')}
          onSaveCustomFood={onSaveCustomFood}
          onDeleteCustomFood={onDeleteCustomFood}
          onQuickAddToDiary={(food) => {
            setPendingQuickFood(food);
            setSubTab('diary');
          }}
          onNotify={onNotify}
        />
      )}

      {subTab === 'planner' && (
        <>
          {/* 全天配额与免称油指导 */}
          <div className="grid gap-5 lg:grid-cols-12">
            <section className="apple-surface-card flex flex-col justify-center rounded-2xl bg-[var(--bg-surface)] px-5 py-2 lg:col-span-5">
              {[
                { label: '全天碳水配额', val: dayTotals.carbsG, dot: 'var(--macro-carb)' },
                { label: '全天蛋白质配额', val: dayTotals.proteinG, dot: 'var(--macro-protein)' },
                { label: '全天脂肪配额', val: dayTotals.fatG, dot: 'var(--macro-fat)' },
              ].map((row, idx) => (
                <React.Fragment key={row.label}>
                  {idx > 0 && <div className="ml-4 h-px bg-[var(--separator)]" aria-hidden="true" />}
                  <div className="flex items-center justify-between gap-3 py-3.5">
                    <span className="inline-flex items-center gap-2.5 text-sm font-medium text-[var(--text-secondary)]">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: row.dot }}
                        aria-hidden="true"
                      />
                      {row.label}
                    </span>
                    <span className="text-xl font-bold tabular-nums text-[var(--text-primary)]">
                      {row.val} <span className="text-xs font-medium text-[var(--text-secondary)]">g</span>
                    </span>
                  </div>
                </React.Fragment>
              ))}
            </section>

            <section className="apple-surface-card flex flex-col justify-between rounded-2xl bg-[var(--bg-surface)] p-5 lg:col-span-7">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <ChefHat className="h-4 w-4 text-[var(--macro-fat)]" strokeWidth={1.75} aria-hidden="true" />
                  <span>脂肪免称油实操方案（目标：{dayTotals.fatG} g/天）</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {plan.fatGuidanceSummary}
                </p>
              </div>

              <div className="mt-4 grid gap-2 border-t border-[var(--separator)] pt-3.5 text-xs sm:grid-cols-2">
                <div className="flex items-start gap-2 text-[var(--text-secondary)]">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>瘦肉定义：无白色脂肪层猪牛羊 / 去皮鸡鸭 / 鱼虾 / 肝肾肚血心</span>
                </div>
                <div className="flex items-start gap-2 text-[var(--text-secondary)]">
                  <Ban
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--macro-fat)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>严控：高脂肉（肥牛排骨鸡皮）&amp; 糖油混合物（蛋糕油条膨化）</span>
                </div>
              </div>
            </section>
          </div>

          {/* 各餐卡片列表：换算池默认折叠，右侧「调整食材」按需展开 */}
          <div className="space-y-5">
            {meals.map((meal) => {
              const pickedCarbs = getMealCarbs(meal.id);
              const pickedProts = getMealProts(meal.id);
              const carbShare = meal.carbG / Math.max(1, pickedCarbs.length);
              const protShare = meal.proteinG / Math.max(1, pickedProts.length);
              const isExpanded = Boolean(expandedMeals[meal.id]);
              const mealQuery = mealSearchBySlot[meal.id] ?? '';

              const searchedCarbs = mealQuery.trim()
                ? searchFoodCatalog(mealQuery, carbPoolFoods).slice(0, 12)
                : [];
              const searchedProts = mealQuery.trim()
                ? searchFoodCatalog(mealQuery, proteinPoolFoods).slice(0, 12)
                : [];

              return (
                <section
                  key={meal.id}
                  className="print-card apple-surface-card overflow-hidden rounded-2xl bg-[var(--bg-surface)]"
                >
                  {/* 餐次头部 */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--separator)] px-5 py-4">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <h3 className="text-base font-semibold text-[var(--text-primary)]">{meal.label}</h3>
                      <span className="text-xs font-medium text-[var(--accent-primary)]">{meal.roleLabel}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs font-medium tabular-nums">
                      <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                        <span className="h-2 w-2 rounded-full bg-[var(--macro-carb)]" aria-hidden="true" />
                        碳水 <strong className="font-semibold text-[var(--text-primary)]">{meal.carbG}g</strong> ({meal.carbPct}%)
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                        <span className="h-2 w-2 rounded-full bg-[var(--macro-protein)]" aria-hidden="true" />
                        蛋白 <strong className="font-semibold text-[var(--text-primary)]">{meal.proteinG}g</strong> ({meal.proteinPct}%)
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleMealExpand(meal.id)}
                        aria-expanded={isExpanded}
                        className="no-print inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-active)] cursor-pointer"
                      >
                        <span>{isExpanded ? '收起调整' : '调整食材'}</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 text-[var(--text-secondary)] transition-transform duration-200 ease-[var(--ease-apple)] ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>

                  {/* 双栏直分：主食碳水 | 优质蛋白 */}
                  <div className="grid divide-y divide-[var(--separator)] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
                    {/* 主食碳水栏 */}
                    <div className="flex flex-col justify-between p-5">
                      <div>
                        <div className="mb-2 flex items-center justify-between gap-2 text-xs font-medium text-[var(--text-secondary)]">
                          <span className="inline-flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-[var(--macro-carb)]" aria-hidden="true" />
                            本餐主食碳水清单
                          </span>
                          <span className="tabular-nums">
                            所选 {pickedCarbs.length} 项各 {Math.round(carbShare)}g 碳水
                          </span>
                        </div>

                        <div className="divide-y divide-[var(--separator)]">
                          {pickedCarbs.map((fid) => {
                            const food = foodById.get(fid);
                            if (!food) return null;
                            const portion = calcSuggestedMealPortion(food, carbShare, 'carb');
                            const rawNote = food.rawCookNote ?? '';
                            const noteText = stripDecorativeEmoji(rawNote);
                            const isWarn = hasWarningMarker(rawNote);

                            return (
                              <div key={fid} className="flex items-start justify-between gap-3 py-3.5">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                                      {food.name}
                                    </span>
                                    {customIdSet.has(food.id) && (
                                      <span className="rounded-md bg-[var(--accent-tint)] px-1.5 py-0.5 text-xs font-medium text-[var(--accent-primary)]">
                                        自定义
                                      </span>
                                    )}
                                    <span
                                      className={`rounded-md px-1.5 py-0.5 text-xs font-medium ${
                                        food.satiety === '高'
                                          ? 'bg-[var(--accent-tint)] text-[var(--accent-primary)]'
                                          : food.satiety === '中'
                                          ? 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                                          : 'bg-[var(--macro-fat-tint)] text-[var(--macro-fat)]'
                                      }`}
                                    >
                                      饱腹:{food.satiety}
                                    </span>
                                    <span className="rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                                      GI:{food.gi}
                                    </span>
                                  </div>
                                  <div className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                                    {isWarn && (
                                      <AlertTriangle
                                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-warn)]"
                                        strokeWidth={1.75}
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span>
                                      {food.stateLabel} · {noteText || food.sourceTag}
                                    </span>
                                  </div>
                                </div>

                                <div className="shrink-0 text-right tabular-nums">
                                  <div className="text-xl font-bold text-[var(--macro-carb)]">
                                    {portion.displayText}
                                  </div>
                                  {portion.subPieceText && (
                                    <div className="text-xs text-[var(--text-secondary)]">
                                      {portion.subPieceText}
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* 展开后的主食替换池 */}
                      {isExpanded && (
                        <div className="no-print mt-3 border-t border-[var(--separator)] pt-3">
                          <div className="mb-2 text-xs text-[var(--text-secondary)]">
                            更换或组合主食（含符合阈值的自定义食物）：
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {quickCarbOptions.map((food) => {
                              const active = pickedCarbs.includes(food.id);
                              return (
                                <button
                                  key={food.id}
                                  type="button"
                                  onClick={() =>
                                    toggleSelection(setSelectedCarbsByMeal, pickedCarbs, meal.id, food.id)
                                  }
                                  aria-pressed={active}
                                  className={`inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--macro-carb)]/60 cursor-pointer ${
                                    active
                                      ? 'bg-[var(--macro-carb-tint)] font-semibold text-[var(--macro-carb)]'
                                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-active)] hover:text-[var(--text-primary)]'
                                  }`}
                                >
                                  {active && <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />}
                                  <span>{food.name}</span>
                                  {customIdSet.has(food.id) && (
                                    <span className="text-xs text-[var(--accent-primary)]">自定义</span>
                                  )}
                                  {profile.healthTag === 'insulin_resistance' && food.insulinFriendly && (
                                    <span className="inline-flex items-center gap-0.5 text-xs text-[var(--accent-primary)]">
                                      <Star className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                                      控糖
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 优质蛋白栏 */}
                    <div className="flex flex-col justify-between p-5">
                      <div>
                        <div className="mb-2 flex items-center justify-between gap-2 text-xs font-medium text-[var(--text-secondary)]">
                          <span className="inline-flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-[var(--macro-protein)]" aria-hidden="true" />
                            本餐优质蛋白清单
                          </span>
                          <span className="tabular-nums">
                            所选 {pickedProts.length} 项各 {Math.round(protShare)}g 蛋白
                          </span>
                        </div>

                        <div className="divide-y divide-[var(--separator)]">
                          {pickedProts.map((pid) => {
                            const food = foodById.get(pid);
                            if (!food) return null;
                            const portion = calcSuggestedMealPortion(food, protShare, 'protein');
                            const purine = getPurineMeta(food.purineLevel);
                            const rawNote = food.rawCookNote ?? '';
                            const noteText = stripDecorativeEmoji(rawNote);
                            const isWarn = hasWarningMarker(rawNote);

                            return (
                              <div key={pid} className="flex items-start justify-between gap-3 py-3.5">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                                      {food.name}
                                    </span>
                                    {customIdSet.has(food.id) && (
                                      <span className="rounded-md bg-[var(--accent-tint)] px-1.5 py-0.5 text-xs font-medium text-[var(--accent-primary)]">
                                        自定义
                                      </span>
                                    )}
                                    <span className={`rounded-md px-1.5 py-0.5 text-xs font-medium ${purine.className}`}>
                                      {purine.label}
                                    </span>
                                  </div>
                                  <div className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                                    {isWarn && (
                                      <AlertTriangle
                                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-warn)]"
                                        strokeWidth={1.75}
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span>
                                      {food.fatNote ? `${food.fatNote} · ` : `${food.stateLabel} · `}
                                      {noteText || food.sourceTag}
                                    </span>
                                  </div>
                                </div>

                                <div className="shrink-0 text-right tabular-nums">
                                  <div className="text-xl font-bold text-[var(--macro-protein)]">
                                    {portion.displayText}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* 展开后的蛋白替换池 */}
                      {isExpanded && (
                        <div className="no-print mt-3 border-t border-[var(--separator)] pt-3">
                          <div className="mb-2 text-xs text-[var(--text-secondary)]">
                            更换或组合蛋白（含符合阈值的自定义食物）：
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {quickProtOptions.map((food) => {
                              const active = pickedProts.includes(food.id);
                              return (
                                <button
                                  key={food.id}
                                  type="button"
                                  onClick={() =>
                                    toggleSelection(setSelectedProtsByMeal, pickedProts, meal.id, food.id)
                                  }
                                  aria-pressed={active}
                                  className={`inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--macro-protein)]/60 cursor-pointer ${
                                    active
                                      ? 'bg-[var(--macro-protein-tint)] font-semibold text-[var(--macro-protein)]'
                                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-active)] hover:text-[var(--text-primary)]'
                                  }`}
                                >
                                  {active && <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />}
                                  <span>{food.name.split('（')[0]}</span>
                                  {customIdSet.has(food.id) && (
                                    <span className="text-xs text-[var(--accent-primary)]">自定义</span>
                                  )}
                                  {profile.healthTag === 'hyperuricemia' && food.purineLevel === 'low' && (
                                    <span className="inline-flex items-center gap-0.5 text-xs text-[var(--accent-primary)]">
                                      <Star className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                                      低嘌呤
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 展开时附加：权威库快搜 + 条码/自定义快捷入口 */}
                  {isExpanded && (
                    <div className="no-print space-y-3 border-t border-[var(--separator)] bg-[var(--bg-elevated)]/40 px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative min-w-[200px] flex-1">
                          <Search
                            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <input
                            id={`${uid}-meal-search-${meal.id}`}
                            name={`mealSearch_${meal.id}`}
                            aria-label={`快搜加入${meal.label}的食物`}
                            type="text"
                            value={mealQuery}
                            onChange={(e) =>
                              setMealSearchBySlot((prev) => ({ ...prev, [meal.id]: e.target.value }))
                            }
                            placeholder="从 200+ 食物库快搜加入本餐（如 藜麦、鸡胸生重、虾仁、希腊酸奶）"
                            className="min-h-[36px] w-full rounded-xl bg-[var(--bg-elevated)] py-1.5 pr-3 pl-9 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setSubTab('library')}
                          className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--bg-active)] cursor-pointer"
                        >
                          <Barcode className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                          <span>条码查食物 / 新建自定义</span>
                        </button>
                      </div>

                      {mealQuery.trim() && (
                        <div className="grid gap-3 text-xs sm:grid-cols-2">
                          <div>
                            <div className="mb-1.5 text-[var(--macro-carb)]">匹配主食碳水：</div>
                            <div className="flex flex-wrap gap-1.5">
                              {searchedCarbs.length === 0 ? (
                                <span className="text-[var(--text-tertiary)]">无匹配主食</span>
                              ) : (
                                searchedCarbs.map((food) => {
                                  const active = pickedCarbs.includes(food.id);
                                  return (
                                    <button
                                      key={food.id}
                                      type="button"
                                      onClick={() =>
                                        toggleSelection(setSelectedCarbsByMeal, pickedCarbs, meal.id, food.id)
                                      }
                                      className={`rounded-lg px-2 py-1 cursor-pointer ${
                                        active
                                          ? 'bg-[var(--macro-carb-tint)] font-semibold text-[var(--macro-carb)]'
                                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                      }`}
                                    >
                                      {food.name}
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </div>
                          <div>
                            <div className="mb-1.5 text-[var(--macro-protein)]">匹配优质蛋白：</div>
                            <div className="flex flex-wrap gap-1.5">
                              {searchedProts.length === 0 ? (
                                <span className="text-[var(--text-tertiary)]">无匹配蛋白</span>
                              ) : (
                                searchedProts.map((food) => {
                                  const active = pickedProts.includes(food.id);
                                  return (
                                    <button
                                      key={food.id}
                                      type="button"
                                      onClick={() =>
                                        toggleSelection(setSelectedProtsByMeal, pickedProts, meal.id, food.id)
                                      }
                                      className={`rounded-lg px-2 py-1 cursor-pointer ${
                                        active
                                          ? 'bg-[var(--macro-protein-tint)] font-semibold text-[var(--macro-protein)]'
                                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                      }`}
                                    >
                                      {food.name}
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 本餐脂肪/蔬菜/实操要点 */}
                  <div className="grid gap-3 border-t border-[var(--separator)] px-5 py-3.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:grid-cols-3">
                    <div>
                      <strong className="font-semibold text-[var(--macro-fat)]">脂肪：</strong>
                      {meal.fatGuidance}
                    </div>
                    <div>
                      <strong className="font-semibold text-[var(--accent-primary)]">蔬菜：</strong>
                      {meal.veggieGuidance}
                    </div>
                    <div>
                      <strong className="font-semibold text-[var(--macro-protein)]">执行贴士：</strong>
                      {meal.practicalNote}
                    </div>
                  </div>
                </section>
              );
            })}
          </div>

          {/* 随身实用计算器 */}
          <section className="no-print space-y-3">
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              随身热量置换工具
            </h3>
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] p-5">
                <div className="mb-1.5 flex items-center gap-2">
                  <Apple className="h-5 w-5 text-[var(--accent-primary)]" strokeWidth={1.75} aria-hidden="true" />
                  <h4 className="text-base font-semibold text-[var(--text-primary)]">水果置换主食计算器</h4>
                </div>
                <p className="mb-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                  水果可吃！按碳水量少吃对应主食，避免小体重女性不知不觉抹平热量缺口。
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`${uid}-fruit-id`}
                      className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      水果品类
                    </label>
                    <AppleSelect
                      id={`${uid}-fruit-id`}
                      value={fruitId}
                      onChange={(e) => setFruitId(e.target.value)}
                      className="min-h-[40px]"
                    >
                      {FRUIT_EXCHANGES.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}（约 {f.carbPer100g}g 碳水/100g）
                        </option>
                      ))}
                    </AppleSelect>
                  </div>
                  <div>
                    <label
                      htmlFor={`${uid}-fruit-grams`}
                      className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      可食果肉重量：
                      <strong className="ml-1 tabular-nums text-[var(--accent-primary)]">{fruitGrams} g</strong>
                    </label>
                    <div className="flex min-h-[40px] items-center rounded-xl bg-[var(--bg-elevated)] px-3">
                      <input
                        id={`${uid}-fruit-grams`}
                        type="range"
                        min={50}
                        max={600}
                        step={25}
                        value={fruitGrams}
                        onChange={(e) => setFruitGrams(Number(e.target.value))}
                        className="w-full cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-elevated)] px-4 py-3 text-sm">
                  <span className="text-[var(--text-secondary)]">
                    含糖 / 碳水约{' '}
                    <strong className="tabular-nums font-semibold text-[var(--text-primary)]">
                      {fruitInfo.fruitCarbs} g
                    </strong>
                  </span>
                  <span className="font-semibold text-[var(--accent-primary)]">
                    当天少吃熟米饭 <span className="text-lg tabular-nums">{fruitInfo.riceOffsetG} g</span>
                  </span>
                </div>
              </div>

              <div className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] p-5">
                <div className="mb-1.5 flex items-center gap-2">
                  <Wine className="h-5 w-5 text-[var(--macro-fat)]" strokeWidth={1.75} aria-hidden="true" />
                  <h4 className="text-base font-semibold text-[var(--text-primary)]">酒水/奶茶 · 真实净有氧对冲计算</h4>
                </div>
                <p className="mb-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                  按 Careau &amp; Pontzer (2021) 扣除 28% 能量代偿，展示真实需要补做的运动分钟数。
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`${uid}-alcohol-id`}
                      className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      饮品类型
                    </label>
                    <AppleSelect
                      id={`${uid}-alcohol-id`}
                      value={alcoholId}
                      onChange={(e) => setAlcoholId(e.target.value)}
                      className="min-h-[40px]"
                    >
                      {ALCOHOL_ITEMS.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}（{a.kcalPerUnit} kcal/{a.unitLabel}）
                        </option>
                      ))}
                    </AppleSelect>
                  </div>
                  <div>
                    <label
                      htmlFor={`${uid}-alcohol-qty`}
                      className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      饮用数量：
                      <strong className="ml-1 tabular-nums text-[var(--macro-fat)]">
                        {alcoholQty} {alcoholInfo.drink.unitLabel.split('（')[0].replace(/^1/, '')}
                      </strong>
                    </label>
                    <div className="flex min-h-[40px] items-center rounded-xl bg-[var(--bg-elevated)] px-3">
                      <input
                        id={`${uid}-alcohol-qty`}
                        type="range"
                        min={1}
                        max={8}
                        step={1}
                        value={alcoholQty}
                        onChange={(e) => setAlcoholQty(Number(e.target.value))}
                        style={{ accentColor: 'var(--macro-fat)' }}
                        className="w-full cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
                <div className="mt-4 rounded-xl bg-[var(--bg-elevated)] px-4 py-3 text-xs leading-relaxed">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
                    <span className="tabular-nums text-[var(--text-primary)]">
                      总计摄入热量：{alcoholInfo.totalKcal} kcal
                    </span>
                    <span className="tabular-nums text-[var(--macro-fat)]">
                      需做「{alcoholInfo.cardio.name}」约 {alcoholInfo.neededMinutes} 分钟
                    </span>
                  </div>
                  <div className="mt-1.5 text-[var(--text-secondary)]">
                    按您 {profile.weightKg}kg 体重算，旧式线性估算只需 {alcoholInfo.naiveMinutes} 分钟，扣除 28% 能量代偿后实际需{' '}
                    <strong className="font-semibold text-[var(--text-primary)]">{alcoholInfo.neededMinutes} 分钟</strong> 才能完全打平。
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 外卖避坑与红黑榜速查 */}
          <section className="no-print space-y-3">
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              外卖点单、吸油菜与零食避坑速查
            </h3>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] p-5">
                <div className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-[var(--macro-fat)]">
                  <ShieldAlert className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>高脂肉黑名单</span>
                </div>
                <ul className="divide-y divide-[var(--separator)] text-xs leading-relaxed text-[var(--text-secondary)]">
                  {HIGH_FAT_MEAT_BLACKLIST.map((x) => (
                    <li key={x} className="py-2 first:pt-0 last:pb-0">
                      {x}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] p-5">
                <div className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-[var(--status-warn)]">
                  <Info className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>糖油混合物 &amp; 吸油菜</span>
                </div>
                <ul className="divide-y divide-[var(--separator)] text-xs leading-relaxed text-[var(--text-secondary)]">
                  {SUGAR_OIL_BLACKLIST.slice(0, 3).map((x) => (
                    <li key={x} className="py-2 first:pt-0">
                      {x}
                    </li>
                  ))}
                  {ABSORB_OIL_DISH_WARNINGS.slice(0, 2).map((x) => (
                    <li key={x.name} className="py-2 last:pb-0">
                      {x.name}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] p-5">
                <div className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)]">
                  <Sparkles className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>好外卖搜索关键词</span>
                </div>
                <ul className="divide-y divide-[var(--separator)] text-xs leading-relaxed text-[var(--text-secondary)]">
                  {TAKEOUT_GUIDE.goodKeywords.map((x) => (
                    <li key={x} className="py-2 first:pt-0 last:pb-0">
                      {x}
                    </li>
                  ))}
                </ul>
                <div className="mt-3 border-t border-[var(--separator)] pt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  <strong className="font-semibold text-[var(--text-primary)]">踩雷外卖：</strong>
                  {TAKEOUT_GUIDE.badTrap[0]}
                </div>
              </div>

              <div className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] p-5">
                <div className="mb-3 text-sm font-semibold text-[var(--text-primary)]">低卡解馋抗饿零食</div>
                <ul className="divide-y divide-[var(--separator)] text-xs leading-relaxed text-[var(--text-secondary)]">
                  {LOW_CAL_SNACKS.map((x) => (
                    <li key={x} className="py-2 first:pt-0 last:pb-0">
                      {x}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
