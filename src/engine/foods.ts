export interface CarbFoodItem {
  id: string;
  name: string;
  carbRate: number; // 0-1 之间，例如 0.26 表示每100g含26g碳水
  unitDesc: string;
  satiety: '高' | '中' | '低';
  gi: '低' | '中' | '高';
  rawCookNote: string;
  insulinFriendly: boolean;
  fixedPieceGrams?: number;
  fixedPieceLabel?: string;
}

export interface ProteinFoodItem {
  id: string;
  name: string;
  proteinRate?: number; // 每克食物蛋白率
  proteinPerUnit?: number; // 按个/盒计算
  unitLabel: string;
  purineLevel: 'low' | 'moderate' | 'high';
  fatNote: string;
  practicalNote: string;
}

export interface FruitExchangeItem {
  id: string;
  name: string;
  carbPer100g: number;
  typicalPieceLabel: string;
  typicalPieceCarbG: number;
}

export const CARB_FOODS: CarbFoodItem[] = [
  {
    id: 'cooked_rice',
    name: '熟米饭',
    carbRate: 0.26,
    unitDesc: '熟重（生米按 ÷2.5 称重）',
    satiety: '高',
    gi: '高',
    rawCookNote: '生大米碳水率约 77%，100g 生米煮出约 250–260g 熟饭',
    insulinFriendly: false,
  },
  {
    id: 'oat_bran',
    name: '燕麦麸皮（干重）',
    carbRate: 0.48,
    unitDesc: '干重（水煮/微波炉冲泡）',
    satiety: '高',
    gi: '低',
    rawCookNote: '极高 β-葡聚糖膳食纤维，控糖/胰岛素抵抗早餐首选',
    insulinFriendly: true,
  },
  {
    id: 'instant_oats',
    name: '速食纯燕麦片（干重）',
    carbRate: 0.60,
    unitDesc: '干重（切勿选水果烘烤麦片）',
    satiety: '高',
    gi: '中',
    rawCookNote: '按干重称量，加牛奶或无糖豆浆冲煮',
    insulinFriendly: true,
  },
  {
    id: 'sweet_potato',
    name: '蒸红薯 / 紫薯',
    carbRate: 0.20,
    unitDesc: '去皮熟重（生熟接近）',
    satiety: '高',
    gi: '中',
    rawCookNote: '极高饱腹感，减脂抗饿利器（烤红薯水分少碳水率升至 ~26%）',
    insulinFriendly: true,
  },
  {
    id: 'potato',
    name: '蒸土豆',
    carbRate: 0.18,
    unitDesc: '熟重（生熟接近）',
    satiety: '高',
    gi: '中',
    rawCookNote: '同等碳水体积最大、钾含量高（避开油炸薯条/宽油土豆丝）',
    insulinFriendly: true,
  },
  {
    id: 'sweet_corn',
    name: '甜玉米（可食粒）',
    carbRate: 0.18,
    unitDesc: '玉米粒净重（整棒啃连芯约 0.11）',
    satiety: '高',
    gi: '低',
    rawCookNote: '选水果甜玉米，糯玉米碳水率高达 28–32% 且升糖快',
    insulinFriendly: true,
  },
  {
    id: 'whole_wheat_pasta_cooked',
    name: '熟全麦意面 / 干意面',
    carbRate: 0.28,
    unitDesc: '熟重（干重碳水率约 70%）',
    satiety: '中',
    gi: '低',
    rawCookNote: '硬质杜兰小麦结构致密，GI 比中式挂面低得多',
    insulinFriendly: true,
  },
  {
    id: 'toast_bread',
    name: '纯吐司 / 切片面包',
    carbRate: 0.48,
    unitDesc: '约 25g 碳水/厚片（选无夹心）',
    satiety: '中',
    gi: '高',
    rawCookNote: '看配料表排除起酥油/黄油高的“手撕吐司”',
    insulinFriendly: false,
    fixedPieceGrams: 52,
    fixedPieceLabel: '片',
  },
  {
    id: 'steamed_bun',
    name: '白馒头 / 花卷（无馅）',
    carbRate: 0.48,
    unitDesc: '熟重（勿选肉包/油酥饼）',
    satiety: '中',
    gi: '高',
    rawCookNote: '练前垫肚子极佳，方便携带',
    insulinFriendly: false,
  },
  {
    id: 'cooked_noodles',
    name: '熟挂面 / 汤面',
    carbRate: 0.23,
    unitDesc: '熟重（干挂面按 ÷3 称重，米线约 33%）',
    satiety: '低',
    gi: '高',
    rawCookNote: '⚠️ 饱腹感极低，食堂一碗面常有 80–130g 碳水，减脂期易吃超且易饿',
    insulinFriendly: false,
  },
  {
    id: 'rice_flour',
    name: '纯营养米粉（冲泡）',
    carbRate: 0.75,
    unitDesc: '干粉重（练后便携）',
    satiety: '低',
    gi: '高',
    rawCookNote: '消化极快，仅推荐练前/练后没空吃饭时搭配蛋白粉',
    insulinFriendly: false,
  },
];

