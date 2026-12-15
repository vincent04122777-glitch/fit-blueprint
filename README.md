# FitBlueprint · 全人群科学健身减脂执行引擎

一款**零登录、纯前端本地运行**的循证运动营养与抗阻训练规划台。支持从普通久坐上班族、微胖“泡芙人”到高体重大基数人群的个性化方案生成，并提供中国本土饮食克重实时换算、2024 升级版有氧能量代偿模型、自适应训练分化与 2 周体重移动均线校准。

---

## 核心功能模块

1. **全人群 60 秒智能评估与预设模板**
   - 内置 **3 套典型人群预设**（74kg 久坐上班族减脂 / 52kg 女性泡芙人身体重组 / 98kg 大体重高尿酸无力训减脂），点击即刻体验全站联动计算。
   - 支持性别、年龄、身高、体重、可选腰围（计算腰高比 WHtR 与估算体脂率）、日常步数分级（NEAT）、作息训练时段、餐次习惯（3 餐 / 4 餐 / 5 餐 / 16+8）以及代谢健康标签（普通 / 控糖胰岛素抵抗 / 高尿酸痛风）。
2. **代谢安全看板与一页纸打印**
   - 透明拆解 **BMR → 分级 NEAT → 力训消耗 → 扣除能量代偿后的真实净有氧**。
   - 内置 **REDs（相对能量不足）安全底线锁**（不低于 BMR 及 `30 kcal/kg FFM`），防止小体重女性因算错缺口引发内分泌紊乱。
   - 支持一键打印 A4 一页纸个人执行蓝图。
3. **可执行中国本土食谱与随身换算器**
   - 根据各餐碳蛋目标克数，自由勾选米饭、燕麦麸皮、蒸红薯、甜玉米、全麦意面、瘦肉、鸡蛋、纯牛奶、乳清蛋白粉、北豆腐等本土常见食物，自动计算**生重/熟重精确克数**，带饱腹感、GI 与嘌呤评级。
   - 配套**免称炒菜油实用指南**、**水果置换主食计算器**、**酒水/奶茶真实净有氧对冲器**与外卖避坑清单。
4. **自适应训练计划与 2024 有氧计算器**
   - **0–6 天全覆盖分化**：1–2 天忙碌人群 **MED 最小有效剂量全身**、3 天全身高频（或经典推拉腿切换）、4 天黄金上下肢 2 频分化、5–6 天上下+推拉腿，同步支持**健身房 / 居家哑铃弹力带**。
   - 每个动作附带目标肌群、关节活动解剖、**RIR 留余力建议**、拉伸位优选标记、**一键等价动作替换**与内置**组间休息倒计时器**。
   - **2024 Adult Compendium 有氧引擎**：采用 `Net MET (MET - 1)` 避免静息重复计算、75kg 以上单调递增亚线性功率修正，并引入 **28% 能量代偿**折算，支持一键同步至总能量预算。
5. **体重/腰围打卡与 2 周自适应调参**
   - 原生 SVG 绘制每日散点 + **7 日移动平均线**，过滤水分与肠道食糜导致的单日波动焦虑。
   - 内置 **10 项执行盲点自查清单** 与 2 周平台期诊断引擎，排除执行误差后再建议精准的热量微调（±150 kcal）或步数增量。
6. **循证科普百科与解剖速查**
   - 收录 **12 项传统健身误区与现代循证对照**、饮食红黑榜、高频问题搜索及按关节筛选的健身解剖动作表。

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

## 本地开发与构建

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

---

## 部署到 GitHub Pages

本项目已内置 [deploy.yml](.github/workflows/deploy.yml) 工作流：

1. 将代码推送到 GitHub 仓库的 `main` 分支；
2. 在仓库 `Settings → Pages` 中将 **Source** 设置为 `GitHub Actions`；
3. Action 会自动运行单元测试、构建静态站点并发布上线，同时在 Workflow Artifacts 中附带一份可直接下载离线使用的单文件 HTML。

---

## 免责声明与开源协议

- **健康与医疗免责声明**：本工具仅用于运动科学普及、热量估算参考及个人训练饮食记录，**不构成医疗诊断、疾病治疗或临床营养处方**。孕产妇、未成年人、曾有进食障碍史以及患有痛风、糖尿病、肾脏或心血管基础疾病者，请务必在执业医师或临床营养师指导下使用并调整饮食与运动方案。
- **隐私说明**：所有数据仅保存在用户本机浏览器的 `localStorage` 中，不经过任何后端服务器，不收集或上传任何个人信息。
- **开源协议**：基于 [MIT License](LICENSE) 开源发布。
