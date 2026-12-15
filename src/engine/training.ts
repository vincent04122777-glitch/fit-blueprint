import { ExerciseItem, TrainingFocus, TrainingPlan, UserProfile, WorkoutDay } from './types';

function adjustSets(base: number, focus: TrainingFocus, muscleTag: 'chest' | 'back' | 'shoulder' | 'arm' | 'quad' | 'post_chain' | 'core'): number {
  if (focus === 'minimal_preserve') {
    return Math.max(2, base - 1);
  }
  if (focus === 'glutes_legs' && muscleTag === 'post_chain') {
    return base + 1;
  }
  if (focus === 'upper_v' && (muscleTag === 'back' || muscleTag === 'shoulder' || muscleTag === 'chest')) {
    return base + 1;
  }
  return base;
}

function makeGymExercises(focus: TrainingFocus): Record<string, ExerciseItem> {
  return {
    pulldown: {
      id: 'pulldown',
      name: '中/宽握高位下拉（完全上放拉伸背阔）',
      muscleGroup: '背阔肌 / 大圆肌',
      jointAction: '肩内收 + 肩伸 + 肘屈',
      sets: adjustSets(3, focus, 'back'),
      reps: '8–12',
      rir: '1–2',
      restSec: 120,
      stretchHighlight: '🔥 拉伸位优选：顶峰放开肩胛充分拉长背阔肌',
      alternatives: ['辅助/自重引体向上', '器械高位下拉', '单臂高位绳索下拉'],
    },
    row: {
      id: 'row',
      name: '坐姿器械胸托划船 / 绳索划船',
      muscleGroup: '中下斜方 / 菱形肌 / 背阔肌',
      jointAction: '肩伸 / 肩水平外展 + 肘屈',
      sets: adjustSets(3, focus, 'back'),
      reps: '8–12',
      rir: '1–2',
      restSec: 120,
      alternatives: ['单臂哑铃划船', 'T杆俯身划船', '杠铃俯身划船'],
    },
    bench: {
      id: 'bench',
      name: '上斜哑铃推胸 / 器械推胸（15–30°）',
      muscleGroup: '胸大肌中上束 / 肩前束 / 肱三头',
      jointAction: '肩水平内收 + 肩屈 + 肘伸',
      sets: adjustSets(3, focus, 'chest'),
      reps: '8–12',
      rir: '1–2（自由杠铃留 2 次余力）',
      restSec: 150,
      stretchHighlight: '🔥 拉伸位优选：哑铃下放至胸侧深层拉伸',
      safetyNote: '自由杠铃卧推严禁力竭，或优先选器械/安全销保护',
      alternatives: ['史密斯平板推胸', '坐姿推胸器械', '平板哑铃卧推'],
    },
    pec_deck: {
      id: 'pec_deck',
      name: '蝴蝶机夹胸 / 龙门架夹胸',
      muscleGroup: '胸大肌',
      jointAction: '肩水平内收',
      sets: adjustSets(3, focus, 'chest'),
      reps: '10–15',
      rir: '0–1',
      restSec: 90,
      alternatives: ['龙门架上斜夹胸', '双杠臂屈伸（前倾）'],
    },
    ohp: {
      id: 'ohp',
      name: '坐姿哑铃推举 / 器械推举',
      muscleGroup: '肩前束 / 肩中束 / 肱三头',
      jointAction: '肩屈 + 肩外展 + 肘伸',
      sets: adjustSets(3, focus, 'shoulder'),
      reps: '8–12',
      rir: '1–2',
      restSec: 120,
      alternatives: ['史密斯坐姿推举', '站姿杠铃推举', '哑铃片前平举'],
    },
    lat_raise: {
      id: 'lat_raise',
      name: '龙门架绳索侧平举（或斜靠哑铃侧平举）',
      muscleGroup: '肩中束',
      jointAction: '肩外展',
      sets: adjustSets(3, focus, 'shoulder'),
      reps: '12–20',
      rir: '0–1',
      restSec: 75,
      stretchHighlight: '🔥 拉伸位优选：绳索在体前拉长位张力远大于纯哑铃',
      alternatives: ['站姿哑铃侧平举', '器械侧平举'],
    },
    rear_delt: {
      id: 'rear_delt',
      name: '蝴蝶机反向飞鸟 / 绳索面拉',
      muscleGroup: '肩后束 / 中斜方肌',
      jointAction: '肩水平外展',
      sets: adjustSets(3, focus, 'shoulder'),
      reps: '12–15',
      rir: '0–1',
      restSec: 75,
      alternatives: ['哑铃俯身反向飞鸟', '宽肘绳索划船'],
    },
    biceps_incline: {
      id: 'biceps_incline',
      name: '上斜凳哑铃弯举 / 龙门架背向弯举',
      muscleGroup: '肱二头肌',
      jointAction: '肘屈',
      sets: adjustSets(3, focus, 'arm'),
      reps: '10–15',
      rir: '0–1',
      restSec: 75,
      stretchHighlight: '🔥 拉伸位优选：肩后伸位弯举最大化拉长肱二头长头',
      alternatives: ['牧师椅弯举', '站姿哑铃/杠铃弯举', '绳索锤式弯举'],
    },
    triceps_overhead: {
      id: 'triceps_overhead',
      name: '龙门架绳索过头臂屈伸',
      muscleGroup: '肱三头肌（长头强化）',
      jointAction: '肘伸（肩高屈曲拉伸）',
      sets: adjustSets(3, focus, 'arm'),
      reps: '10–15',
      rir: '0–1',
      restSec: 75,
      stretchHighlight: '🔥 拉伸位优选：科研证实过头位增肌显著优于普通直杆下压',
      alternatives: ['哑铃颈后臂屈伸', '龙门架直杆下压', '杠铃仰卧臂屈伸'],
    },
    squat_hack: {
      id: 'squat_hack',
      name: '哈克深蹲 / 腿举倒蹬机（全幅度下蹲）',
      muscleGroup: '股四头肌 / 臀大肌',
      jointAction: '膝伸 + 髋伸',
      sets: adjustSets(3, focus, 'quad'),
      reps: '8–12',
      rir: '1–2',
      restSec: 180,
      stretchHighlight: '🔥 拉伸位优选：底端充分屈膝拉伸股四头与臀大肌',
      safetyNote: '深蹲类留 1–2 次余力；倒蹬机切勿膝关节完全锁死超伸',
      alternatives: ['杠铃自由深蹲', '史密斯深蹲', '保加利亚分腿蹲'],
    },
    leg_ext: {
      id: 'leg_ext',
      name: '坐姿器械腿屈伸（靠背适当后仰）',
      muscleGroup: '股四头肌（含股直肌）',
      jointAction: '膝伸',
      sets: adjustSets(3, focus, 'quad'),
      reps: '10–15',
      rir: '0–1',
      restSec: 90,
      stretchHighlight: '🔥 拉伸位优选：唯一能充分刺激股直肌的高效动作',
      alternatives: ['单腿器械腿屈伸', '西斯深蹲'],
    },
    rdl: {
      id: 'rdl',
      name: '罗马尼亚硬拉（哑铃/杠铃）',
      muscleGroup: '腘绳肌 / 臀大肌 / 竖脊肌',
      jointAction: '髋伸（保持脊柱中立）',
      sets: adjustSets(3, focus, 'post_chain'),
      reps: '8–12',
      rir: '1–2',
      restSec: 150,
      stretchHighlight: '🔥 拉伸位优选：屈髋下放充分拉长腘绳肌与臀大肌',
      alternatives: ['传统硬拉', '史密斯罗马尼亚硬拉', '山羊挺身（臀腿版）'],
    },
    seated_leg_curl: {
      id: 'seated_leg_curl',
      name: '坐姿器械腿弯举（大腿压紧微前倾）',
      muscleGroup: '腘绳肌',
      jointAction: '膝屈',
      sets: adjustSets(3, focus, 'post_chain'),
      reps: '10–15',
      rir: '0–1',
      restSec: 90,
      stretchHighlight: '🔥 拉伸位优选：Maeo等研究证实坐姿腿弯举增肌效果显著优于俯卧',
      alternatives: ['俯卧器械腿弯举'],
    },
    hip_thrust: {
      id: 'hip_thrust',
      name: '器械臀冲 / 杠铃臀冲',
      muscleGroup: '臀大肌',
      jointAction: '髋伸',
      sets: adjustSets(3, focus, 'post_chain'),
      reps: '8–12',
      rir: '0–1',
      restSec: 120,
      alternatives: ['高位踏板腿举（强化臀部）', '绳索后踢 / 器械髋外展'],
    },
    calf_raise: {
      id: 'calf_raise',
      name: '站姿/腿举机提踵（底端停顿2秒充分拉伸）',
      muscleGroup: '腓肠肌 / 比目鱼肌',
      jointAction: '踝跖屈',
      sets: adjustSets(3, focus, 'quad'),
      reps: '12–20',
      rir: '0–1',
      restSec: 60,
      stretchHighlight: '🔥 拉伸位优选：底端伸展段占小腿增肌收益大半，勿快速弹震',
      alternatives: ['坐姿提踵'],
    },
    abs: {
      id: 'abs',
      name: '悬垂举腿 / 器械卷腹（负重渐进）',
      muscleGroup: '腹直肌 / 腹斜肌',
      jointAction: '躯干屈曲 + 骨盆后倾',
      sets: adjustSets(3, focus, 'core'),
      reps: '10–15',
      rir: '0–1',
      restSec: 60,
      alternatives: ['绳索跪姿卷腹', '平板卷腹', '死虫式核心稳定'],
    },
  };
}