export const PROTEIN_FOODS: ProteinFoodItem[] = [
  {
    id: 'cooked_lean_meat',
    name: '熟纯瘦肉（猪牛羊/去皮禽/鱼虾）',
    proteinRate: 0.25,
    unitLabel: 'g 熟重（生肉约 ÷0.8）',
    purineLevel: 'moderate',
    fatNote: '脂肪率 <5%，可正常随家常菜炒制',
    practicalNote: '⚠️ 去皮鸡胸、去脂肪牛瘦肉、猪里脊嘌呤相近（约100–185mg/100g），痛风人群应控量并焯水弃汤',
  },
  {
    id: 'raw_lean_meat',
    name: '生纯瘦肉（自己做饭称生重）',
    proteinRate: 0.20,
    unitLabel: 'g 生重',
    purineLevel: 'moderate',
    fatNote: '剔除白色/黄色肥肉与禽皮',
    practicalNote: '100g 生瘦肉煮熟后约缩水至 75–80g',
  },
  {
    id: 'whole_egg',
    name: '水煮蛋 / 蒸蛋羹',
    proteinPerUnit: 6.5,
    unitLabel: '个（约 50g 带壳）',
    purineLevel: 'low',
    fatNote: '每颗约含 5g 脂肪（主要在蛋黄）',
    practicalNote: '零嘌呤优质蛋白！⚠️ 避开餐馆宽油炒鸡蛋（吸油可达 20–30g）',
  },
  {
    id: 'milk_250',
    name: '纯牛奶（250ml 盒装）',
    proteinPerUnit: 8.0,
    unitLabel: '盒（250ml）',
    purineLevel: 'low',
    fatNote: '全脂约含 8–9g 脂肪；低脂/脱脂更省脂肪配额',
    practicalNote: '零嘌呤且富含钙质与乳清/酪蛋白；乳糖不耐选舒化奶/无糖酸奶',
  },
  {
    id: 'whey_powder',
    name: '乳清蛋白粉',
    proteinRate: 0.78,
    unitLabel: 'g 干粉（约 24g 蛋白/30g勺）',
    purineLevel: 'low',
    fatNote: '脂肪几乎可忽略',
    practicalNote: '零嘌呤！外卖/食堂瘦肉不够或痛风减半肉量时的最佳补足方案',
  },
  {
    id: 'skinless_drumstick',
    name: '去皮琵琶腿（小鸡腿）',
    proteinPerUnit: 15,
    unitLabel: '个（去皮可食部）',
    purineLevel: 'moderate',
    fatNote: '去皮后脂肪极低，自卤/无油烤便捷定量',
    practicalNote: '注意区分更小的鸡翅根（仅约 8g 蛋白/个）',
  },
  {
    id: 'skinless_whole_leg',
    name: '去皮全鸡腿（手枪腿）',
    proteinPerUnit: 40,
    unitLabel: '个（去皮整只）',
    purineLevel: 'moderate',
    fatNote: '务必剥除鸡皮',
    practicalNote: '一份约顶两份外卖肉菜，适合大体重或增肌补蛋白',
  },
  {
    id: 'firm_tofu',
    name: '北豆腐 / 豆干（低脂植物蛋白）',
    proteinRate: 0.12,
    unitLabel: 'g（老豆腐约 12%，豆干约 18%）',
    purineLevel: 'low',
    fatNote: '脂肪约 4–5%，饱腹感强',
    practicalNote: '现代临床风湿病学指南已明确：大豆制品（豆腐/豆浆）不增加痛风发作风险，可安全食用',
  },
  {
    id: 'beef_jerky',
    name: '原味内蒙牛肉干 / 低糖鸡肉干',
    proteinRate: 0.45,
    unitLabel: 'g（选碳水率 <10% 配料干净款）',
    purineLevel: 'moderate',
    fatNote: '脂肪低，抗饿耐嚼',
    practicalNote: '出差便携神器，10g 牛肉干 ≈ 18–20g 熟瘦肉',
  },
];

