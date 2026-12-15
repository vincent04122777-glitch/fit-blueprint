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
  const hasStrength = profile.trainingPlace !== 'none' && profile.daysPerWeek > 0;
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
      accentHex: '#059669',
    },
    {
      label: '每日蛋白质',
      value: `${plan.trainingDay.proteinG} g`,
      sub: `锚定 ${plan.anchorWeightKg}kg × ${plan.proteinPerKgAnchor}g/kg`,
      accentHex: '#4f46e5',
    },
    {
      label: hasStrength ? '每日碳水（力训日）' : '每日碳水目标',
      value: `${plan.trainingDay.carbsG} g`,
      sub: hasStrength ? `休息日 ${plan.restDay.carbsG} g` : '优先米饭/土豆/红薯/燕麦',
      accentHex: '#d97706',
    },
    {
      label: '每日脂肪配额',
      value: `${plan.trainingDay.fatG} g`,
      sub: `动态 ${plan.fatPerKgAnchor}g/kg · 免称炒菜油`,
      accentHex: '#e11d48',
    },
  ];

  const metabolismRows = [
    { label: '基础代谢 BMR', kcal: plan.bmr, colorHex: '#334155' },
    { label: `无运动日常消耗（×${plan.neatMultiplier} NEAT）`, kcal: plan.sedentaryTdee, colorHex: '#0284c7' },
    {
      label: hasStrength
        ? `力训日总消耗（含力训+${plan.strengthKcalPerSession} & 净有氧+${plan.dailyCardioEffectiveKcal}）`
        : `每日总消耗（含真实净有氧 +${plan.dailyCardioEffectiveKcal}）`,
      kcal: plan.tdeeTraining,
      colorHex: '#4f46e5',
    },
    {
      label: hasStrength ? '力训日实际应吃热量' : '每日实际应吃热量',
      kcal: plan.targetTrainingKcal,
      colorHex: '#059669',
    },
    { label: 'REDs 生理安全底线', kcal: plan.minSafeKcal, colorHex: '#f59e0b' },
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

  const cardioSummary =
    profile.cardioMinutesPerWeek > 0
      ? `主动有氧：${cardio.name} · 每周 ${profile.cardioMinutesPerWeek} 分钟（单小时纸面净耗 ${cardioCalc.grossNetPerHour} kcal → 扣 28% 代偿后真实净增 ${cardioCalc.effectiveNetPerHour} kcal/h）`
      : '主动有氧：暂未安排固定有氧（建议日常保持 7000–10000 步维持 NEAT 活力）';

  const trainingDaysSummary =
    trainingPlan.days.length > 0
      ? trainingPlan.days.map(
          (d) =>
            `${d.dayTitle}（约${d.estimatedMinutes}分钟）：` +
            d.exercises.map((ex) => `${ex.name.split('（')[0]} ${ex.sets}×${ex.reps}`).join(' / ')
        )
      : ['本周无力量训练安排：依靠饮食精准缺口与日常步数/低冲击有氧减脂；如每周能挤出 1–2 次、每次 45 分钟全身力训，保肌塑形效果更佳。'];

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
    cardioSummary,
    rateSummary: plan.expectedWeeklyRateText,
    endpointSummary: plan.endpointGuidance,
    shareUrl: 'https://vincent04122777-glitch.github.io/fit-blueprint/',
    disclaimer:
      '免责声明：本方案基于 2023–2026 循证运动营养共识生成，仅作科普与个人记录参考，不构成医疗诊断或临床处方；慢病与特殊人群请遵医嘱。',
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
  const DPR = 2;
  const FONT =
    '"PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('浏览器不支持 Canvas 2D 渲染');
  }

  const runLayout = (ctx: CanvasRenderingContext2D, paint: boolean): number => {
    let y = 0;

    // 1. 顶部翡翠绿渐变 Hero
    ctx.font = `700 13px ${FONT}`;
    const subLines = wrapText(ctx, summary.subtitle, CW - 48);
    const heroHeight = 108 + subLines.length * 20;

    if (paint) {
      const grad = ctx.createLinearGradient(0, 0, W, heroHeight);
      grad.addColorStop(0, '#047857');
      grad.addColorStop(1, '#0d9488');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, heroHeight);

      // 徽章
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      roundRect(ctx, PAD, 24, 150, 26, 13);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText('FitBlueprint · 循证执行卡', PAD + 14, 41);

      ctx.fillStyle = plan.redsTriggered ? '#fef3c7' : 'rgba(255,255,255,0.22)';
      const badgeWidth = Math.min(360, ctx.measureText(summary.safetyBadge).width + 26);
      roundRect(ctx, W - PAD - badgeWidth, 24, badgeWidth, 26, 13);
      ctx.fill();
      ctx.fillStyle = plan.redsTriggered ? '#92400e' : '#ffffff';
      ctx.fillText(summary.safetyBadge, W - PAD - badgeWidth + 13, 41);

      // 标题
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 24px ${FONT}`;
      ctx.fillText(summary.title, PAD, 80);

      // 副标题
      ctx.fillStyle = 'rgba(236, 253, 245, 0.95)';
      ctx.font = `500 13px ${FONT}`;
      subLines.forEach((line, idx) => {
        ctx.fillText(line, PAD, 108 + idx * 20);
      });
    }

    y = heroHeight + 24;

    // 2. 四宫格 KPI
    const kpiGap = 14;
    const kpiW = (CW - kpiGap * 3) / 4;
    const kpiH = 106;
    if (paint) {
      summary.kpis.forEach((kpi, idx) => {
        const kx = PAD + idx * (kpiW + kpiGap);
        ctx.fillStyle = '#ffffff';
        roundRect(ctx, kx, y, kpiW, kpiH, 14);
        ctx.fill();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // 顶部彩条
        ctx.fillStyle = kpi.accentHex;
        roundRect(ctx, kx, y, kpiW, 5, 3);
        ctx.fill();

        ctx.fillStyle = '#64748b';
        ctx.font = `600 12px ${FONT}`;
        ctx.fillText(kpi.label, kx + 14, y + 30);

        ctx.fillStyle = '#0f172a';
        ctx.font = `800 23px ${FONT}`;
        ctx.fillText(kpi.value, kx + 14, y + 63);

        ctx.fillStyle = '#475569';
        ctx.font = `500 11px ${FONT}`;
        ctx.fillText(kpi.sub, kx + 14, y + 88);
      });
    }
    y += kpiH + 22;

    // 3. 能量代谢拆解卡片
    const metBoxH = 54 + summary.metabolismRows.length * 34;
    if (paint) {
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, PAD, y, CW, metBoxH, 16);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = `700 15px ${FONT}`;
      ctx.fillText('一、能量代谢拆解与安全底线', PAD + 20, y + 30);

      const maxKcal = Math.max(...summary.metabolismRows.map((r) => r.kcal), 1);
      summary.metabolismRows.forEach((row, idx) => {
        const ry = y + 52 + idx * 34;
        ctx.fillStyle = '#334155';
        ctx.font = `600 12px ${FONT}`;
        ctx.fillText(row.label, PAD + 20, ry + 11);

        ctx.fillStyle = '#0f172a';
        ctx.font = `700 12px ${FONT}`;
        const valText = `${row.kcal} kcal`;
        const valW = ctx.measureText(valText).width;
        ctx.fillText(valText, W - PAD - 20 - valW, ry + 11);

        const barW = CW - 40;
        ctx.fillStyle = '#f1f5f9';
        roundRect(ctx, PAD + 20, ry + 17, barW, 8, 4);
        ctx.fill();

        const fillW = Math.max(8, Math.round((row.kcal / maxKcal) * barW));
        ctx.fillStyle = row.colorHex;
        roundRect(ctx, PAD + 20, ry + 17, fillW, 8, 4);
        ctx.fill();
      });
    }
    y += metBoxH + 20;

    // 4. 一日食谱餐次分配与常见熟重速查
    ctx.font = `500 12px ${FONT}`;
    const fatLines = wrapText(ctx, `脂肪免称油实操：${summary.fatSummary}`, CW - 48);
    const mealRowH = 44;
    const mealBoxH = 74 + summary.meals.length * mealRowH + fatLines.length * 18 + 16;

    if (paint) {
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, PAD, y, CW, mealBoxH, 16);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = `700 15px ${FONT}`;
      ctx.fillText(
        `二、每日餐次与食物熟重参考（${summary.hasStrength ? '力训日模板' : '每日模板'}）`,
        PAD + 20,
        y + 30
      );

      ctx.fillStyle = '#64748b';
      ctx.font = `600 11px ${FONT}`;
      ctx.fillText('餐次 / 定位', PAD + 24, y + 54);
      ctx.fillText('碳水 & 参考熟米饭', PAD + 310, y + 54);
      ctx.fillText('蛋白 & 参考熟瘦肉', PAD + 560, y + 54);

      summary.meals.forEach((meal, idx) => {
        const my = y + 66 + idx * mealRowH;
        if (idx % 2 === 0) {
          ctx.fillStyle = '#f8fafc';
          roundRect(ctx, PAD + 16, my, CW - 32, mealRowH - 4, 8);
          ctx.fill();
        }
        ctx.fillStyle = '#0f172a';
        ctx.font = `700 12px ${FONT}`;
        ctx.fillText(meal.label, PAD + 24, my + 18);
        ctx.fillStyle = '#64748b';
        ctx.font = `500 11px ${FONT}`;
        ctx.fillText(meal.roleLabel, PAD + 24, my + 34);

        ctx.fillStyle = '#b45309';
        ctx.font = `700 13px ${FONT}`;
        ctx.fillText(`${meal.carbG}g 碳水`, PAD + 310, my + 19);
        ctx.fillStyle = '#475569';
        ctx.font = `500 11px ${FONT}`;
        ctx.fillText(`≈ 熟米饭 ${meal.cookedRiceG}g`, PAD + 310, my + 35);

        ctx.fillStyle = '#4338ca';
        ctx.font = `700 13px ${FONT}`;
        ctx.fillText(`${meal.proteinG}g 蛋白`, PAD + 560, my + 19);
        ctx.fillStyle = '#475569';
        ctx.font = `500 11px ${FONT}`;
        ctx.fillText(`≈ 熟瘦肉 ${meal.cookedMeatG}g`, PAD + 560, my + 35);
      });

      const fatY = y + 66 + summary.meals.length * mealRowH + 8;
      ctx.fillStyle = '#fff1f2';
      roundRect(ctx, PAD + 16, fatY, CW - 32, fatLines.length * 18 + 14, 10);
      ctx.fill();
      ctx.fillStyle = '#9f1239';
      ctx.font = `500 12px ${FONT}`;
      fatLines.forEach((line, lIdx) => {
        ctx.fillText(line, PAD + 26, fatY + 20 + lIdx * 18);
      });
    }
    y += mealBoxH + 20;

    // 5. 本周训练分化、有氧与终点路线图
    ctx.font = `500 12px ${FONT}`;
    const wrappedTrainDays = summary.trainingDaysSummary.map((line) =>
      wrapText(ctx, `• ${line}`, CW - 44)
    );
    const cardioLines = wrapText(ctx, summary.cardioSummary, CW - 44);
    const rateLines = wrapText(ctx, `预期速度：${summary.rateSummary}`, CW - 44);
    const endLines = wrapText(ctx, summary.endpointSummary, CW - 44);

    const trainLinesCount = wrappedTrainDays.reduce((s, arr) => s + arr.length, 0);
    const trainBoxH =
      88 +
      trainLinesCount * 18 +
      wrappedTrainDays.length * 4 +
      cardioLines.length * 18 +
      rateLines.length * 18 +
      endLines.length * 18 +
      26;

    if (paint) {
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, PAD, y, CW, trainBoxH, 16);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = `700 15px ${FONT}`;
      ctx.fillText(`三、本周训练与节奏路线图（${summary.trainingTitle}）`, PAD + 20, y + 30);

      ctx.fillStyle = '#4f46e5';
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText(summary.trainingSubtitle, PAD + 20, y + 52);

      let ty = y + 76;
      ctx.fillStyle = '#334155';
      ctx.font = `500 12px ${FONT}`;
      wrappedTrainDays.forEach((lines) => {
        lines.forEach((l) => {
          ctx.fillText(l, PAD + 22, ty);
          ty += 18;
        });
        ty += 4;
      });

      ty += 6;
      ctx.fillStyle = '#047857';
      ctx.font = `600 12px ${FONT}`;
      cardioLines.forEach((l) => {
        ctx.fillText(l, PAD + 22, ty);
        ty += 18;
      });

      ty += 6;
      ctx.fillStyle = '#334155';
      ctx.font = `500 12px ${FONT}`;
      rateLines.forEach((l) => {
        ctx.fillText(l, PAD + 22, ty);
        ty += 18;
      });
      endLines.forEach((l) => {
        ctx.fillText(l, PAD + 22, ty);
        ty += 18;
      });
    }
    y += trainBoxH + 18;

    // 6. 底部线上分享网址与医疗免责声明
    ctx.font = `500 11px ${FONT}`;
    const discLines = wrapText(ctx, summary.disclaimer, CW - 20);
    const footerH = 44 + discLines.length * 16;

    if (paint) {
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(
        `在线免费定制与7日均线打卡：${summary.shareUrl}`,
        PAD,
        y + 14
      );
      ctx.fillStyle = '#64748b';
      ctx.font = `500 11px ${FONT}`;
      discLines.forEach((l, idx) => {
        ctx.fillText(l, PAD, y + 34 + idx * 16);
      });
    }

    return y + footerH + 16;
  };

  const totalHeight = runLayout(mCtx, false);

  const canvas = document.createElement('canvas');
  canvas.width = W * DPR;
  canvas.height = totalHeight * DPR;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('无法初始化高清 Canvas 绘图上下文');
  }

  ctx.scale(DPR, DPR);
  ctx.fillStyle = '#f8fafc';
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
