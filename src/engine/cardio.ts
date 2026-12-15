import { CardioActivity, CardioCalculation } from './types';

/**
 * 2024 Adult Compendium of Physical Activities (Herrmann et al., JSHS 2024) 基准库
 * 注意：计算耗能时采用 Net MET = max(0.5, met2024 - 1.0)，避免与 BMR 重复计算静息能耗。
 */
export const CARDIO_ACTIVITIES: CardioActivity[] = [
  {
    id: 'walk_brisk',
    category: '步行',
    name: '平地快走',
    subLabel: '约 5.5 km/h（每小时约 7000–7500 步）',
    met2024: 4.3,
    impact: 'low',
    note: '大体重、膝踝不适及增肌期改善心肺首选，无恢复干扰。',
  },
  {
    id: 'walk_easy',
    category: '步行',
    name: '平地散步',
    subLabel: '约 4.0 km/h（轻松步行）',
    met2024: 3.3,
    impact: 'low',
  },
  {
    id: 'walk_incline_5',
    category: '爬坡走',
    name: '跑步机爬坡走（5%坡度）',
    subLabel: '约 4.8–5.2 km/h · 5% 坡度',
    met2024: 5.3,
    impact: 'low',
    note: '低冲击高燃脂，极适合大体重替代跑步。',
  },
  {
    id: 'walk_incline_10',
    category: '爬坡走',
    name: '跑步机爬坡走（10%坡度）',
    subLabel: '约 4.8 km/h · 10% 坡度',
    met2024: 7.0,
    impact: 'low',
    note: '对臀腿耐力要求较高，注意不要全程死抓扶手。',
  },
  {
    id: 'spin_light',
    category: '室内单车',
    name: '室内/动感单车（轻松）',
    subLabel: '功率 50–90W',
    met2024: 4.8,
    impact: 'low',
  },
  {
    id: 'spin_mod',
    category: '室内单车',
    name: '室内/动感单车（中等）',
    subLabel: '功率 100–160W',
    met2024: 6.8,
    impact: 'low',
    note: '大体重友好，不伤膝，可边追剧边完成 Zone 2。',
  },
  {
    id: 'spin_vig',
    category: '室内单车',
    name: '室内/动感单车（高强度）',
    subLabel: '功率 160–200W',
    met2024: 8.8,
    impact: 'low',
  },
  {
    id: 'elliptical',
    category: '室内器械',
    name: '椭圆机',
    subLabel: '中等阻力',
    met2024: 5.0,
    impact: 'low',
    note: '零腾空冲击，适合大体重与力训后恢复。',
  },
  {
    id: 'row_100w',
    category: '室内器械',
    name: '划船机（100W 适中）',
    subLabel: '全身参与 · 低冲击',
    met2024: 7.0,
    impact: 'low',
  },
  {
    id: 'row_150w',
    category: '室内器械',
    name: '划船机（150W 进阶）',
    subLabel: '全身参与 · 较高心率',
    met2024: 8.5,
    impact: 'low',
  },
  {
    id: 'swim_light',
    category: '游泳',
    name: '游泳（轻松慢游）',
    subLabel: '去休息时间 · 蛙泳/慢游',
    met2024: 5.3,
    impact: 'low',
    note: '水中浮力保护关节，记住扣除池边休息时间。',
  },
  {
    id: 'swim_mod',
    category: '游泳',
    name: '游泳（中等连续游）',
    subLabel: '去休息时间 · 中等配速',
    met2024: 7.0,
    impact: 'low',
  },
  {
    id: 'swim_fast',
    category: '游泳',
    name: '游泳（较快自由泳）',
    subLabel: '去休息时间 · 较高强度',
    met2024: 9.8,
    impact: 'low',
  },
  {
    id: 'cycle_15',
    category: '户外骑行',
    name: '户外骑行（休闲 15 km/h）',
    subLabel: '通勤/平路休闲',
    met2024: 5.8,
    impact: 'low',
  },
  {
    id: 'cycle_20',
    category: '户外骑行',
    name: '户外骑行（中速 19–22 km/h）',
    subLabel: '城市拉练',
    met2024: 7.5,
    impact: 'low',
  },
  {
    id: 'cycle_26',
    category: '户外骑行',
    name: '公路车（25–30 km/h）',
    subLabel: '高速耐力骑行',
    met2024: 10.0,
    impact: 'low',
  },
  {
    id: 'stair_up',
    category: '爬楼/楼梯机',
    name: '楼梯机 / 爬楼梯',
    subLabel: '约 80–90 步/分钟（只计上楼）',
    met2024: 8.0,
    impact: 'medium',
  },
  {
    id: 'run_6',
    category: '跑步',
    name: '慢跑（6.0 km/h · 10分配速）',
    subLabel: '跑走结合 / 极慢跑',
    met2024: 6.0,
    impact: 'medium',
  },
  {
    id: 'run_7',
    category: '跑步',
    name: '慢跑（7.0 km/h · 8分34配速）',
    subLabel: '有氧慢跑',
    met2024: 7.0,
    impact: 'medium',
  },
  {
    id: 'run_8',
    category: '跑步',
    name: '跑步（8.0 km/h · 7分30配速）',
    subLabel: '常规慢跑（已修正2024实测MET）',
    met2024: 8.5,
    impact: 'high',
  },
  {
    id: 'run_9_7',
    category: '跑步',
    name: '跑步（9.7 km/h · 6分11配速）',
    subLabel: '中等配速跑',
    met2024: 9.8,
    impact: 'high',
  },
  {
    id: 'run_12',
    category: '跑步',
    name: '跑步（12.0 km/h · 5分配速）',
    subLabel: '进阶配速跑',
    met2024: 11.5,
    impact: 'high',
  },
  {
    id: 'run_14_5',
    category: '跑步',
    name: '快跑（14.5 km/h · 4分08配速）',
    subLabel: '高强度耐力跑',
    met2024: 12.8,
    impact: 'high',
  },
  {
    id: 'rope_slow',
    category: '跳绳',
    name: '跳绳（<100 次/分钟）',
    subLabel: '去休息时间 · 慢跳',
    met2024: 8.8,
    impact: 'high',
  },
  {
    id: 'rope_mod',
    category: '跳绳',
    name: '跳绳（100–120 次/分钟）',
    subLabel: '去休息时间 · 中速',
    met2024: 11.8,
    impact: 'high',
  },
  {
    id: 'aerobics_light',
    category: '跳操/室内',
    name: '有氧操 / 尊巴（轻松）',
    subLabel: '去休息时间',
    met2024: 4.5,
    impact: 'low',
  },
  {
    id: 'aerobics_mod',
    category: '跳操/室内',
    name: '燃脂跳操 / 健身环（中等）',
    subLabel: '去休息时间',
    met2024: 6.0,
    impact: 'medium',
  },
  {
    id: 'aerobics_hi',
    category: '跳操/室内',
    name: '高强度燃脂操 / HIIT',
    subLabel: '去休息时间',
    met2024: 8.0,
    impact: 'high',
  },
  {
    id: 'badminton',
    category: '球类运动',
    name: '羽毛球 / 乒乓球（常规对抗）',
    subLabel: '去捡球休息时间',
    met2024: 5.5,
    impact: 'medium',
  },
  {
    id: 'basketball',
    category: '球类运动',
    name: '篮球 / 足球（全场对抗）',
    subLabel: '去停表休息时间',
    met2024: 7.5,
    impact: 'high',
  },
  {
    id: 'boxing',
    category: '格斗/其他',
    name: '拳击打沙袋 / 击靶',
    subLabel: '去组间休息时间',
    met2024: 5.5,
    impact: 'medium',
  },
  {
    id: 'yoga',
    category: '身心练习',
    name: '流瑜伽 / 普拉提',
    subLabel: '中等连续练习',
    met2024: 3.3,
    impact: 'low',
  },
];