function makeHomeExercises(focus: TrainingFocus): Record<string, ExerciseItem> {
  return {
    pullup: {
      id: 'home_pullup',
      name: '引体向上（可踩弹力带减重）或门框弹力带下拉',
      muscleGroup: '背阔肌 / 肱二头',
      jointAction: '肩内收 + 肘屈',
      sets: adjustSets(3, focus, 'back'),
      reps: '6–15',
      rir: '1–2',
      restSec: 120,
      alternatives: ['桌下澳式引体', '单臂门扣弹力带下拉'],
    },
    db_row: {
      id: 'home_db_row',
      name: '单臂俯身哑铃划船（手扶椅凳稳定）',
      muscleGroup: '背阔肌 / 中斜方 / 肩后束',
      jointAction: '肩伸 + 肘屈',
      sets: adjustSets(3, focus, 'back'),
      reps: '10–15',
      rir: '0–1',
      restSec: 90,
      stretchHighlight: '🔥 拉伸位优选：底部充分下放手臂拉伸背阔肌',
      alternatives: ['双哑铃俯身划船', '弹力带坐姿划船'],
    },
    pushup_db: {
      id: 'home_pushup',
      name: '上斜哑铃卧推 / 垫高脚俯卧撑',
      muscleGroup: '胸大肌 / 肩前束 / 肱三头',
      jointAction: '肩水平内收 + 肘伸',
      sets: adjustSets(3, focus, 'chest'),
      reps: '8–15',
      rir: '1',
      restSec: 120,
      stretchHighlight: '🔥 拉伸位优选：使用俯卧撑支架或哑铃加深胸部底端拉伸',
      alternatives: ['标准/跪姿俯卧撑', '弹力带夹胸'],
    },
    db_ohp: {
      id: 'home_ohp',
      name: '坐姿哑铃推举（或弹力带推举）',
      muscleGroup: '肩前束 / 肩中束 / 肱三头',
      jointAction: '肩屈 + 肩外展 + 肘伸',
      sets: adjustSets(3, focus, 'shoulder'),
      reps: '10–15',
      rir: '1',
      restSec: 90,
      alternatives: ['派克俯卧撑（倒V推）', '哑铃前平举'],
    },
    db_lat: {
      id: 'home_lat',
      name: '哑铃侧平举 + 俯身飞鸟超级组',
      muscleGroup: '肩中束 / 肩后束',
      jointAction: '肩外展 + 肩水平外展',
      sets: adjustSets(3, focus, 'shoulder'),
      reps: '12–20',
      rir: '0–1',
      restSec: 75,
      alternatives: ['弹力带面拉', '单臂斜靠哑铃侧平举'],
    },
    home_arms: {
      id: 'home_arms',
      name: '哑铃颈后过头臂屈伸 + 上斜/坐姿哑铃弯举',
      muscleGroup: '肱三头肌 / 肱二头肌',
      jointAction: '肘伸 / 肘屈',
      sets: adjustSets(3, focus, 'arm'),
      reps: '10–15',
      rir: '0–1',
      restSec: 75,
      stretchHighlight: '🔥 拉伸位优选：颈后臂屈伸与上斜弯举在家里同样能实现满分拉伸位刺激',
      alternatives: ['窄距钻石俯卧撑', '弹力带弯举'],
    },
    split_squat: {
      id: 'home_split_squat',
      name: '保加利亚分腿蹲（后脚搭沙发，手持哑铃）',
      muscleGroup: '股四头肌 / 臀大肌',
      jointAction: '膝伸 + 髋伸',
      sets: adjustSets(3, focus, 'quad'),
      reps: '8–12 / 每侧',
      rir: '1–2',
      restSec: 120,
      stretchHighlight: '🔥 拉伸位优选：单腿动作无须大重量即可极度充分刺激臀腿',
      alternatives: ['高脚杯哑铃深蹲', '哑铃箭步蹲'],
    },
    home_rdl: {
      id: 'home_rdl',
      name: '哑铃罗马尼亚硬拉（或单腿硬拉）',
      muscleGroup: '腘绳肌 / 臀大肌',
      jointAction: '髋伸',
      sets: adjustSets(3, focus, 'post_chain'),
      reps: '10–15',
      rir: '1',
      restSec: 120,
      stretchHighlight: '🔥 拉伸位优选：屈髋下放感受到大腿后侧强烈牵拉感',
      alternatives: ['弹力带硬拉', '腿弯举滑盘/毛巾滑动弯举'],
    },
    home_glute_bridge: {
      id: 'home_bridge',
      name: '单腿哑铃臀桥 / 弹力带臀桥',
      muscleGroup: '臀大肌',
      jointAction: '髋伸',
      sets: adjustSets(3, focus, 'post_chain'),
      reps: '12–20',
      rir: '0–1',
      restSec: 75,
      alternatives: ['弹力带侧卧髋外展'],
    },
    home_core: {
      id: 'home_core',
      name: '仰卧举腿卷腹 / 负重卷腹',
      muscleGroup: '腹直肌 / 核心',
      jointAction: '躯干屈曲',
      sets: adjustSets(3, focus, 'core'),
      reps: '12–20',
      rir: '0–1',
      restSec: 60,
      alternatives: ['平板支撑抬手摸肩', '死虫式'],
    },
  };
}

