<div align="center">

# FitBlueprint · 全人群科学健身减脂执行引擎

**零登录 · 纯前端本地运行 · 基于 2023–2026 运动科学与临床营养共识**

[![Live Demo](https://img.shields.io/badge/Live_Demo-立即在线免费使用-30D158?style=for-the-badge)](https://vincent04122777-glitch.github.io/fit-blueprint/)
[![Deploy Status](https://github.com/vincent04122777-glitch/fit-blueprint/actions/workflows/deploy.yml/badge.svg)](https://github.com/vincent04122777-glitch/fit-blueprint/actions/workflows/deploy.yml)
[![Privacy](https://img.shields.io/badge/Privacy-100%25_Local_Storage-0284c7?style=for-the-badge)](https://vincent04122777-glitch.github.io/fit-blueprint/)
[![License: MIT](https://img.shields.io/badge/License-MIT-4f46e5?style=for-the-badge)](LICENSE)

<h3>
  🚀 <a href="https://vincent04122777-glitch.github.io/fit-blueprint/">点击直达在线使用 FitBlueprint（手机 / 电脑浏览器免安装秒开）</a>
</h3>
<p>📦 <a href="https://github.com/vincent04122777-glitch/fit-blueprint/releases/latest">下载离线单文件版（免登录，下载后双击即可断网使用）</a></p>

</div>

---

## 界面预览

### 1. Apple Dark 方案总览与能量代谢透视（支持一键导出超清 PNG 长图与白底打印）
![FitBlueprint 方案总览与能量代谢拆解](docs/screenshots/overview-dashboard.png)

### 2. 今日自由配餐与营养核销台（208 条权威食物库 + Open Food Facts 免 Key 条码直连）
![FitBlueprint 今日自由配餐与营养核销台](docs/screenshots/meals-diary.png)

### 3. 自由编辑训练课表与关键词智能分级耗能（102 个中英双语动作 + TDEE 实时联动）
![FitBlueprint 自由编辑训练与耗能打卡](docs/screenshots/training-custom.png)

### 4. 12 项常见健身迷思辟谣、食物红黑榜与解剖动作速查
![FitBlueprint 循证科普百科与解剖速查](docs/screenshots/knowledge-hub.png)

---

## 核心功能特性

1. **全人群 60 秒智能评估与 3 套典型预设**
   - 内置 **3 套典型人群模板**（74kg 久坐上班族减脂 / 52kg 女性“泡芙人”身体重组 / 98kg 大体重高尿酸无力训减脂），点击即刻体验全站联动计算。
   - 支持性别、年龄、身高、体重、可选腰围（计算腰高比 WHtR 与体脂估算）、日常步数分级（NEAT）、7 种作息训练时段、4 种餐次习惯（3 餐 / 4 餐 / 5 餐 / 16+8）以及代谢健康标签（常规 / 控糖胰岛素抵抗 / 高尿酸痛风）。
2. **代谢安全护栏 + 一键导出 1800px 超清 PNG 方案长图**
   - 透明拆解 **BMR → 分级 NEAT → 力训消耗 → 扣除能量代偿后的真实净有氧**。
   - 内置 **REDs（相对能量不足）生理安全底线锁**（不低于 BMR 及 `30 kcal/kg FFM`），守护小体重与女性内分泌健康。
   - 支持 **一键生成超清 PNG 方案长图**（手机可长按直接存相册买菜/进健身房对照）与 **A4 一页纸打印**。
3. **208 条中文权威食物库、条码直连与今日自由核销台**
   - 基于《中国食物成分表标准版（第 6 版）》与 USDA FoodData Central 整理 **208 条**高频食材（支持中英文/别名检索、嘌呤三档徽章与估算标记），默认折叠换算池保持清爽阅读层级，并保留**生重/熟重精确克数换算**。
   - 接入 **Open Food Facts v2 免 Key 条码直连查询**（`fields` 精简、7s 超时、2s 冷却、`localStorage` 缓存与外链/手动兜底）；命中后回填表单提示人工核对，支持 **kcal / kJ 自动换算**与自定义食物自动入池阈值保护。
   - 内置**今日自由配餐与营养核销台**、免称炒菜油指导、水果置换主食、酒水/奶茶真实净有氧对冲器与外卖红黑榜。
4. **102 个双语动作库、关键词智能分级与 2024 有氧计算器**
   - **0–6 天全覆盖分化**：1–2 天忙碌人群 **MED 最小有效剂量全身**、3 天全身高频（或经典推拉腿切换）、4 天黄金上下肢每周 2 频、5–6 天上下+推拉腿，同时支持**健身房 / 居家哑铃弹力带**与**自由编辑模式**（增删训练日/动作、排序、行内参数与打卡）。
   - 库外自定义动作通过纯规则关键词智能预判 **6 档代谢分级**（可手动微调），统一大体重亚线性公式、60+ 年龄修正与 **28% Pontzer 能量代偿**，支持归档历史训练消耗日志及一键开关**同步计入总览 TDEE**（仅作用于力训日，不影响休息日）。
   - 每动作标明目标肌群、关节解剖、**RIR 留余力建议**与拉伸位优选标记，内置**组间休息倒计时器**；**2024 Adult Compendium 有氧引擎**采用 `Net MET (MET - 1)` 消除静息重复计算。
5. **体重/腰围打卡与 2 周自适应调参**
   - 原生 SVG 绘制每日称重散点 + **7 日移动平均线**，过滤水分与食糜波动焦虑。
   - 内置 **10 项执行盲点自查清单** 与 2 周平台期诊断算法，排除执行偏差后再一键应用精准热量微调（±150 kcal）或步数增量。
6. **Apple Health Dark 暗黑精密 UI、循证科普与 v2 向后兼容备份**
   - 采用纯黑画布 + 无硬边框炭灰层级（打印模式强制高对比白底省墨回退），完整梳理 **12 项传统健身误区与现代循证辟谣**、外卖吸油菜避坑清单、可搜索高频问答及按关节筛选的解剖动作表。
   - 全站支持 **v2 JSON 完整备份导出与导入**（无缝兼容导入旧版 `v1` 备份，自动为新字段补默认值，不包含临时条码缓存）。

---

## 循证科学依据

- **能量可用性与 REDs 安全底线**：Mountjoy M, et al. *2023 International Olympic Committee's (IOC) consensus statement on Relative Energy Deficiency in Sport (REDs)*. British Journal of Sports Medicine, 2023.
- **运动能量代偿机制（~28% Compensation）**：Careau V, Pontzer H, et al. *Energy compensation and adiposity in humans*. Current Biology, 2021.
- **2024 成人身体活动能量消耗基准**：Herrmann SD, et al. *2024 Adult Compendium of Physical Activities: A third update of the energy costs of human activities*. Journal of Sport and Health Science, 2024.
- **单餐大剂量蛋白持续吸收（>12 小时）**：Trommelen J, van Loon LJC, et al. *The anabolic response to protein ingestion during recovery from exercise has no upper limit in magnitude and duration in vivo in humans*. Cell Reports Medicine, 2023.
- **力量训练接近力竭（RIR）与训练容量-频率剂量反应**：Robinson ZP, et al. *Exploring the Dose-Response Relationship Between Estimated Resistance Training Proximity to Failure, Strength Gain, and Muscle Hypertrophy* (*Sports Medicine*, 2024); Pelland JC, et al. (*Sports Medicine*, 2024/2025).
- **最小有效剂量（MED）与同期有氧共识**：Iversen VM, et al. (*Sports Medicine*, 2021); Androulakis-Korakakis P, et al. (2020–2024); Schumann M, et al. (*Sports Medicine*, 2022).
- **身体重组可行性**：Barakat C, et al. *Body Recomposition: Can Trained Individuals Build Muscle and Lose Fat at the Same Time?* Strength & Conditioning Journal, 2020.

---

## 本地开发、构建与离线单文件版

环境要求：Node.js `>= 20`

```bash
# 安装依赖
npm install

# 启动本地开发服务器
npm run dev

# 运行核心营养/训练/有氧/校准引擎单元测试
npm test

# 类型检查与标准 Web 构建（产物在 dist/）
npm run build

# 打包 100% 离线可双击打开的单文件 HTML（产物在 dist-standalone/）
npm run build:standalone

# 打包并顺便导出到当前用户的桌面（可选）
node scripts/build-standalone.mjs --copy-desktop
```

> **提示（非技术用户免安装获取离线版）**：无需配置环境，直接前往仓库的 [Releases 最新版本页面](https://github.com/vincent04122777-glitch/fit-blueprint/releases/latest)（或直达下载 [FitBlueprint-Offline.html](https://github.com/vincent04122777-glitch/fit-blueprint/releases/latest/download/FitBlueprint-Offline.html)），下载后双击即可在浏览器离线使用。

---

## English Overview

**FitBlueprint** is a zero-login, privacy-first, client-side fitness, nutrition, and workout planning web app built with React, TypeScript, and Tailwind CSS. All calculations and tracking logs stay strictly inside your browser's `localStorage`.

- **Live Demo**: https://vincent04122777-glitch.github.io/fit-blueprint/
- **Evidence-Based Engine**:
  - Graded NEAT multipliers & adaptive 7-day rolling-average TDEE calibration.
  - **2023 IOC REDs Safety Floor**: prevents unsafe extreme calorie deficits (enforces ≥ BMR and ≥ 30 kcal/kg FFM).
  - **2024 Adult Compendium Net METs + 28% Energy Compensation** (Careau & Pontzer 2021) for realistic cardio/alcohol calorie budgeting and monotonic sub-linear scaling for heavier individuals.
  - **Lean-Mass Anchored Protein & Flexible Meal Distribution** (3/4/5 meals or 16:8 IF, informed by Trommelen et al. 2023).
  - **Apple Health/Fitness Dark UI** with high-contrast `@media print` light fallback, 208-item authoritative Chinese/USDA food catalog, keyless **Open Food Facts** barcode lookup, kJ-to-kcal custom foods, and a daily macro diary.
  - **102 Bilingual Exercises, Smart Tier Classifier & Custom Workout Editor**: rule-based 6-tier metabolic inference, Pontzer 28% energy-compensation burn logs, optional TDEE sync (training days only), and built-in rest timer.
  - **v2 Backup & Backward Compatibility**: full client-side JSON export/import compatible with legacy `v1` backups, plus **one-click 1800px PNG plan card export** (iOS Canvas area guarded).

---

## 免责声明与开源协议

- **健康与医疗免责声明**：本工具仅用于运动科学普及、热量估算参考及个人训练饮食记录，**不构成医疗诊断、疾病治疗或临床营养处方**。孕产妇、未成年人、曾有进食障碍史以及患有痛风、糖尿病、肾脏或心血管基础疾病者，请务必在执业医师或临床营养师指导下使用并调整饮食与运动方案。
- **隐私说明**：所有数据仅保存在用户本机浏览器的 `localStorage` 中，不经过任何后端服务器，不收集或上传任何个人信息。
- **开源协议**：基于 [MIT License](LICENSE) 开源发布。
