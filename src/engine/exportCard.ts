import { calcCardioKcal, getCardioById } from './cardio';
import { NutritionPlan, TrainingPlan, UserProfile } from './types';

export interface PlanCardMealRow {
  label: string;
  roleLabel: string;
  carbG: number;
  proteinG: number;
  cookedRiceG: number;
  cookedMeatG: number;
}

export interface PlanCardSummary {
  title: string;
  subtitle: string;
  goalLabel: string;
  safetyBadge: string;
  hasStrength: boolean;
  kpis: {
    label: string;
    value: string;
    sub: string;
    accentHex: string;
  }[];
  metabolismRows: {
    label: string;
    kcal: number;
    colorHex: string;
    isRedsFloor?: boolean;
  }[];
  meals: PlanCardMealRow[];
  fatSummary: string;
  trainingTitle: string;
  trainingSubtitle: string;
  trainingDaysSummary: string[];
  cardioSummary: string;
  rateSummary: string;
  endpointSummary: string;
  shareUrl: string;
  disclaimer: string;
}

export function buildPlanCardSummary(
  profile: UserProfile,
  plan: NutritionPlan,
  trainingPlan: TrainingPlan
): PlanCardSummary {
  const hasStrength = plan.hasStrengthTraining;
  const goalLabel =
    profile.goal === 'cut'
      ? '科学减脂'
      : profile.goal === 'recomp'
      ? '身体重组（减脂+增肌）'
      : '干净增肌';

  const safetyBadge = plan.redsTriggered
    ? `REDs 安全底线锁已生效（≥${plan.minSafeKcal} kcal）`
    : `能量可用性处于安全范围（底线 ${plan.minSafeKcal} kcal）`;

  const whtrPart = plan.whtr !== undefined ? ` · 腰高比 ${plan.whtr}` : '';
  const subtitle = `${profile.sex === 'male' ? '男' : '女'} · ${profile.age}岁 · ${profile.heightCm}cm · ${profile.weightKg}kg（BMI ${plan.bmi} ${plan.bmiCategory}） · 估算体脂 ${plan.estimatedBodyFatPct}%${whtrPart}`;

  const kpis = [
    {
      label: hasStrength ? '力训日目标摄入' : '每日目标摄入',
      value: `${plan.targetTrainingKcal} kcal`,
      sub: hasStrength ? `休息日 ${plan.targetRestKcal} kcal` : `安全底线 ≥ ${plan.minSafeKcal} kcal`,
      accentHex: '#30D158',
    },
    {
      label: '每日蛋白质',
      value: `${plan.trainingDay.proteinG} g`,
      sub: `锚定 ${plan.anchorWeightKg}kg × ${plan.proteinPerKgAnchor}g/kg`,
      accentHex: '#64D2FF',
    },
    {
      label: hasStrength ? '每日碳水（力训日）' : '每日碳水目标',
      value: `${plan.trainingDay.carbsG} g`,
      sub: hasStrength ? `休息日 ${plan.restDay.carbsG} g` : '优先米饭/土豆/红薯/燕麦',
      accentHex: '#FFD60A',
    },
    {
      label: '每日脂肪配额',
      value: `${plan.trainingDay.fatG} g`,
      sub: `动态 ${plan.fatPerKgAnchor}g/kg · 免称炒菜油`,
      accentHex: '#FF375F',
    },
  ];

  const metabolismRows = [
    { label: '基础代谢 BMR', kcal: plan.bmr, colorHex: '#636366' },
    { label: `无运动日常消耗（×${plan.neatMultiplier} NEAT）`, kcal: plan.sedentaryTdee, colorHex: '#8E8E93' },
    {
      label: hasStrength
        ? `力训日总消耗（含${
            plan.strengthKcalSource === 'custom' ? '自定义力训净增' : '力训'
          }+${plan.strengthKcalPerSession} & 净有氧+${plan.dailyCardioEffectiveKcal}）`
        : `每日总消耗（含真实净有氧 +${plan.dailyCardioEffectiveKcal}）`,
      kcal: plan.tdeeTraining,
      colorHex: '#64D2FF',
    },
    {
      label: hasStrength ? '力训日实际应吃热量' : '每日实际应吃热量',
      kcal: plan.targetTrainingKcal,
      colorHex: '#30D158',
    },
    { label: 'REDs 生理安全底线', kcal: plan.minSafeKcal, colorHex: '#FF9F0A', isRedsFloor: true },
  ];

  const meals: PlanCardMealRow[] = plan.trainingMeals.map((m) => ({
    label: m.label,
    roleLabel: m.roleLabel,
    carbG: m.carbG,
    proteinG: m.proteinG,
    cookedRiceG: Math.round(m.carbG / 0.26),
    cookedMeatG: Math.round(m.proteinG / 0.25),
  }));

  const cardio = getCardioById(profile.cardioActivityId);
  const cardioCalc = calcCardioKcal(
    cardio.met2024,
    profile.weightKg,
    profile.age,
    profile.cardioMinutesPerWeek
  );

  const truncateExName = (raw: string) => {
    const clean = raw.split('（')[0].trim();
    return clean.length > 18 ? `${clean.slice(0, 17)}…` : clean;
  };

  const trainingDaysSummary =
    trainingPlan.days.length > 0
      ? [
          ...trainingPlan.days.slice(0, 6).map((d) => {
            const names = d.exercises.slice(0, 4).map((e) => truncateExName(e.name)).join(' / ');
            return `${d.dayTitle}：${names || '暂无动作'}${d.exercises.length > 4 ? ' 等' : ''}`;
          }),
          ...(trainingPlan.days.length > 6
            ? [`其余 ${trainingPlan.days.length - 6} 个训练日请于应用内查看`]
            : []),
        ]
      : ['当前以日常步行与低冲击有氧减脂为主，暂未安排固定器械力量训练。'];

  return {
    title: `${profile.name || '我的'} · FitBlueprint 科学健身蓝图`,
    subtitle,
    goalLabel,
    safetyBadge,
    hasStrength,
    kpis,
    metabolismRows,
    meals,
    fatSummary: plan.fatGuidanceSummary,
    trainingTitle: trainingPlan.splitTitle,
    trainingSubtitle: trainingPlan.splitSummary,
    trainingDaysSummary,
    cardioSummary: `有氧安排：${cardio.name} ${profile.cardioMinutesPerWeek} 分钟/周（纸面日均 ${cardioCalc.grossNetDaily} kcal，扣 28% 代偿后真实净增 +${cardioCalc.effectiveNetDaily} kcal/天）`,
    rateSummary: plan.expectedWeeklyRateText,
    endpointSummary: plan.endpointGuidance,
    shareUrl: 'https://vincent04122777-glitch.github.io/fit-blueprint/',
    disclaimer:
      '本卡片由 FitBlueprint 开源工具纯本地生成，仅作运动科学普及与饮食训练参考，不构成医疗诊断或临床营养处方；特殊健康状况请遵医嘱。',
  };
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  const paragraphs = text.split('\n');
  for (const para of paragraphs) {
    let current = '';
    for (const ch of para) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }
  return lines.length > 0 ? lines : [''];
}

