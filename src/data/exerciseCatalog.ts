import { ExerciseCatalogItem, ExerciseMetabolicTier, MuscleCategory } from '../engine/types';

export const MUSCLE_CATEGORY_LABELS: Record<MuscleCategory, string> = {
  chest: '胸肌',
  back: '背部',
  legs_glutes: '腿臀',
  shoulders: '肩部',
  arms: '手臂',
  core: '核心',
  metabolic: '代谢循环',
};

function ex(
  id: string,
  name: string,
  nameEn: string,
  aliases: string[],
  muscleGroup: string,
  muscleCategory: MuscleCategory,
  equipment: ExerciseCatalogItem['equipment'],
  metabolicTier: ExerciseMetabolicTier,
  opts?: {
    sets?: number;
    reps?: string;
    restSec?: number;
    stretchHighlight?: string;
    safetyNote?: string;
    isTimeBased?: boolean;
  }
): ExerciseCatalogItem {
  return {
    id,
    name,
    nameEn,
    aliases,
    muscleGroup,
    muscleCategory,
    equipment,
    metabolicTier,
    defaultSets: opts?.sets ?? 3,
    defaultReps: opts?.reps ?? (opts?.isTimeBased ? '45–60秒' : '8–12'),
    defaultRestSec: opts?.restSec ?? (metabolicTier === 'lower_compound' ? 150 : metabolicTier === 'isolation' ? 75 : 120),
    stretchHighlight: opts?.stretchHighlight,
    safetyNote: opts?.safetyNote,
    isTimeBased: opts?.isTimeBased,
  };
}

/**
 * 中英双语抗阻与代谢动作库（共 102 个高频动作，覆盖 7 大类）。
 */