export const FRUIT_EXCHANGES: FruitExchangeItem[] = [
  { id: 'apple_orange_banana', name: '苹果 / 橙子 / 香蕉', carbPer100g: 14, typicalPieceLabel: '1个中等/1根', typicalPieceCarbG: 25 },
  { id: 'pear_kiwi_blueberry', name: '梨 / 猕猴桃 / 蓝莓', carbPer100g: 14, typicalPieceLabel: '1个或1小盒(125g)', typicalPieceCarbG: 18 },
  { id: 'grape_peach_pomelo', name: '葡萄 / 桃子 / 柚子 / 菠萝', carbPer100g: 10, typicalPieceLabel: '100g果肉', typicalPieceCarbG: 10 },
  { id: 'watermelon_strawberry', name: '西瓜 / 草莓 / 哈密瓜', carbPer100g: 7, typicalPieceLabel: '200g果肉', typicalPieceCarbG: 14 },
];

export const HIGH_FAT_MEAT_BLACKLIST = [
  '猪五花 / 梅花肉 / 猪蹄 / 排骨',
  '肥牛卷 / 肥羊卷 / 雪花牛排 / 牛腩',
  '鸡皮 / 鸭皮 / 鸡翅 / 烤鸭',
  '炸鸡 / 猪大排 / 糖醋里脊 / 锅包肉',
  '午餐肉 / 火腿肠 / 肉丸 / 肉馅饺子包子',
];

export const SUGAR_OIL_BLACKLIST = [
  '饼干 / 曲奇 / 威化 / 蛋卷',
  '蛋糕 / 甜品 / 起酥面包 / 蛋挞',
  '油条 / 麻花 / 手抓饼 / 葱油饼 / 煎饼',
  '薯片 / 膨化食品 / 辣条',
  '奶油 / 芝士奶盖奶茶 / 芝士焗饭',
];

export const ABSORB_OIL_DISH_WARNINGS = [
  { name: '宽油炒鸡蛋（西红柿炒蛋等）', reason: '鸡蛋液极度吸油，外卖一份脂肪常达 25–35g，自制建议不粘锅控油 3–5g' },
  { name: '红烧茄子 / 鱼香茄子', reason: '茄子海绵结构吸油率极高，基本等于直接喝炒菜油' },
  { name: '干煸豆角 / 干锅菜 / 水煮鱼肉片', reason: '先过油炸或厚重红油浸泡，热量远超视觉估算' },
  { name: '肉馅水饺 / 肉包子', reason: '馅料肥瘦相间，1 个速冻肉饺约含 4g 碳水 + 1.5g 脂肪，一顿额外附赠 25g 脂肪' },
];

export const LOW_CAL_SNACKS = [
  '圣女果 / 黄瓜 / 小萝卜（几乎零负担，抗饿神器）',
  '魔芋爽 / 魔芋结 / 海带丝（挤掉多余红油，独立小包控量）',
  '无糖苏打水 / 无糖气泡饮（短时撑饱肚子，替代含糖饮料）',
  '水煮蛋 / 冰镇即食鸡胸条 / 低糖鸡肉干（高蛋白抗饿）',
  '85% 以上纯黑巧（1–2小块解馋，苦度高不易吃多）',
];

export const TAKEOUT_GUIDE = {
  goodKeywords: ['跷脚牛肉（去肥肉）', '白切鸡/窑鸡/黄焖鸡（剥皮）', '清炖牛腩（撇油选瘦块）', '麻辣烫/冒菜（清汤+瘦肉片+豆制品+蔬菜）', '单点米饭+蒸鱼/白灼虾'],
  badTrap: ['一切盖浇饭/拌面/炒饭（油盐主食混一起无法控量）', '某些高酱料轻食沙拉（千岛酱/沙拉酱脂肪率 50%+）', '汉堡套餐（如必吃仅选去皮板烧鸡腿堡/去芝士双吉并剔除薯条可乐）'],
};