export const ENERGY_COMPENSATION_FACTOR = 0.72; // Careau & Pontzer 2021: ~28% energy compensation

export function getCardioById(id: string): CardioActivity {
  return CARDIO_ACTIVITIES.find((a) => a.id === id) ?? CARDIO_ACTIVITIES[0];
}

/**
 * 计算单小时有氧净耗能与代偿后真实净增消耗：
 * 1. Net MET = max(0.5, met2024 - 1.0)，消除与 BMR 重复计算静息能耗。
 * 2. 大体重亚线性幂律修正：75kg 以下线性；75kg 以上采用 75 * (W/75)^0.75，避免线性递减公式在 115-120kg 出现平顶/倒降缺陷。
 * 3. 年龄 60+ 采用 0.92 修正系数（2024 Older Adult Compendium 对齐）。
 * 4. 扣除平均 28% 能量代偿（Careau & Pontzer 2021），得到真实可用于减脂或食物置换的有效净增量。
 */
export function calcCardioKcal(
  met2024: number,
  weightKg: number,
  age: number,
  minutesPerWeek: number
): CardioCalculation {
  const safeWeight = Math.max(35, weightKg);
  const netMet = Math.max(0.5, met2024 - 1.0);
  const effectiveWeight =
    safeWeight <= 75 ? safeWeight : 75 * Math.pow(safeWeight / 75, 0.75);
  const ageFactor = age >= 60 ? 0.92 : 1.0;

  const grossNetPerHour = Math.round(netMet * effectiveWeight * ageFactor);
  const effectiveNetPerHour = Math.round(grossNetPerHour * ENERGY_COMPENSATION_FACTOR);

  const weeklyHours = Math.max(0, minutesPerWeek) / 60;
  const grossNetDaily = Math.round((grossNetPerHour * weeklyHours) / 7);
  const effectiveNetDaily = Math.round((effectiveNetPerHour * weeklyHours) / 7);

  return {
    grossNetPerHour,
    effectiveNetPerHour,
    grossNetDaily,
    effectiveNetDaily,
    compensationRate: 0.28,
  };
}

