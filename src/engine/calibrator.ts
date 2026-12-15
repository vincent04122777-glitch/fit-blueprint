import { CalibrationResult, NutritionPlan, RollingPoint, UserProfile, WeightLog } from './types';

export interface ExecutionBlindSpot {
  id: string;
  title: string;
  desc: string;
}

export const EXECUTION_BLIND_SPOTS: ExecutionBlindSpot[] = [
  {
    id: 'no_scale',
    title: '初期没用食物称定量，纯靠眼估“八分饱”',
    desc: '普通人对米饭、瘦肉体积的想象偏差可达 30%–50%，前 5 天至少称一次常吃食物。',
  },
  {
    id: 'hidden_fat_meat',
    title: '把高脂肉当成瘦肉吃（排骨/牛腩/肥牛/鸡翅/肉肠/鸡皮）',
    desc: '高脂肉脂肪率常达 15%–35%，轻松吃爆全天脂肪配额。',
  },
  {
    id: 'oil_trap',
    title: '经常吃宽油炒蛋、炒茄子、油炸菜或厚沙拉酱轻食',
    desc: '食堂/外卖宽油炒蛋一份脂肪常超 25g，轻食沙拉酱脂肪可达 50%+。',
  },
  {
    id: 'sugar_oil',
    title: '隔三差五吃了饼干、蛋糕、花式面包、奶茶或膨化零食',
    desc: '糖油混合物脂肪率 20%–40%，吃几口就容易抹平两天缺口。',
  },
  {
    id: 'fruit_not_swapped',
    title: '每天吃 1–2 个水果或喝含糖饮品，但没有置换主食',
    desc: '一根大香蕉或大苹果 ≈ 25–30g 碳水（约 100g 熟米饭），小体重群体极易抹平缺口。',
  },
  {
    id: 'cardio_skipped',
    title: '方案里预设了有氧或步数，实际偷懒少做了',
    desc: '有氧消耗已被算入每日进食预算，少动没少吃等于没有缺口。',
  },
  {
    id: 'alcohol_uncompensated',
    title: '喝了啤酒/白酒或聚餐大吃，但没用有氧或前后几日减量对冲',
    desc: '1 瓶啤酒/1 两白酒 ≈ 175–200 kcal，5 瓶啤酒就抵掉常规全天碳水。',
  },
  {
    id: 'creatine_water',
    title: '最近 2–3 周刚开始吃肌酸，或刚从极低热量节食恢复碳水',
    desc: '肌酸和肌糖原储备上升会导致肌肉正常吸水增重 0.5–2.0 kg，这是假性滞涨，并非长脂肪。',
  },
  {
    id: 'sodium_sleep',
    title: '近几日高盐重口饮食、生理期前或严重熬夜缺觉',
    desc: '高钠、激素波动与缺觉皮质醇会暂时滞留 0.5–1.5 kg 水分，请等待 1 周观察趋势。',
  },
  {
    id: 'short_term_compare',
    title: '只对比了最近 2–4 天的体重变化而非 7 日移动均线',
    desc: '每天脂肪变化仅 30–50g，完全被肠道食糜和水分波动掩盖。',
  },
];

function parseDateMs(dateStr: string): number {
  return new Date(`${dateStr}T00:00:00`).getTime();
}

export function computeRollingAverage(logs: WeightLog[]): RollingPoint[] {
  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  return sorted.map((item, idx) => {
    const itemMs = parseDateMs(item.date);
    const windowLogs = sorted.slice(0, idx + 1).filter((prev) => {
      const diffDays = (itemMs - parseDateMs(prev.date)) / (1000 * 60 * 60 * 24);
      return diffDays >= 0 && diffDays <= 6.5;
    });
    const avg =
      windowLogs.reduce((sum, x) => sum + x.weightKg, 0) / Math.max(1, windowLogs.length);
    return {
      date: item.date,
      weightKg: item.weightKg,
      rolling7Avg: Number(avg.toFixed(2)),
      waistCm: item.waistCm,
    };
  });
}

