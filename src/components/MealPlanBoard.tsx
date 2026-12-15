import React, { useMemo, useState } from 'react';
import {
  Apple,
  Check,
  ChefHat,
  Info,
  ShieldAlert,
  Sparkles,
  UtensilsCrossed,
  Wine,
} from 'lucide-react';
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
import { MealSlot, NutritionPlan, UserProfile } from '../engine/types';

interface MealPlanBoardProps {
  profile: UserProfile;
  plan: NutritionPlan;
}

export const MealPlanBoard: React.FC<MealPlanBoardProps> = ({ profile, plan }) => {
  const hasStrength = profile.trainingPlace !== 'none' && profile.daysPerWeek > 0;
  const [dayMode, setDayMode] = useState<'training' | 'rest'>(hasStrength ? 'training' : 'rest');

  // 支持按每餐勾选想吃的主食和蛋白质食物（默认选中熟米饭、熟瘦肉等）
  const [selectedCarbsByMeal, setSelectedCarbsByMeal] = useState<Record<string, string[]>>({});
  const [selectedProtsByMeal, setSelectedProtsByMeal] = useState<Record<string, string[]>>({});

  // 水果置换器状态
  const [fruitId, setFruitId] = useState(FRUIT_EXCHANGES[0].id);
  const [fruitGrams, setFruitGrams] = useState(180);

  // 酒水/奶茶对冲器状态
  const [alcoholId, setAlcoholId] = useState(ALCOHOL_ITEMS[1].id);
  const [alcoholQty, setAlcoholQty] = useState(2);

  const activeMode = hasStrength ? dayMode : 'rest';
  const meals: MealSlot[] = activeMode === 'training' ? plan.trainingMeals : plan.restMeals;

  const getMealCarbs = (mealId: string): string[] => {
    if (selectedCarbsByMeal[mealId]) return selectedCarbsByMeal[mealId];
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
    if (selectedProtsByMeal[mealId]) return selectedProtsByMeal[mealId];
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
    if (next.length === 0) next = [foodId]; // 至少保留 1 项
    setter((prev) => ({ ...prev, [mealId]: next }));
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

  return (
    <div className="space-y-6">
      {/* 顶部切换条 + 脂肪实操总控 */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">每日可执行食谱与克重换算</h2>
              <p className="text-xs text-slate-500">
                点击各餐食物标签自由组合，实时换算成精确生/熟重量
              </p>
            </div>
            {hasStrength && (
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setDayMode('training')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    activeMode === 'training'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  力训日（{plan.trainingDay.kcal} kcal）
                </button>
                <button
                  type="button"
                  onClick={() => setDayMode('rest')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    activeMode === 'rest'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  休息日（{plan.restDay.kcal} kcal）
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
            <div>
              <div className="text-[11px] text-slate-500">全天碳水</div>
              <div className="text-base font-extrabold tabular-nums text-amber-600">
                {activeMode === 'training' ? plan.trainingDay.carbsG : plan.restDay.carbsG} g
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">全天蛋白</div>
              <div className="text-base font-extrabold tabular-nums text-indigo-700">
                {activeMode === 'training' ? plan.trainingDay.proteinG : plan.restDay.proteinG} g
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">全天脂肪</div>
              <div className="text-base font-extrabold tabular-nums text-rose-600">
                {activeMode === 'training' ? plan.trainingDay.fatG : plan.restDay.fatG} g
              </div>
            </div>
          </div>
        </div>

        {/* 免称油脂肪指导卡片 */}
        <div className="rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50/60 to-white p-5 shadow-sm lg:col-span-7">
          <div className="flex items-center gap-2 text-sm font-bold text-rose-900">
            <ChefHat className="h-4 w-4 text-rose-600" />
            脂肪免称油实操方案（目标：{activeMode === 'training' ? plan.trainingDay.fatG : plan.restDay.fatG} g/天）
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-700">{plan.fatGuidanceSummary}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
            <span className="rounded-full bg-white px-2.5 py-1 font-medium text-rose-800 border border-rose-200">
              ✅ 瘦肉定义：无白色脂肪层猪牛羊 / 去皮鸡鸭 / 鱼虾 / 肝肾肚血心
            </span>
            <span className="rounded-full bg-white px-2.5 py-1 font-medium text-rose-800 border border-rose-200">
              🚫 严控：高脂肉（肥牛排骨鸡皮）& 糖油混合物（蛋糕油条膨化）
            </span>
          </div>
        </div>
      </div>

      {/* 各餐卡片列表 */}
      <div className="space-y-4">
        {meals.map((meal) => {
          const pickedCarbs = getMealCarbs(meal.id);
          const pickedProts = getMealProts(meal.id);
          const carbShare = meal.carbG / Math.max(1, pickedCarbs.length);
          const protShare = meal.proteinG / Math.max(1, pickedProts.length);

          return (
            <div
              key={meal.id}
              className="print-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold text-slate-900">{meal.label}</h3>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                    {meal.roleLabel}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
                  <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-amber-800">
                    碳水 {meal.carbG}g ({meal.carbPct}%)
                  </span>
                  <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-indigo-800">
                    蛋白 {meal.proteinG}g ({meal.proteinPct}%)
                  </span>
                </div>
              </div>

              <div className="mt-4 grid gap-5 lg:grid-cols-2">
                {/* 主食碳水选择与克重计算 */}
                <div className="rounded-xl border border-amber-100 bg-amber-50/30 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      主食碳水任选组合（已按所选 {pickedCarbs.length} 项均分各 {Math.round(carbShare)}g 碳水）
                    </span>
                  </div>
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {CARB_FOODS.map((food) => {
                      const active = pickedCarbs.includes(food.id);
                      return (
                        <button
                          key={food.id}
                          type="button"
                          onClick={() =>
                            toggleSelection(setSelectedCarbsByMeal, pickedCarbs, meal.id, food.id)
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs transition cursor-pointer ${
                            active
                              ? 'border-amber-600 bg-amber-600 text-white font-semibold'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-amber-400'
                          }`}
                        >
                          {active && <Check className="h-3 w-3" />}
                          {food.name}
                          {profile.healthTag === 'insulin_resistance' && food.insulinFriendly && (
                            <span className="ml-0.5 text-[10px] opacity-90">★控糖</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-2">
                    {pickedCarbs.map((fid) => {
                      const food = CARB_FOODS.find((f) => f.id === fid)!;
                      const foodGrams = Math.round(carbShare / food.carbRate);
                      const pieceCount = food.fixedPieceGrams
                        ? (foodGrams / food.fixedPieceGrams).toFixed(1)
                        : null;
                      return (
                        <div
                          key={fid}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 border border-amber-200/70"
                        >
                          <div>
                            <div className="text-sm font-bold text-slate-900">
                              {food.name}{' '}
                              <span className="text-base font-black tabular-nums text-amber-700">
                                {foodGrams} g
                              </span>
                              {pieceCount && (
                                <span className="ml-1.5 text-xs font-medium text-slate-500">
                                  （约 {pieceCount} {food.fixedPieceLabel}）
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {food.unitDesc} · {food.rawCookNote}
                            </div>
                          </div>
                          <div className="flex gap-1 text-[10px] font-bold">
                            <span
                              className={`rounded px-1.5 py-0.5 ${
                                food.satiety === '高'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : food.satiety === '中'
                                  ? 'bg-slate-100 text-slate-700'
                                  : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              饱腹:{food.satiety}
                            </span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                              GI:{food.gi}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 蛋白质选择与克重计算 */}
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/30 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      优质蛋白任选组合（已按所选 {pickedProts.length} 项均分各 {Math.round(protShare)}g 蛋白）
                    </span>
                  </div>
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {PROTEIN_FOODS.map((food) => {
                      const active = pickedProts.includes(food.id);
                      return (
                        <button
                          key={food.id}
                          type="button"
                          onClick={() =>
                            toggleSelection(setSelectedProtsByMeal, pickedProts, meal.id, food.id)
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs transition cursor-pointer ${
                            active
                              ? 'border-indigo-600 bg-indigo-600 text-white font-semibold'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-400'
                          }`}
                        >
                          {active && <Check className="h-3 w-3" />}
                          {food.name.split('（')[0]}
                          {profile.healthTag === 'hyperuricemia' && food.purineLevel === 'low' && (
                            <span className="ml-0.5 text-[10px]">★低嘌呤</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-2">
                    {pickedProts.map((pid) => {
                      const food = PROTEIN_FOODS.find((f) => f.id === pid)!;
                      const qtyText = food.proteinPerUnit
                        ? `${(protShare / food.proteinPerUnit).toFixed(1)} ${food.unitLabel.split('（')[0]}`
                        : `${Math.round(protShare / (food.proteinRate ?? 0.25))} g`;
                      return (
                        <div
                          key={pid}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 border border-indigo-200/70"
                        >
                          <div>
                            <div className="text-sm font-bold text-slate-900">
                              {food.name}{' '}
                              <span className="text-base font-black tabular-nums text-indigo-700">
                                {qtyText}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {food.fatNote} · {food.practicalNote}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              food.purineLevel === 'low'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {food.purineLevel === 'low' ? '低嘌呤' : '中高嘌呤'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 本餐脂肪/蔬菜/实操要点 */}
              <div className="mt-3 grid gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700 sm:grid-cols-3">
                <div>
                  <strong className="text-rose-700">脂肪：</strong>
                  {meal.fatGuidance}
                </div>
                <div>
                  <strong className="text-emerald-700">蔬菜：</strong>
                  {meal.veggieGuidance}
                </div>
                <div>
                  <strong className="text-indigo-700">执行贴士：</strong>
                  {meal.practicalNote}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 随身实用计算器：水果置换 + 酒水真实净有氧对冲 */}
      <div className="no-print grid gap-6 lg:grid-cols-2">
        {/* 水果置换主食计算器 */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Apple className="h-5 w-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">水果置换主食计算器</h3>
          </div>
          <p className="mb-3 text-xs text-slate-600">
            水果可吃！只需按碳水量少吃对应主食，避免小体重女性不知不觉抹平热量缺口。
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">水果品类</label>
              <select
                value={fruitId}
                onChange={(e) => setFruitId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {FRUIT_EXCHANGES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}（约 {f.carbPer100g}g 碳水/100g）
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                可食果肉重量（g）：<strong className="text-emerald-700">{fruitGrams} g</strong>
              </label>
              <input
                type="range"
                min={50}
                max={600}
                step={25}
                value={fruitGrams}
                onChange={(e) => setFruitGrams(Number(e.target.value))}
                className="mt-2 w-full accent-emerald-600"
              />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl bg-emerald-50 p-3.5 text-sm">
            <span className="text-emerald-900">
              含糖/碳水约 <strong className="tabular-nums">{fruitInfo.fruitCarbs} g</strong>
            </span>
            <span className="font-bold text-emerald-700">
              → 当天少吃熟米饭 <span className="text-lg tabular-nums">{fruitInfo.riceOffsetG} g</span>
            </span>
          </div>
        </div>

        {/* 酒水/奶茶真实净有氧对冲器 */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Wine className="h-5 w-5 text-rose-600" />
            <h3 className="text-base font-bold text-slate-900">酒水/奶茶 · 真实净有氧对冲计算</h3>
          </div>
          <p className="mb-3 text-xs text-slate-600">
            按 Careau &amp; Pontzer (2021) 扣除 28% 能量代偿，展示真实需要补做的运动分钟数（拒绝自欺欺人）。
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">饮品类型</label>
              <select
                value={alcoholId}
                onChange={(e) => setAlcoholId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {ALCOHOL_ITEMS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}（{a.kcalPerUnit} kcal/{a.unitLabel}）
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                饮用数量：{alcoholQty} {alcoholInfo.drink.unitLabel.split('（')[0].replace(/^1/, '')}
              </label>
              <input
                type="range"
                min={1}
                max={8}
                step={1}
                value={alcoholQty}
                onChange={(e) => setAlcoholQty(Number(e.target.value))}
                className="mt-2 w-full accent-rose-600"
              />
            </div>
          </div>
          <div className="mt-4 rounded-xl bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-950">
            <div className="flex items-center justify-between text-sm font-bold">
              <span>总计摄入热量：{alcoholInfo.totalKcal} kcal</span>
              <span className="text-rose-700">
                需做「{alcoholInfo.cardio.name}」约 {alcoholInfo.neededMinutes} 分钟
              </span>
            </div>
            <div className="mt-1 text-rose-800/80">
              按您 {profile.weightKg}kg 体重算，旧式线性估算只需 {alcoholInfo.naiveMinutes} 分钟，扣除 28% 能量代偿后实际需 {alcoholInfo.neededMinutes} 分钟才能完全打平！
            </div>
          </div>
        </div>
      </div>

      {/* 外卖避坑与红黑榜速查 */}
      <div className="no-print rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <UtensilsCrossed className="h-5 w-5 text-slate-700" />
          <h3 className="text-base font-bold text-slate-900">外卖点单、吸油菜与零食避坑速查</h3>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-rose-50/70 p-3.5">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-rose-800">
              <ShieldAlert className="h-4 w-4" /> 高脂肉黑名单（避开）
            </div>
            <ul className="space-y-1 text-xs text-rose-950">
              {HIGH_FAT_MEAT_BLACKLIST.map((x) => (
                <li key={x}>• {x}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-amber-50/70 p-3.5">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-800">
              <Info className="h-4 w-4" /> 糖油混合物 & 吸油菜陷阱
            </div>
            <ul className="space-y-1 text-xs text-amber-950">
              {SUGAR_OIL_BLACKLIST.slice(0, 3).map((x) => (
                <li key={x}>• {x}</li>
              ))}
              {ABSORB_OIL_DISH_WARNINGS.slice(0, 2).map((x) => (
                <li key={x.name}>• {x.name}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-emerald-50/70 p-3.5">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <Sparkles className="h-4 w-4" /> 好外卖搜索关键词
            </div>
            <ul className="space-y-1 text-xs text-emerald-950">
              {TAKEOUT_GUIDE.goodKeywords.map((x) => (
                <li key={x}>• {x}</li>
              ))}
            </ul>
            <div className="mt-2 border-t border-emerald-200 pt-1.5 text-[11px] text-emerald-900">
              <strong>踩雷外卖：</strong>
              {TAKEOUT_GUIDE.badTrap[0]}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 p-3.5">
            <div className="mb-1.5 text-xs font-bold text-slate-800">低卡解馋抗饿零食</div>
            <ul className="space-y-1 text-xs text-slate-700">
              {LOW_CAL_SNACKS.map((x) => (
                <li key={x}>• {x}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