/**
 * 基于「真实净增消耗」置换日常食物（避免机械 1:1 热量置换引发的平台期）
 */
export function calcFoodExchangeFromEffectiveKcal(effectiveKcal: number) {
  const riceGrams = Math.round((effectiveKcal / 116) * 100); // 熟米饭约 116 kcal/100g
  const leanMeatGrams = Math.round((effectiveKcal / 140) * 100); // 熟瘦肉约 140 kcal/100g
  const eggsCount = Number((effectiveKcal / 75).toFixed(1)); // 鸡蛋约 75 kcal/个
  const milkBoxes = Number((effectiveKcal / 160).toFixed(1)); // 250ml 全脂奶约 160 kcal
  const nutsGrams = Math.round((effectiveKcal / 600) * 100); // 混合坚果约 600 kcal/100g
  return {
    riceGrams,
    leanMeatGrams,
    eggsCount,
    milkBoxes,
    nutsGrams,
  };
}

export interface AlcoholDrinkItem {
  id: string;
  name: string;
  unitLabel: string;
  kcalPerUnit: number;
}

export const ALCOHOL_ITEMS: AlcoholDrinkItem[] = [
  { id: 'baijiu', name: '高度白酒（50度）', unitLabel: '1两（50g）', kcalPerUnit: 175 },
  { id: 'beer', name: '普通啤酒（500–600ml）', unitLabel: '1瓶/罐', kcalPerUnit: 200 },
  { id: 'wine', name: '干红/干白葡萄酒', unitLabel: '1标准杯（150ml）', kcalPerUnit: 125 },
  { id: 'milktea', name: '常规全糖奶茶（参考）', unitLabel: '1中杯（500ml）', kcalPerUnit: 380 },
];

export function calcMinutesNeededToOffsetKcal(
  targetEffectiveKcal: number,
  effectiveNetPerHour: number
): number {
  if (effectiveNetPerHour <= 0 || targetEffectiveKcal <= 0) return 0;
  return Math.round((targetEffectiveKcal / effectiveNetPerHour) * 60);
}