export function generateTrainingPlan(profile: UserProfile): TrainingPlan {
  const days = Math.min(6, Math.max(0, profile.daysPerWeek));
  const doubleProgressionGuide =
    '【双进阶自动加重法则】每个动作设定次数区间（如 8–12 次）。当你在同一重量下所有组都能标准完成区间上限（如连续做到 3×12 且 RIR ≥1）时，下次训练加重 2.5–5 kg（或上调一档配重）并回到区间下限 8 次重新积累；减脂期力量保持不掉就是胜利！';
  const cardioBaselineGuide =
    '【心肺健康基线（WHO & 2022 同期训练共识）】中低强度有氧（Zone 2 快走/单车/日行 7000–10000 步）不会干扰增肌与力量，反而提高心肺与组间恢复能力；请把力训与 >30 分钟高强度有氧错开几小时或放在休息日，大体重者优选无冲击项目护膝。';

  if (profile.trainingPlace === 'none' || days === 0) {
    return {
      splitTitle: '无力训 · 步行与低冲击有氧方案',
      splitSummary: '不强迫进健身房：依靠精准饮食缺口 + 每日步数与低冲击有氧减脂',
      scienceRationale:
        '减脂的热量缺口可纯由饮食提供；但仍建议日常保持 7000–10000 步以维持 NEAT 代谢活跃。如未来每周能抽出哪怕 1–2 次、每次 40 分钟做全身保肌训练，减脂期保肌与塑形效果将翻倍。',
      weeklyDays: 0,
      place: 'none',
      days: [],
      doubleProgressionGuide,
      cardioBaselineGuide,
      isMedMode: false,
    };
  }

  const isHome = profile.trainingPlace === 'home';
  const db = isHome ? makeHomeExercises(profile.focus) : makeGymExercises(profile.focus);

  // 1-2 天：最小有效剂量 (MED) 全身训练（打破"每周不满3练就放弃"的误区）
  if (days <= 2) {
    const dayA: WorkoutDay = {
      id: 'med_a',
      dayTitle: 'Day 1 · 全身高效复合 A（45 分钟保肌方案）',
      subtitle: '覆盖推/拉/蹲/髋四大人体基本模式',
      estimatedMinutes: 45,
      exercises: isHome
        ? [db.split_squat, db.pushup_db, db.db_row, db.db_ohp, db.home_core]
        : [db.squat_hack, db.bench, db.pulldown, db.rdl, db.lat_raise],
    };
    const dayB: WorkoutDay = {
      id: 'med_b',
      dayTitle: 'Day 2 · 全身高效复合 B（拉伸位互补）',
      subtitle: '强化后链、肩中束与手臂拉伸位刺激',
      estimatedMinutes: 45,
      exercises: isHome
        ? [db.home_rdl, db.pullup, db.pushup_db, db.home_glute_bridge, db.home_arms]
        : [db.rdl, db.row, db.pec_deck, db.leg_ext, db.triceps_overhead, db.biceps_incline],
    };

    const planDays = days === 1 ? [dayA] : [dayA, dayB];
    return {
      splitTitle: isHome ? `居家 MED 全身 ${days} 练` : `健身房 MED 全身 ${days} 练`,
      splitSummary: `每周 ${days} 天 × 45 分钟，以最小有效剂量锁定 60%–80% 的保肌与增肌收益`,
      scienceRationale:
        '依据 Iversen (2021) 与 Androulakis-Korakakis (2024) 最小有效剂量（MED）研究：每肌群每周仅需 4 组接近力竭（RIR 1–2）的高质量多关节训练，就足以在减脂期强力锁住肌肉并持续提升力量，忙碌上班族绝不需要因为练不够 3 次而放弃力训！',
      weeklyDays: days,
      place: profile.trainingPlace,
      days: planDays,
      doubleProgressionGuide,
      cardioBaselineGuide,
      isMedMode: true,
    };
  }

  // 3 天：支持 全身3练（默认推荐） 与 推拉腿3分化
  if (days === 3) {
    const usePpl = profile.threeDaySplitPreference === 'ppl';
    if (!usePpl) {
      const fbDays: WorkoutDay[] = [
        {
          id: 'fb1',
          dayTitle: 'Day 1 · 全身 A（蹲推拉基础）',
          subtitle: '建议：周一 / 周三 / 周五 隔天练',
          estimatedMinutes: 55,
          exercises: isHome
            ? [db.split_squat, db.pushup_db, db.pullup, db.db_lat, db.home_core]
            : [db.squat_hack, db.bench, db.pulldown, db.lat_raise, db.abs],
        },
        {
          id: 'fb2',
          dayTitle: 'Day 2 · 全身 B（后链与肩背）',
          subtitle: '侧重髋伸、划船与肩手臂拉伸位',
          estimatedMinutes: 55,
          exercises: isHome
            ? [db.home_rdl, db.db_row, db.db_ohp, db.home_glute_bridge, db.home_arms]
            : [db.rdl, db.row, db.ohp, db.seated_leg_curl, db.biceps_incline, db.triceps_overhead],
        },
        {
          id: 'fb3',
          dayTitle: 'Day 3 · 全身 C（孤立补强与塑形）',
          subtitle: '巩固薄弱肌群，单次系统疲劳低',
          estimatedMinutes: 55,
          exercises: isHome
            ? [db.split_squat, db.pushup_db, db.db_row, db.db_lat, db.home_glute_bridge]
            : [db.hip_thrust, db.leg_ext, db.pec_deck, db.pulldown, db.rear_delt, db.calf_raise],
        },
      ];
      return {
        splitTitle: isHome ? '居家科学全身三分化（每周 3 频）' : '健身房科学全身三分化（每肌群每周 2–3 练）',
        splitSummary: '比传统“胸/背/腿各练1次”刺激频率翻倍，单次容量精炼不堆积垃圾组数',
        scienceRationale:
          '依据 Pelland et al. (2024/2025, Sports Medicine) 剂量-反应荟萃回归：单次训练对单个大肌群堆砌 12–16 组后边际收益陡降且疲劳剧增；把同样周组数拆散到一周练 2–3 次（全身或上下肢），每次保持 3–6 组高质量组，合成蛋白信号更持久！',
        weeklyDays: 3,
        place: profile.trainingPlace,
        days: fbDays,
        doubleProgressionGuide,
        cardioBaselineGuide,
        isMedMode: false,
      };
    }

    // 传统推拉腿三分化（兼顾喜欢一次练透一个部位的用户，且融入 RIR 与拉伸位动作）
    const pplDays: WorkoutDay[] = [
      {
        id: 'ppl_pull',
        dayTitle: 'Day 1 · 拉（背 + 肩后束 + 肱二头）',
        subtitle: '垂直拉 + 水平拉配合肩水平外展与拉伸位弯举',
        estimatedMinutes: 65,
        exercises: isHome
          ? [db.pullup, db.db_row, db.db_lat, db.home_arms]
          : [db.pulldown, db.row, db.rear_delt, db.biceps_incline],
      },
      {
        id: 'ppl_push',
        dayTitle: 'Day 2 · 推（胸 + 肩前中束 + 肱三头）',
        subtitle: '复合推胸打底 + 绳索侧平举/过头臂屈伸精雕',
        estimatedMinutes: 65,
        exercises: isHome
          ? [db.pushup_db, db.db_ohp, db.db_lat, db.home_arms]
          : [db.bench, db.pec_deck, db.ohp, db.lat_raise, db.triceps_overhead],
      },
      {
        id: 'ppl_legs',
        dayTitle: 'Day 3 · 腿臀 + 核心',
        subtitle: '膝伸 + 髋伸双主导平衡，拒绝盲目砍胸腹',
        estimatedMinutes: 65,
        exercises: isHome
          ? [db.split_squat, db.home_rdl, db.home_glute_bridge, db.home_core]
          : [db.squat_hack, db.rdl, db.seated_leg_curl, db.hip_thrust, db.calf_raise, db.abs],
      },
    ];
    return {
      splitTitle: isHome ? '居家推拉腿三分化' : '健身房经典推拉腿三分化（科学优化版）',
      splitSummary: '采用经典推/拉/腿动作协同，内置 RIR 留余力与非性别刻板分化原则',
      scienceRationale:
        '将复合动作（推/拉/蹲）协同肌群放在同日效率高；注意保持大重量动作留 1–2 次余力（RIR 1–2），男女均建议保留适量练胸与核心训练以维持体态与骨盆稳定。',
      weeklyDays: 3,
      place: profile.trainingPlace,
      days: pplDays,
      doubleProgressionGuide,
      cardioBaselineGuide,
      isMedMode: false,
    };
  }

  // 4 天：上下肢四分化 Upper / Lower × 2（黄金频次）
  if (days === 4) {
    const ulDays: WorkoutDay[] = [
      {
        id: 'ul_upper_a',
        dayTitle: 'Day 1 · 上肢 A（水平推拉主力）',
        subtitle: '建议节奏：练2休1（一、二、四、五）',
        estimatedMinutes: 60,
        exercises: isHome
          ? [db.pushup_db, db.db_row, db.db_ohp, db.db_lat, db.home_arms]
          : [db.bench, db.row, db.ohp, db.lat_raise, db.biceps_incline],
      },
      {
        id: 'ul_lower_a',
        dayTitle: 'Day 2 · 下肢 A（股四头与核心主导）',
        subtitle: '深蹲/腿屈伸为主，配合腘绳肌拉伸位弯举',
        estimatedMinutes: 60,
        exercises: isHome
          ? [db.split_squat, db.home_rdl, db.home_glute_bridge, db.home_core]
          : [db.squat_hack, db.seated_leg_curl, db.leg_ext, db.calf_raise, db.abs],
      },
      {
        id: 'ul_upper_b',
        dayTitle: 'Day 3 · 上肢 B（垂直拉与肩背塑形）',
        subtitle: '侧重背阔下拉、胸夹胸与过头三头',
        estimatedMinutes: 60,
        exercises: isHome
          ? [db.pullup, db.pushup_db, db.db_row, db.db_lat, db.home_arms]
          : [db.pulldown, db.pec_deck, db.rear_delt, db.lat_raise, db.triceps_overhead],
      },
      {
        id: 'ul_lower_b',
        dayTitle: 'Day 4 · 下肢 B（臀大肌与腘绳肌后链主导）',
        subtitle: '罗马尼亚硬拉 + 臀冲打造饱满臀腿线条',
        estimatedMinutes: 60,
        exercises: isHome
          ? [db.home_rdl, db.home_glute_bridge, db.split_squat, db.home_core]
          : [db.rdl, db.hip_thrust, db.squat_hack, db.calf_raise, db.abs],
      },
    ];
    return {
      splitTitle: isHome ? '居家上下肢四分化（每肌群 2 练/周）' : '健身房黄金上下肢四分化（Upper / Lower × 2）',
      splitSummary: '全网公认效率最高的 4 天分化：所有肌群每周精准刺激 2 次，男女通吃',
      scienceRationale:
        '相比“单部位一周一练”，上下肢四分化把每块肌肉每周刺激提升到 2 次，单次只需 2 个动作即可确保高质量机械张力，极大降低减脂期关节压力与疲劳感。',
      weeklyDays: 4,
      place: profile.trainingPlace,
      days: ulDays,
      doubleProgressionGuide,
      cardioBaselineGuide,
      isMedMode: false,
    };
  }

  // 5-6 天：上下肢 + 推拉腿五/六分化
  const ulpplDays: WorkoutDay[] = [
    {
      id: 'ulpp_upper',
      dayTitle: 'Day 1 · 上肢综合（推拉复合）',
      subtitle: '上肢力量与基础维度日',
      estimatedMinutes: 60,
      exercises: isHome
        ? [db.pushup_db, db.db_row, db.db_ohp, db.home_arms]
        : [db.bench, db.pulldown, db.ohp, db.rear_delt],
    },
    {
      id: 'ulpp_lower',
      dayTitle: 'Day 2 · 下肢综合（臀腿与核心）',
      subtitle: '复合下蹲 + 坐姿腿弯举',
      estimatedMinutes: 65,
      exercises: isHome
        ? [db.split_squat, db.home_rdl, db.home_core]
        : [db.squat_hack, db.seated_leg_curl, db.hip_thrust, db.calf_raise, db.abs],
    },
    {
      id: 'ulpp_pull',
      dayTitle: 'Day 3 · 拉日（背阔 + 后束 + 二头精雕）',
      subtitle: '充分拉伸背阔与肱二头长头',
      estimatedMinutes: 60,
      exercises: isHome
        ? [db.pullup, db.db_row, db.db_lat, db.home_arms]
        : [db.pulldown, db.row, db.rear_delt, db.biceps_incline],
    },
    {
      id: 'ulpp_push',
      dayTitle: 'Day 4 · 推日（胸 + 肩中束 + 三头过头）',
      subtitle: '孤立拉伸位泵感塑造日',
      estimatedMinutes: 60,
      exercises: isHome
        ? [db.pushup_db, db.db_ohp, db.db_lat, db.home_arms]
        : [db.pec_deck, db.bench, db.lat_raise, db.triceps_overhead],
    },
    {
      id: 'ulpp_legs2',
      dayTitle: 'Day 5 · 下肢后链强化日（臀大肌 / 腘绳肌 / 股直肌）',
      subtitle: '后链优先，完善腿部平衡',
      estimatedMinutes: 60,
      exercises: isHome
        ? [db.home_rdl, db.home_glute_bridge, db.split_squat, db.home_core]
        : [db.rdl, db.hip_thrust, db.leg_ext, db.calf_raise, db.abs],
    },
  ];

  if (days >= 6) {
    ulpplDays.push({
      id: 'ulpp_bonus',
      dayTitle: 'Day 6 · 薄弱部位微补 + 低冲击心肺/核心',
      subtitle: '如当天疲劳感高，强烈建议改为休息日散步恢复',
      estimatedMinutes: 45,
      exercises: isHome
        ? [db.db_lat, db.home_arms, db.home_core]
        : [db.lat_raise, db.rear_delt, db.biceps_incline, db.triceps_overhead, db.abs],
    });
  }

  return {
    splitTitle: isHome ? `居家高阶 ${days} 分化` : `健身房高频上下+推拉腿（${days}天/周）`,
    splitSummary: '适合恢复良好、每周可稳定练 5–6 天的进阶人群（所有主要肌群每周 2 频）',
    scienceRationale:
      '如果处于高热量缺口减脂期，每周练 5–6 天请务必严格控制每次在 15–18 组内、留 1–2 次余力，避免皮质醇与中枢疲劳累积导致掉力量。',
    weeklyDays: days,
    place: profile.trainingPlace,
    days: ulpplDays,
    doubleProgressionGuide,
    cardioBaselineGuide,
    isMedMode: false,
  };
}