export function diagnoseAndCalibrate(
  logs: WeightLog[],
  profile: UserProfile,
  plan: NutritionPlan,
  checkedBlindSpotIds: string[]
): CalibrationResult {
  const points = computeRollingAverage(logs);
  if (points.length < 4) {
    return {
      status: 'insufficient_data',
      headline: '至少记录 4 条体重（跨度 ≥14 天）即可解锁科学 2 周诊断',
      detail: '建议每周至少在晨起空腹排便后称重 2–4 次，系统会自动用 7 日移动均值过滤单日水分与食糜波动。',
      recommendedKcalDelta: 0,
      recommendedStepDelta: 0,
    };
  }

  const first = points[0];
  const latest = points[points.length - 1];
  const spanDays = (parseDateMs(latest.date) - parseDateMs(first.date)) / (1000 * 60 * 60 * 24);

  if (spanDays < 11) {
    return {
      status: 'insufficient_data',
      headline: `已连续追踪 ${Math.round(spanDays)} 天，再坚持满 14 天再做热量调参`,
      detail: '前 1–2 周身体在适应新的碳水/钠与糖原储水状态，过早调低热量极易误判。',
      recent7Avg: latest.rolling7Avg,
      baseline7Avg: first.rolling7Avg,
      recommendedKcalDelta: 0,
      recommendedStepDelta: 0,
    };
  }

  // 找到距最新日期约 14 天前（10–21天窗口）的参考均线点
  const latestMs = parseDateMs(latest.date);
  let baselinePoint = first;
  let bestDiff = Infinity;
  for (const pt of points) {
    const daysAgo = (latestMs - parseDateMs(pt.date)) / (1000 * 60 * 60 * 24);
    const diff = Math.abs(daysAgo - 14);
    if (daysAgo >= 10 && diff < bestDiff) {
      bestDiff = diff;
      baselinePoint = pt;
    }
  }

  const twoWeekChangeKg = Number((latest.rolling7Avg - baselinePoint.rolling7Avg).toFixed(2));
  const twoWeekChangePct = Number(
    ((twoWeekChangeKg / baselinePoint.rolling7Avg) * 100).toFixed(2)
  );

  // 如果存在可排查的执行盲点（且未通过自查）
  if (profile.goal === 'cut') {
    if (twoWeekChangePct <= -2.6) {
      return {
        status: 'too_fast',
        headline: `减重偏快（近2周均值下降 ${Math.abs(twoWeekChangePct)}%，约 ${Math.abs(twoWeekChangeKg)} kg）`,
        detail:
          '减重速度过快会升高肌肉流失和 REDs 代谢适应风险（健康安全区间约为每 2 周 1.0%–2.0%）。建议每天适量回调 +150 kcal 碳水（约 120g 熟米饭），保住训练状态。',
        recent7Avg: latest.rolling7Avg,
        baseline7Avg: baselinePoint.rolling7Avg,
        twoWeekChangeKg,
        twoWeekChangePct,
        recommendedKcalDelta: 150,
        recommendedStepDelta: 0,
      };
    }

    if (twoWeekChangePct <= -0.6) {
      return {
        status: 'on_track',
        headline: `进度非常健康（近2周均值下降 ${Math.abs(twoWeekChangePct)}%，约 ${Math.abs(twoWeekChangeKg)} kg）`,
        detail:
          '完全落在理想的减脂速率区间内！请不要随意节食加快速度，保持当前方案即可。',
        recent7Avg: latest.rolling7Avg,
        baseline7Avg: baselinePoint.rolling7Avg,
        twoWeekChangeKg,
        twoWeekChangePct,
        recommendedKcalDelta: 0,
        recommendedStepDelta: 0,
      };
    }

    // 停滞或微涨（twoWeekChangePct > -0.6）
    if (checkedBlindSpotIds.length > 0) {
      return {
        status: 'fix_execution_first',
        headline: `体重近 2 周未见下降（${twoWeekChangeKg >= 0 ? '+' : ''}${twoWeekChangeKg} kg），请先修复已勾选的 ${checkedBlindSpotIds.length} 项执行盲点`,
        detail:
          '切勿在未规范饮食、偷吃糖油或漏做有氧的情况下盲目砍热量。先把左侧勾选出的问题纠偏并持续执行 7–14 天再重新校准！',
        recent7Avg: latest.rolling7Avg,
        baseline7Avg: baselinePoint.rolling7Avg,
        twoWeekChangeKg,
        twoWeekChangePct,
        recommendedKcalDelta: 0,
        recommendedStepDelta: 0,
      };
    }

    // 执行完全无误且确认平台期
    const canCutMoreFood = plan.targetRestKcal - 150 >= plan.minSafeKcal;
    if (canCutMoreFood) {
      return {
        status: 'plateau_ready',
        headline: `确认进入真实平台期（2周均线变化 ${twoWeekChangeKg >= 0 ? '+' : ''}${twoWeekChangeKg} kg）`,
        detail:
          '您已排除所有执行盲点与储水假象，说明当前日常消耗可能低于估算（NEAT 代谢适应）。建议二选一微调：① 每天饮食少吃 150 kcal（如少吃 100g 熟米饭 + 1 颗全蛋）；② 保持饮食不变，每天多走 2500 步。',
        recent7Avg: latest.rolling7Avg,
        baseline7Avg: baselinePoint.rolling7Avg,
        twoWeekChangeKg,
        twoWeekChangePct,
        recommendedKcalDelta: -150,
        recommendedStepDelta: 2500,
      };
    } else {
      return {
        status: 'plateau_ready',
        headline: `饮食已触及安全底线（${plan.minSafeKcal} kcal），建议通过增加活动量破局`,
        detail:
          '出于保护基础代谢与激素（REDs 底线），不建议继续压低饮食。推荐每天增加 2500–3500 步快走或每周新增 90 分钟低冲击有氧（如爬坡走/单车），饮食维持不变。',
        recent7Avg: latest.rolling7Avg,
        baseline7Avg: baselinePoint.rolling7Avg,
        twoWeekChangeKg,
        twoWeekChangePct,
        recommendedKcalDelta: 0,
        recommendedStepDelta: 3000,
      };
    }
  }

  if (profile.goal === 'bulk') {
    if (twoWeekChangePct >= 0.15 && twoWeekChangePct <= 0.7) {
      return {
        status: 'on_track',
        headline: `干净增肌节奏完美（近2周稳步 +${twoWeekChangeKg} kg，约 +${twoWeekChangePct}%）`,
        detail: '体重缓步上行且能最大化控制体脂增长，继续保持并专注力量渐进超负荷。',
        recent7Avg: latest.rolling7Avg,
        baseline7Avg: baselinePoint.rolling7Avg,
        twoWeekChangeKg,
        twoWeekChangePct,
        recommendedKcalDelta: 0,
        recommendedStepDelta: 0,
      };
    }
    if (twoWeekChangePct > 0.7) {
      return {
        status: 'too_fast',
        headline: `增重偏快（近2周 +${twoWeekChangeKg} kg），当心多余脂肪囤积`,
        detail: '肌肉合成速度有限，建议每日减少 150 kcal 碳水或坚果，把月增重压回 0.5–1.0 kg 以内。',
        recent7Avg: latest.rolling7Avg,
        baseline7Avg: baselinePoint.rolling7Avg,
        twoWeekChangeKg,
        twoWeekChangePct,
        recommendedKcalDelta: -150,
        recommendedStepDelta: 0,
      };
    }
    return {
      status: 'bulk_stalled',
      headline: `增肌体重停滞（近2周变化 ${twoWeekChangeKg} kg）`,
      detail: '确认未漏餐后，建议每天额外增加 +150 kcal（约 130g 熟米饭 或 25g 混合坚果），继续观察 2–4 周。',
      recent7Avg: latest.rolling7Avg,
      baseline7Avg: baselinePoint.rolling7Avg,
      twoWeekChangeKg,
      twoWeekChangePct,
      recommendedKcalDelta: 150,
      recommendedStepDelta: 0,
    };
  }

  // recomp 身体重组
  return {
    status: 'on_track',
    headline: `身体重组追踪中（近2周均值变化 ${twoWeekChangeKg >= 0 ? '+' : ''}${twoWeekChangeKg} kg）`,
    detail: '重组期体重保持在 ±0.5% 内波动属理想现象！请结合腰围尺码是否缩水及主项动作重量是否提升来共同判断。',
    recent7Avg: latest.rolling7Avg,
    baseline7Avg: baselinePoint.rolling7Avg,
    twoWeekChangeKg,
    twoWeekChangePct,
    recommendedKcalDelta: 0,
    recommendedStepDelta: 0,
  };
}