export const EXERCISE_CATALOG: ExerciseCatalogItem[] = [
  // ==================== 胸肌（14 个） ====================
  ex('bb_bench_press', '平板杠铃卧推', 'Barbell Bench Press', ['卧推', '平板卧推', 'bench press', 'bb bench'], '胸大肌 / 肩前束 / 三头', 'chest', '杠铃', 'upper_compound', { restSec: 150, safetyNote: '自由杠铃卧推建议留 1–2 次余力或使用安全销保护' }),
  ex('bb_incline_press', '上斜杠铃卧推', 'Incline Barbell Bench Press', ['上斜卧推', 'incline bench'], '胸大肌上束 / 肩前束 / 三头', 'chest', '杠铃', 'upper_compound', { restSec: 150 }),
  ex('db_flat_press', '平板哑铃卧推', 'Flat Dumbbell Bench Press', ['哑铃卧推', 'db bench press'], '胸大肌 / 肩前束 / 三头', 'chest', '哑铃', 'upper_compound', { restSec: 120, stretchHighlight: '底端沉肩充分拉伸胸肌外侧' }),
  ex('db_incline_press', '上斜哑铃推胸（15–30°）', 'Incline Dumbbell Press', ['上斜哑铃卧推', '上斜推胸', 'incline db press'], '胸大肌中上束 / 肩前束', 'chest', '哑铃', 'upper_compound', { restSec: 120, stretchHighlight: '哑铃下放至胸侧深层拉伸' }),
  ex('smith_flat_press', '史密斯平板推胸', 'Smith Machine Bench Press', ['史密斯卧推', 'smith bench'], '胸大肌', 'chest', '固定器械', 'upper_compound', { restSec: 120 }),
  ex('smith_incline_press', '史密斯上斜推胸', 'Smith Machine Incline Press', ['史密斯上斜卧推', 'smith incline'], '胸大肌上束', 'chest', '固定器械', 'upper_compound', { restSec: 120 }),
  ex('machine_chest_press', '坐姿固定器械推胸', 'Seated Chest Press Machine', ['器械推胸', 'chest press'], '胸大肌 / 三头', 'chest', '固定器械', 'upper_compound', { restSec: 120 }),
  ex('pec_deck_fly', '蝴蝶机夹胸', 'Pec Deck Fly', ['夹胸', '蝴蝶机', 'pec deck', 'machine fly'], '胸大肌', 'chest', '固定器械', 'isolation', { reps: '10–15', restSec: 90 }),
  ex('cable_chest_fly', '龙门架绳索夹胸（中位）', 'Cable Chest Fly', ['绳索夹胸', '龙门架夹胸', 'cable fly', 'crossover'], '胸大肌', 'chest', '龙门架/绳索', 'isolation', { reps: '12–15', restSec: 75 }),
  ex('cable_incline_fly', '龙门架上斜夹胸', 'Low-to-High Cable Fly', ['上斜夹胸', 'low to high fly'], '胸大肌上束', 'chest', '龙门架/绳索', 'isolation', { reps: '12–15', restSec: 75 }),
  ex('db_chest_fly', '平板哑铃飞鸟', 'Flat Dumbbell Fly', ['哑铃飞鸟', 'db fly'], '胸大肌', 'chest', '哑铃', 'isolation', { reps: '10–15', restSec: 75, safetyNote: '底端保持微屈肘，切忌过度压肩' }),
  ex('weighted_dips_chest', '双杠臂屈伸（前倾练胸）', 'Chest Dips', ['双杠', '双杠臂屈伸', 'dips', 'parallel bar dip'], '胸大肌下束 / 肱三头', 'chest', '自重', 'upper_compound', { restSec: 120 }),
  ex('push_up_std', '标准俯卧撑', 'Standard Push-Up', ['俯卧撑', 'push up', 'push-up'], '胸大肌 / 肩前束 / 核心', 'chest', '自重', 'upper_compound', { reps: '10–20', restSec: 90 }),
  ex('push_up_decline', '垫高脚俯卧撑（强化上胸）', 'Decline Push-Up', ['下斜俯卧撑', 'decline push up'], '胸大肌上束 / 肩前束', 'chest', '自重', 'upper_compound', { reps: '10–15', restSec: 90 }),

  // ==================== 背部（16 个） ====================
  ex('pull_up', '自重/辅助引体向上', 'Pull-Up', ['引体', '引体向上', 'pull up', 'pull-up'], '背阔肌 / 大圆肌 / 肱二头', 'back', '自重', 'upper_compound', { reps: '6–12', restSec: 150, stretchHighlight: '底部完全悬垂拉长背阔肌' }),
  ex('chin_up', '反手引体向上', 'Chin-Up', ['反手引体', 'chin up'], '背阔肌 / 肱二头', 'back', '自重', 'upper_compound', { reps: '6–12', restSec: 150 }),
  ex('lat_pulldown_wide', '中/宽握高位下拉', 'Lat Pulldown', ['高位下拉', '下拉', 'lat pulldown'], '背阔肌 / 大圆肌', 'back', '龙门架/绳索', 'upper_compound', { restSec: 120, stretchHighlight: '顶峰放开肩胛充分拉长背阔' }),
  ex('lat_pulldown_neutral', '窄对握高位下拉', 'Neutral-Grip Lat Pulldown', ['对握下拉', '窄握下拉', 'close grip pulldown'], '背阔肌下缘 / 肱二头', 'back', '龙门架/绳索', 'upper_compound', { restSec: 120 }),
  ex('single_arm_pulldown', '单臂高位绳索下拉', 'Single-Arm Cable Pulldown', ['单臂下拉', 'single arm pulldown'], '背阔肌', 'back', '龙门架/绳索', 'upper_compound', { reps: '10–15', restSec: 90 }),
  ex('seated_cable_row', '坐姿绳索划船', 'Seated Cable Row', ['坐姿划船', '绳索划船', 'cable row'], '中下斜方 / 菱形肌 / 背阔', 'back', '龙门架/绳索', 'upper_compound', { restSec: 120 }),
  ex('chest_supported_row', '胸托器械划船', 'Chest-Supported Machine Row', ['胸托划船', '器械划船', 'supported row'], '中背部 / 背阔肌', 'back', '固定器械', 'upper_compound', { restSec: 120 }),
  ex('bb_bent_row', '杠铃俯身划船', 'Barbell Bent-Over Row', ['杠铃划船', '俯身划船', 'barbell row'], '背阔肌 / 斜方肌 / 竖脊肌', 'back', '杠铃', 'upper_compound', { restSec: 150 }),
  ex('db_one_arm_row', '单臂哑铃划船', 'Single-Arm Dumbbell Row', ['哑铃划船', '单臂划船', 'db row'], '背阔肌 / 中背部', 'back', '哑铃', 'upper_compound', { reps: '10–12', restSec: 90, stretchHighlight: '底端充分送肩拉长背阔肌' }),
  ex('t_bar_row', 'T杆俯身划船', 'T-Bar Row', ['T杆划船', 't bar row'], '中斜方 / 背阔 / 菱形肌', 'back', '杠铃', 'upper_compound', { restSec: 120 }),
  ex('meadows_row', '梅多斯单臂划船', 'Meadows Row', ['梅多斯划船', '地雷管划船'], '背阔肌 / 肩后束', 'back', '杠铃', 'upper_compound', { reps: '10–12', restSec: 90 }),
  ex('straight_arm_pulldown', '绳索直臂下压', 'Straight-Arm Pulldown', ['直臂下压', '直臂下拉', 'straight arm pulldown'], '背阔肌', 'back', '龙门架/绳索', 'isolation', { reps: '12–15', restSec: 75 }),
  ex('inverted_row', '澳式引体（桌下/史密斯水平拉）', 'Inverted Row', ['澳式引体', 'inverted row'], '中背部 / 肱二头', 'back', '自重', 'upper_compound', { reps: '10–15', restSec: 90 }),
  ex('band_assisted_row', '弹力带坐姿划船', 'Resistance Band Row', ['弹力带划船', 'band row'], '中背部 / 背阔肌', 'back', '壶铃/弹力带', 'upper_compound', { reps: '12–20', restSec: 75 }),
  ex('bb_shrug', '杠铃/哑铃耸肩', 'Barbell / Dumbbell Shrug', ['耸肩', 'shrug'], '斜方肌上束', 'back', '哑铃', 'isolation', { reps: '12–15', restSec: 75 }),
  ex('back_extension', '罗马椅山羊挺身', 'Hyperextension / Back Extension', ['山羊挺身', '背屈伸', 'back extension'], '竖脊肌 / 臀大肌 / 腘绳肌', 'back', '自重', 'lower_machine', { reps: '12–15', restSec: 90 }),

  // ==================== 腿臀（22 个） ====================
  ex('bb_back_squat', '杠铃深蹲（颈后深蹲）', 'Barbell Back Squat', ['深蹲', '杠铃深蹲', 'squat', 'back squat'], '股四头 / 臀大肌 / 内收肌', 'legs_glutes', '杠铃', 'lower_compound', { restSec: 180, safetyNote: '保持核心刚性，留 1–2 次余力' }),
  ex('bb_front_squat', '杠铃前蹲', 'Barbell Front Squat', ['前蹲', 'front squat'], '股四头 / 核心', 'legs_glutes', '杠铃', 'lower_compound', { restSec: 180 }),
  ex('goblet_squat', '高脚杯哑铃深蹲', 'Goblet Squat', ['高脚杯深蹲', '哑铃深蹲', 'goblet squat'], '股四头 / 臀大肌', 'legs_glutes', '哑铃', 'lower_compound', { reps: '10–15', restSec: 120 }),
  ex('hack_squat', '哈克深蹲机', 'Hack Squat', ['哈克深蹲', '哈克', 'hack squat'], '股四头 / 臀大肌', 'legs_glutes', '固定器械', 'lower_machine', { restSec: 150, stretchHighlight: '底端充分屈膝拉伸股四头' }),
  ex('leg_press', '倒蹬机 / 45° 腿举', 'Leg Press', ['倒蹬', '腿举', 'leg press'], '股四头 / 臀大肌', 'legs_glutes', '固定器械', 'lower_machine', { restSec: 150, safetyNote: '顶端切勿锁死膝关节超伸' }),
  ex('smith_squat', '史密斯深蹲', 'Smith Machine Squat', ['史密斯深蹲', 'smith squat'], '股四头 / 臀大肌', 'legs_glutes', '固定器械', 'lower_machine', { restSec: 150 }),
  ex('bulgarian_split_squat', '保加利亚分腿蹲', 'Bulgarian Split Squat', ['保加利亚蹲', '分腿蹲', 'bulgarian split squat', 'split squat'], '臀大肌 / 股四头', 'legs_glutes', '哑铃', 'lower_compound', { reps: '8–12/侧', restSec: 120, stretchHighlight: '单腿深蹲位极度拉伸臀大肌' }),
  ex('walking_lunge', '哑铃行走箭步蹲', 'Walking Lunge', ['箭步蹲', '弓箭步', 'lunge', 'walking lunge'], '股四头 / 臀大肌', 'legs_glutes', '哑铃', 'lower_compound', { reps: '10–12/侧', restSec: 120 }),
  ex('reverse_lunge', '向后箭步蹲', 'Reverse Lunge', ['后撤箭步蹲', 'reverse lunge'], '臀大肌 / 股四头', 'legs_glutes', '哑铃', 'lower_compound', { reps: '10–12/侧', restSec: 120 }),
  ex('conventional_deadlift', '传统杠铃硬拉', 'Conventional Deadlift', ['硬拉', '传统硬拉', 'deadlift'], '臀大肌 / 腘绳肌 / 竖脊肌', 'legs_glutes', '杠铃', 'lower_compound', { reps: '5–8', restSec: 180, safetyNote: '脊柱中立，严禁弓腰硬拽' }),
  ex('sumo_deadlift', '相扑硬拉', 'Sumo Deadlift', ['相扑硬拉', 'sumo deadlift'], '臀大肌 / 内收肌 / 股四头', 'legs_glutes', '杠铃', 'lower_compound', { reps: '5–8', restSec: 180 }),
  ex('rdl_bb_db', '罗马尼亚硬拉（杠铃/哑铃）', 'Romanian Deadlift (RDL)', ['RDL', '直腿硬拉', '罗马尼亚硬拉', 'romanian deadlift'], '腘绳肌 / 臀大肌 / 竖脊肌', 'legs_glutes', '杠铃', 'lower_compound', { restSec: 150, stretchHighlight: '屈髋下放至大腿后侧深层牵拉' }),
  ex('single_leg_rdl', '单腿哑铃罗马尼亚硬拉', 'Single-Leg RDL', ['单腿硬拉', 'single leg rdl'], '臀大肌 / 腘绳肌 / 核心', 'legs_glutes', '哑铃', 'lower_compound', { reps: '10–12/侧', restSec: 90 }),
  ex('good_morning', '早安式屈髋', 'Barbell Good Morning', ['早安式', 'good morning'], '腘绳肌 / 臀大肌 / 竖脊肌', 'legs_glutes', '杠铃', 'lower_compound', { reps: '8–12', restSec: 120 }),
  ex('hip_thrust', '器械臀冲 / 杠铃臀冲', 'Hip Thrust', ['臀冲', '臀推', 'hip thrust'], '臀大肌', 'legs_glutes', '固定器械', 'lower_machine', { restSec: 120 }),
  ex('glute_bridge', '单腿/负重臀桥', 'Glute Bridge', ['臀桥', 'glute bridge', '单腿臀桥'], '臀大肌', 'legs_glutes', '自重', 'lower_machine', { reps: '12–20', restSec: 75 }),
  ex('leg_extension', '坐姿器械腿屈伸', 'Seated Leg Extension', ['腿屈伸', 'leg extension'], '股四头（含股直肌）', 'legs_glutes', '固定器械', 'lower_machine', { reps: '10–15', restSec: 90, stretchHighlight: '靠背后仰拉长股直肌效果更佳' }),
  ex('seated_leg_curl', '坐姿器械腿弯举', 'Seated Leg Curl', ['坐姿腿弯举', '腿弯举', 'seated leg curl', 'leg curl'], '腘绳肌', 'legs_glutes', '固定器械', 'lower_machine', { reps: '10–15', restSec: 90, stretchHighlight: '研究证实坐姿增肌优于俯卧' }),
  ex('lying_leg_curl', '俯卧腿弯举', 'Lying Leg Curl', ['俯卧腿弯举', 'lying leg curl'], '腘绳肌', 'legs_glutes', '固定器械', 'lower_machine', { reps: '10–15', restSec: 90 }),
  ex('hip_abduction', '器械髋外展', 'Seated Hip Abduction', ['髋外展', '外展机', 'abduction'], '臀中肌 / 臀小肌', 'legs_glutes', '固定器械', 'lower_machine', { reps: '12–20', restSec: 75 }),
  ex('hip_adduction', '器械髋内收', 'Seated Hip Adduction', ['髋内收', '内收机', 'adduction'], '大腿内收肌', 'legs_glutes', '固定器械', 'lower_machine', { reps: '12–15', restSec: 75 }),
  ex('standing_calf_raise', '站姿/腿举机提踵', 'Standing Calf Raise', ['提踵', 'calf raise', '小腿提踵'], '腓肠肌 / 比目鱼肌', 'legs_glutes', '固定器械', 'isolation', { reps: '12–20', restSec: 60, stretchHighlight: '底端停顿 2 秒拉长跟腱' }),

  // ==================== 肩部（12 个） ====================
  ex('db_overhead_press', '坐姿哑铃推举', 'Seated Dumbbell Overhead Press', ['哑铃推举', '肩推', 'db ohp', 'shoulder press'], '肩前束 / 肩中束 / 三头', 'shoulders', '哑铃', 'upper_compound', { restSec: 120 }),
  ex('bb_overhead_press', '站姿杠铃推举（军推）', 'Standing Barbell Overhead Press', ['杠铃推举', '军推', 'OHP', 'overhead press'], '肩前中束 / 三头 / 核心', 'shoulders', '杠铃', 'upper_compound', { restSec: 150 }),
  ex('machine_shoulder_press', '器械坐姿肩推', 'Machine Shoulder Press', ['器械推举', 'machine ohp'], '肩前束 / 肩中束', 'shoulders', '固定器械', 'upper_compound', { restSec: 120 }),
  ex('smith_shoulder_press', '史密斯坐姿推举', 'Smith Machine Shoulder Press', ['史密斯推举'], '肩前中束', 'shoulders', '固定器械', 'upper_compound', { restSec: 120 }),
  ex('arnold_press', '阿诺德哑铃推举', 'Arnold Press', ['阿诺德推举', 'arnold press'], '肩前中束', 'shoulders', '哑铃', 'upper_compound', { reps: '10–12', restSec: 120 }),
  ex('cable_lateral_raise', '龙门架绳索侧平举', 'Cable Lateral Raise', ['绳索侧平举', '侧平举', 'cable lateral raise'], '肩中束', 'shoulders', '龙门架/绳索', 'isolation', { reps: '12–20', restSec: 75, stretchHighlight: '体前拉长位持续张力优于纯哑铃' }),
  ex('db_lateral_raise', '站姿哑铃侧平举', 'Dumbbell Lateral Raise', ['哑铃侧平举', 'lateral raise'], '肩中束', 'shoulders', '哑铃', 'isolation', { reps: '12–20', restSec: 60 }),
  ex('machine_lateral_raise', '器械侧平举', 'Machine Lateral Raise', ['器械侧平举'], '肩中束', 'shoulders', '固定器械', 'isolation', { reps: '12–20', restSec: 60 }),
  ex('front_raise', '哑铃/杠铃片前平举', 'Front Raise', ['前平举', 'front raise'], '肩前束', 'shoulders', '哑铃', 'isolation', { reps: '12–15', restSec: 60 }),
  ex('reverse_pec_deck', '蝴蝶机反向飞鸟', 'Reverse Pec Deck Fly', ['反向飞鸟', '蝴蝶机反向', 'rear delt fly'], '肩后束 / 中斜方肌', 'shoulders', '固定器械', 'isolation', { reps: '12–15', restSec: 75 }),
  ex('cable_face_pull', '绳索面拉', 'Cable Face Pull', ['面拉', 'face pull'], '肩后束 / 外旋肌群 / 中斜方', 'shoulders', '龙门架/绳索', 'isolation', { reps: '15–20', restSec: 60 }),
  ex('pike_push_up', '派克俯卧撑（倒 V 肩推）', 'Pike Push-Up', ['派克俯卧撑', '倒V推', 'pike push up'], '肩前中束 / 三头', 'shoulders', '自重', 'upper_compound', { reps: '8–12', restSec: 90 }),

  // ==================== 手臂（14 个） ====================
  ex('incline_db_curl', '上斜凳哑铃弯举', 'Incline Dumbbell Curl', ['上斜弯举', '哑铃弯举', 'incline curl'], '肱二头肌（长头）', 'arms', '哑铃', 'isolation', { reps: '10–15', restSec: 75, stretchHighlight: '肩后伸拉长肱二头肌长头' }),
  ex('bayesian_cable_curl', '龙门架背向绳索弯举', 'Bayesian Cable Curl', ['背向弯举', '绳索弯举', 'bayesian curl'], '肱二头肌', 'arms', '龙门架/绳索', 'isolation', { reps: '10–15', restSec: 75 }),
  ex('bb_curl', '杠铃/EZ 杆弯举', 'Barbell / EZ-Bar Curl', ['杠铃弯举', '弯举', 'barbell curl', 'ez curl'], '肱二头肌', 'arms', '杠铃', 'isolation', { reps: '8–12', restSec: 75 }),
  ex('db_hammer_curl', '哑铃锤式弯举', 'Dumbbell Hammer Curl', ['锤式弯举', 'hammer curl'], '肱肌 / 肱桡肌 / 肱二头', 'arms', '哑铃', 'isolation', { reps: '10–15', restSec: 75 }),
  ex('preacher_curl', '牧师椅托肘弯举', 'Preacher Curl', ['牧师椅弯举', 'preacher curl'], '肱二头肌', 'arms', '固定器械', 'isolation', { reps: '10–12', restSec: 75 }),
  ex('concentration_curl', '坐姿集中弯举', 'Concentration Curl', ['集中弯举', 'concentration curl'], '肱二头肌', 'arms', '哑铃', 'isolation', { reps: '10–15', restSec: 60 }),
  ex('overhead_cable_tricep', '龙门架过头臂屈伸', 'Overhead Cable Triceps Extension', ['过头臂屈伸', '绳索臂屈伸', 'overhead tricep'], '肱三头肌（长头）', 'arms', '龙门架/绳索', 'isolation', { reps: '10–15', restSec: 75, stretchHighlight: '过头高屈曲位增肌效果最优' }),
  ex('db_overhead_tricep', '哑铃颈后臂屈伸', 'Dumbbell Overhead Extension', ['颈后臂屈伸', '哑铃臂屈伸'], '肱三头肌（长头）', 'arms', '哑铃', 'isolation', { reps: '10–15', restSec: 75 }),
  ex('cable_tricep_pushdown', '龙门架直杆/绳索下压', 'Cable Triceps Pushdown', ['下压', '三头下压', 'pushdown', 'tricep pushdown'], '肱三头肌', 'arms', '龙门架/绳索', 'isolation', { reps: '10–15', restSec: 75 }),
  ex('skull_crusher', '杠铃仰卧臂屈伸（碎颅者）', 'EZ-Bar Skull Crusher', ['仰卧臂屈伸', '碎颅者', 'skull crusher'], '肱三头肌', 'arms', '杠铃', 'isolation', { reps: '8–12', restSec: 90 }),
  ex('close_grip_bench', '窄距卧推', 'Close-Grip Bench Press', ['窄距卧推', 'close grip bench'], '肱三头肌 / 胸大肌内侧', 'arms', '杠铃', 'upper_compound', { reps: '8–12', restSec: 120 }),
  ex('diamond_push_up', '钻石俯卧撑（窄距）', 'Diamond Push-Up', ['钻石俯卧撑', 'diamond push up'], '肱三头肌 / 胸大肌', 'arms', '自重', 'upper_compound', { reps: '10–15', restSec: 75 }),
  ex('wrist_curl', '前臂腕屈/腕伸弯举', 'Wrist Curl', ['腕屈', '前臂弯举', 'wrist curl'], '前臂屈伸肌', 'arms', '哑铃', 'isolation', { reps: '15–20', restSec: 45 }),
  ex('tricep_dip_bench', '双杠窄距臂屈伸（竖躯干练三头）', 'Parallel Bar Triceps Dip', ['双杠窄距臂屈伸', '三头双杠', 'tricep dip'], '肱三头肌 / 肩前束', 'arms', '自重', 'upper_compound', { reps: '8–12', restSec: 120 }),

  // ==================== 核心（12 个） ====================
  ex('hanging_leg_raise', '悬垂举腿', 'Hanging Leg Raise', ['举腿', '悬垂举腿', 'leg raise', 'hanging leg raise'], '腹直肌下段 / 髂腰肌', 'core', '自重', 'core_bodyweight', { reps: '10–15', restSec: 60 }),
  ex('cable_crunch', '绳索跪姿卷腹', 'Cable Kneeling Crunch', ['跪姿卷腹', '绳索卷腹', 'cable crunch'], '腹直肌', 'core', '龙门架/绳索', 'core_bodyweight', { reps: '12–15', restSec: 60 }),
  ex('machine_crunch', '器械负重卷腹', 'Machine Ab Crunch', ['器械卷腹', 'ab crunch machine'], '腹直肌', 'core', '固定器械', 'core_bodyweight', { reps: '12–15', restSec: 60 }),
  ex('floor_crunch', '平板卷腹', 'Floor Crunch', ['卷腹', 'crunch'], '腹直肌', 'core', '自重', 'core_bodyweight', { reps: '15–20', restSec: 45 }),
  ex('sit_up', '仰卧起坐', 'Sit-Up', ['仰卧起坐', 'sit up'], '腹直肌 / 屈髋肌', 'core', '自重', 'core_bodyweight', { reps: '15–20', restSec: 45 }),
  ex('plank', '平板支撑', 'Plank', ['平板', '平板支撑', 'plank'], '深层核心稳定', 'core', '自重', 'core_bodyweight', { reps: '60秒', restSec: 60, isTimeBased: true }),
  ex('side_plank', '侧平板支撑', 'Side Plank', ['侧支撑', '侧平板', 'side plank'], '腹斜肌 / 核心抗侧屈', 'core', '自重', 'core_bodyweight', { reps: '45秒', restSec: 45, isTimeBased: true }),
  ex('ab_wheel', '健腹轮跪姿滚动', 'Ab Wheel Rollout', ['健腹轮', 'ab wheel', 'rollout'], '腹直肌 / 核心抗伸展', 'core', '自重', 'core_bodyweight', { reps: '8–12', restSec: 75 }),
  ex('dead_bug', '死虫式核心稳定', 'Dead Bug', ['死虫式', '死虫', 'dead bug'], '腹横肌 / 腰椎稳定', 'core', '自重', 'core_bodyweight', { reps: '12–16', restSec: 45 }),
  ex('bird_dog', '鸟狗式稳定训练', 'Bird Dog', ['鸟狗式', '鸟狗', 'bird dog'], '竖脊肌 / 多裂肌 / 臀部', 'core', '自重', 'core_bodyweight', { reps: '12–16', restSec: 45 }),
  ex('russian_twist', '俄式转体', 'Russian Twist', ['俄式转体', 'russian twist'], '腹内外斜肌', 'core', '哑铃', 'core_bodyweight', { reps: '16–20', restSec: 60 }),
  ex('pallof_press', '绳索帕洛夫抗旋转推', 'Pallof Press', ['抗旋转', 'pallof press'], '腹斜肌 / 深层核心', 'core', '龙门架/绳索', 'core_bodyweight', { reps: '12/侧', restSec: 45 }),

  // ==================== 代谢循环（12 个） ====================
  ex('kettlebell_swing', '壶铃摇摆', 'Kettlebell Swing', ['壶铃摇摆', '壶铃摆荡', 'kettlebell swing', 'kb swing'], '后链爆发 / 心肺代谢', 'metabolic', '壶铃/弹力带', 'metabolic_circuit', { reps: '15–20', restSec: 75 }),
  ex('burpee', '波比跳', 'Burpee', ['波比', '波比跳', 'burpee'], '全身代谢 / 心肺', 'metabolic', '自重', 'metabolic_circuit', { reps: '10–15', restSec: 75 }),
  ex('battle_rope', '战绳交替甩动', 'Battle Rope Slams', ['战绳', 'battle rope'], '上肢耐力 / 高强度心肺', 'metabolic', '综合', 'metabolic_circuit', { reps: '30秒', restSec: 60, isTimeBased: true }),
  ex('box_jump', '跳箱', 'Box Jump', ['跳箱', 'box jump'], '下肢爆发 / 代谢', 'metabolic', '综合', 'metabolic_circuit', { reps: '8–12', restSec: 90 }),
  ex('farmers_walk', '农夫走负重行走', 'Farmer’s Walk', ['农夫走', 'farmers walk', 'farmer carry'], '握力 / 核心 / 全身代谢', 'metabolic', '哑铃', 'metabolic_circuit', { reps: '45秒', restSec: 90, isTimeBased: true }),
  ex('sled_push', '雪橇车推动', 'Sled Push', ['雪橇', '推雪橇', 'sled push'], '腿臀 / 代谢耐力', 'metabolic', '综合', 'metabolic_circuit', { reps: '30秒', restSec: 90, isTimeBased: true }),
  ex('sled_pull', '雪橇车拉动', 'Sled Pull', ['拉雪橇', 'sled pull'], '后链 / 背部 / 代谢', 'metabolic', '综合', 'metabolic_circuit', { reps: '30秒', restSec: 90, isTimeBased: true }),
  ex('thruster', '哑铃/杠铃深蹲推举（火箭推）', 'Thruster', ['火箭推', '深蹲推举', 'thruster'], '全身复合 / 高代谢', 'metabolic', '哑铃', 'metabolic_circuit', { reps: '10–12', restSec: 90 }),
  ex('mountain_climber', '高强度登山跑循环', 'Mountain Climber', ['登山跑', '循环', 'mountain climber'], '核心 / 心肺代谢', 'metabolic', '自重', 'metabolic_circuit', { reps: '40秒', restSec: 45, isTimeBased: true }),
  ex('kettlebell_goblet_circuit', '壶铃复合循环（抓举+蹲推）', 'Kettlebell Complex Circuit', ['壶铃循环', '超级组', 'superset'], '全身代谢循环', 'metabolic', '壶铃/弹力带', 'metabolic_circuit', { reps: '12–15', restSec: 90 }),
  ex('turkish_get_up', '土耳其起立', 'Turkish Get-Up', ['土耳其起立', 'tgu'], '全身稳定 / 肩核心', 'metabolic', '壶铃/弹力带', 'metabolic_circuit', { reps: '6/侧', restSec: 90 }),
  ex('jump_squat', '自重跳蹲循环', 'Jump Squat', ['跳蹲', 'jump squat'], '下肢爆发 / 心肺', 'metabolic', '自重', 'metabolic_circuit', { reps: '12–15', restSec: 60 }),
];

export function searchExerciseCatalog(
  query: string,
  category?: MuscleCategory | 'all'
): ExerciseCatalogItem[] {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  return EXERCISE_CATALOG.filter((item) => {
    if (category && category !== 'all' && item.muscleCategory !== category) return false;
    if (tokens.length === 0) return true;
    const haystack = [
      item.name,
      item.nameEn,
      ...item.aliases,
      item.muscleGroup,
      MUSCLE_CATEGORY_LABELS[item.muscleCategory],
      item.equipment,
    ]
      .join(' ')
      .toLowerCase();
    return tokens.every((t) => haystack.includes(t));
  });
}