export function renderPlanCardToDataUrl(
  profile: UserProfile,
  plan: NutritionPlan,
  trainingPlan: TrainingPlan
): string {
  const summary = buildPlanCardSummary(profile, plan, trainingPlan);
  const W = 900;
  const PAD = 34;
  const CW = W - PAD * 2;
  const FONT =
    '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "PingFang SC", "Hiragino Sans GB", sans-serif';

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('浏览器不支持 Canvas 2D 渲染');
  }

  const runLayout = (ctx: CanvasRenderingContext2D, paint: boolean): number => {
    let y = 32;

    // 1. 顶部直接落于纯黑画布之上（无框、无 2px 彩条）
    ctx.font = `500 13px ${FONT}`;
    const subLines = wrapText(ctx, summary.subtitle, CW);
    const heroHeight = 82 + subLines.length * 20;

    if (paint) {
      // 左上角轻标
      ctx.font = `600 12px ${FONT}`;
      ctx.fillStyle = '#30D158';
      ctx.fillText(`FitBlueprint · ${summary.goalLabel}`, PAD, y + 14);

      // 右上 REDs 状态文本（柔和胶囊无硬框）
      const badgeWidth = Math.min(380, ctx.measureText(summary.safetyBadge).width + 24);
      ctx.fillStyle = plan.redsTriggered
        ? 'rgba(255, 159, 10, 0.14)'
        : 'rgba(48, 209, 88, 0.14)';
      roundRect(ctx, W - PAD - badgeWidth, y - 4, badgeWidth, 24, 8);
      ctx.fill();
      ctx.fillStyle = plan.redsTriggered ? '#FF9F0A' : '#30D158';
      ctx.fillText(summary.safetyBadge, W - PAD - badgeWidth + 12, y + 12);

      // 大号白色主标题
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 26px ${FONT}`;
      ctx.fillText(summary.title, PAD, y + 50);

      // 身体基础指标
      ctx.fillStyle = '#98989D';
      ctx.font = `500 13px ${FONT}`;
      subLines.forEach((line, idx) => {
        ctx.fillText(line, PAD, y + 76 + idx * 20);
      });
    }

    y += heroHeight + 16;

    // 2. 非对称核心营养模块：1 主热量卡 + 3 辅宏量 Inset Grouped 卡（无外框无彩条）
    const gap = 16;
    const leftW = Math.round(CW * 0.42);
    const rightW = CW - leftW - gap;
    const macroBlockH = 214;

    if (paint) {
      // 左：目标摄入热量主卡
      ctx.fillStyle = '#1C1C1E';
      roundRect(ctx, PAD, y, leftW, macroBlockH, 18);
      ctx.fill();

      const mainKpi = summary.kpis[0];
      ctx.fillStyle = '#98989D';
      ctx.font = `600 13px ${FONT}`;
      ctx.fillText(mainKpi.label, PAD + 22, y + 32);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 36px ${FONT}`;
      ctx.fillText(mainKpi.value, PAD + 22, y + 82);

      ctx.fillStyle = '#98989D';
      ctx.font = `500 12px ${FONT}`;
      ctx.fillText(mainKpi.sub, PAD + 22, y + 110);

      // 热量比例刻度条
      const ratio = Math.min(1, Math.max(0.08, plan.targetTrainingKcal / Math.max(plan.tdeeTraining, 1)));
      const redsRatio = Math.min(1, Math.max(0, plan.minSafeKcal / Math.max(plan.tdeeTraining, 1)));
      const pBarX = PAD + 22;
      const pBarY = y + 168;
      const pBarW = leftW - 44;

      ctx.fillStyle = '#98989D';
      ctx.font = `500 12px ${FONT}`;
      ctx.fillText(`占总消耗 ${Math.round(ratio * 100)}%`, pBarX, y + 154);

      const redsShort = `REDs ${plan.minSafeKcal}`;
      ctx.fillStyle = '#FF9F0A';
      ctx.fillText(redsShort, pBarX + pBarW - ctx.measureText(redsShort).width, y + 154);

      ctx.fillStyle = '#2C2C2E';
      roundRect(ctx, pBarX, pBarY, pBarW, 8, 4);
      ctx.fill();

      ctx.fillStyle = '#30D158';
      roundRect(ctx, pBarX, pBarY, Math.max(10, Math.round(ratio * pBarW)), 8, 4);
      ctx.fill();

      // REDs 垂直小刻度
      ctx.fillStyle = '#FF9F0A';
      ctx.fillRect(pBarX + Math.round(redsRatio * pBarW) - 1, pBarY - 3, 2, 14);

      // 右：三大宏量 Inset Grouped 分组块
      const rx = PAD + leftW + gap;
      ctx.fillStyle = '#1C1C1E';
      roundRect(ctx, rx, y, rightW, macroBlockH, 18);
      ctx.fill();

      const rowH = macroBlockH / 3;
      summary.kpis.slice(1).forEach((kpi, idx) => {
        const cy = y + idx * rowH;
        if (idx > 0) {
          ctx.fillStyle = 'rgba(84, 84, 88, 0.55)';
          ctx.fillRect(rx + 36, cy, rightW - 56, 1);
        }

        // 6px 圆点
        ctx.fillStyle = kpi.accentHex;
        ctx.beginPath();
        ctx.arc(rx + 22, cy + 28, 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `600 13px ${FONT}`;
        ctx.fillText(kpi.label, rx + 36, cy + 33);

        ctx.fillStyle = '#98989D';
        ctx.font = `500 12px ${FONT}`;
        ctx.fillText(kpi.sub, rx + 36, cy + 54);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 24px ${FONT}`;
        const vw = ctx.measureText(kpi.value).width;
        ctx.fillText(kpi.value, rx + rightW - 22 - vw, cy + 44);
      });
    }
    y += macroBlockH + 26;

    // 3. 能量代谢拆解卡片（纯黑标题 + 无框 #1C1C1E 模块 + 仅轨道内 REDs 刻度）
    if (paint) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText('能量代谢拆解与安全底线', PAD, y + 6);

      const markerLabel = `REDs 参考刻度 ${plan.minSafeKcal} kcal`;
      ctx.font = `600 12px ${FONT}`;
      ctx.fillStyle = '#FF9F0A';
      ctx.fillText(markerLabel, W - PAD - ctx.measureText(markerLabel).width, y + 6);
    }
    y += 20;

    const metBoxH = 26 + summary.metabolismRows.length * 36 + 10;
    if (paint) {
      ctx.fillStyle = '#1C1C1E';
      roundRect(ctx, PAD, y, CW, metBoxH, 18);
      ctx.fill();

      const maxKcal = Math.max(...summary.metabolismRows.map((r) => r.kcal), 1);
      const barX = PAD + 22;
      const barW = CW - 44;
      const redsBarOffset = Math.min(barW - 2, Math.max(0, Math.round((plan.minSafeKcal / maxKcal) * barW)));

      summary.metabolismRows.forEach((row, idx) => {
        const ry = y + 22 + idx * 36;
        ctx.fillStyle = '#98989D';
        ctx.font = `500 12px ${FONT}`;
        ctx.fillText(row.label, barX, ry + 11);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 12px ${FONT}`;
        const valText = `${row.kcal} kcal`;
        ctx.fillText(valText, barX + barW - ctx.measureText(valText).width, ry + 11);

        ctx.fillStyle = '#2C2C2E';
        roundRect(ctx, barX, ry + 18, barW, 8, 4);
        ctx.fill();

        const fillW = Math.max(8, Math.round((row.kcal / maxKcal) * barW));
        ctx.fillStyle = row.colorHex;
        roundRect(ctx, barX, ry + 18, fillW, 8, 4);
        ctx.fill();

        // 轨道内部垂直 REDs 刻度（绝不穿文字；REDs 底线行自身隐藏竖线防重影）
        if (!row.isRedsFloor) {
          ctx.fillStyle = '#FF9F0A';
          ctx.fillRect(barX + redsBarOffset, ry + 16, 2, 12);
        }
      });
    }
    y += metBoxH + 26;

    // 4. 一日食谱餐次与熟重参考
    if (paint) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText(
        `每日餐次与食物熟重参考（${summary.hasStrength ? '力训日模板' : '每日模板'}）`,
        PAD,
        y + 6
      );
    }
    y += 20;

    ctx.font = `500 12px ${FONT}`;
    const fatLines = wrapText(ctx, `脂肪免称油实操：${summary.fatSummary}`, CW - 56);
    const mealRowH = 50;
    const mealBoxH = 44 + summary.meals.length * mealRowH + fatLines.length * 19 + 28;

    if (paint) {
      ctx.fillStyle = '#1C1C1E';
      roundRect(ctx, PAD, y, CW, mealBoxH, 18);
      ctx.fill();

      ctx.fillStyle = '#98989D';
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText('餐次 / 定位', PAD + 24, y + 28);
      ctx.fillText('碳水 & 参考熟米饭', PAD + 310, y + 28);
      ctx.fillText('蛋白 & 参考熟瘦肉', PAD + 560, y + 28);

      summary.meals.forEach((meal, idx) => {
        const my = y + 40 + idx * mealRowH;
        if (idx % 2 === 0) {
          ctx.fillStyle = '#2C2C2E';
          roundRect(ctx, PAD + 16, my, CW - 32, mealRowH - 4, 10);
          ctx.fill();
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `600 13px ${FONT}`;
        ctx.fillText(meal.label, PAD + 26, my + 20);
        ctx.fillStyle = '#98989D';
        ctx.font = `500 12px ${FONT}`;
        ctx.fillText(meal.roleLabel, PAD + 26, my + 37);

        ctx.fillStyle = '#FFD60A';
        ctx.font = `700 13px ${FONT}`;
        ctx.fillText(`${meal.carbG}g 碳水`, PAD + 310, my + 20);
        ctx.fillStyle = '#98989D';
        ctx.font = `500 12px ${FONT}`;
        ctx.fillText(`≈ 熟米饭 ${meal.cookedRiceG}g`, PAD + 310, my + 37);

        ctx.fillStyle = '#64D2FF';
        ctx.font = `700 13px ${FONT}`;
        ctx.fillText(`${meal.proteinG}g 蛋白`, PAD + 560, my + 20);
        ctx.fillStyle = '#98989D';
        ctx.font = `500 12px ${FONT}`;
        ctx.fillText(`≈ 熟瘦肉 ${meal.cookedMeatG}g`, PAD + 560, my + 37);
      });

      const fatY = y + 40 + summary.meals.length * mealRowH + 8;
      ctx.fillStyle = 'rgba(255, 55, 95, 0.12)';
      roundRect(ctx, PAD + 16, fatY, CW - 32, fatLines.length * 19 + 16, 10);
      ctx.fill();

      ctx.fillStyle = '#FF6482';
      ctx.font = `500 12px ${FONT}`;
      fatLines.forEach((line, lIdx) => {
        ctx.fillText(line, PAD + 28, fatY + 22 + lIdx * 19);
      });
    }
    y += mealBoxH + 26;

    // 5. 本周训练与节奏路线图
    if (paint) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText(`本周训练与节奏路线图（${summary.trainingTitle}）`, PAD, y + 6);
    }
    y += 20;

    ctx.font = `500 12px ${FONT}`;
    const wrappedTrainDays = summary.trainingDaysSummary.map((line) =>
      wrapText(ctx, `• ${line}`, CW - 44)
    );
    const cardioLines = wrapText(ctx, summary.cardioSummary, CW - 44);
    const rateLines = wrapText(ctx, `预期速度：${summary.rateSummary}`, CW - 44);
    const endLines = wrapText(ctx, summary.endpointSummary, CW - 44);

    const trainLinesCount = wrappedTrainDays.reduce((s, arr) => s + arr.length, 0);
    const trainBoxH =
      52 +
      trainLinesCount * 19 +
      wrappedTrainDays.length * 4 +
      cardioLines.length * 19 +
      rateLines.length * 19 +
      endLines.length * 19 +
      26;

    if (paint) {
      ctx.fillStyle = '#1C1C1E';
      roundRect(ctx, PAD, y, CW, trainBoxH, 18);
      ctx.fill();

      ctx.fillStyle = '#64D2FF';
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText(summary.trainingSubtitle, PAD + 22, y + 28);

      let ty = y + 54;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `500 12px ${FONT}`;
      wrappedTrainDays.forEach((lines) => {
        lines.forEach((l) => {
          ctx.fillText(l, PAD + 22, ty);
          ty += 19;
        });
        ty += 4;
      });

      ty += 6;
      ctx.fillStyle = '#30D158';
      ctx.font = `600 12px ${FONT}`;
      cardioLines.forEach((l) => {
        ctx.fillText(l, PAD + 22, ty);
        ty += 19;
      });

      ty += 6;
      ctx.fillStyle = '#98989D';
      ctx.font = `500 12px ${FONT}`;
      rateLines.forEach((l) => {
        ctx.fillText(l, PAD + 22, ty);
        ty += 19;
      });
      endLines.forEach((l) => {
        ctx.fillText(l, PAD + 22, ty);
        ty += 19;
      });
    }
    y += trainBoxH + 22;

    // 6. 底部线上分享网址与医疗免责声明
    ctx.font = `500 12px ${FONT}`;
    const discLines = wrapText(ctx, summary.disclaimer, CW - 8);
    const footerH = 44 + discLines.length * 18;

    if (paint) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText(`在线免费定制与 7 日均线打卡：${summary.shareUrl}`, PAD, y + 12);
      ctx.fillStyle = '#98989D';
      ctx.font = `500 12px ${FONT}`;
      discLines.forEach((l, idx) => {
        ctx.fillText(l, PAD, y + 34 + idx * 18);
      });
    }

    return y + footerH + 18;
  };

  const totalHeight = runLayout(mCtx, false);
  // iOS Safari 单 Canvas 面积上限约 16.7M px²，超高长图自动降为 1.5x 防止空白渲染
  const safeDpr = totalHeight * W * 4 > 15_000_000 ? 1.5 : 2;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * safeDpr);
  canvas.height = Math.round(totalHeight * safeDpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('无法初始化高清 Canvas 绘图上下文');
  }

  ctx.scale(safeDpr, safeDpr);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, totalHeight);

  runLayout(ctx, true);

  return canvas.toDataURL('image/png');
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
