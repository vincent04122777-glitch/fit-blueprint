import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  BookOpen,
  Bone,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  Search,
} from 'lucide-react';
import {
  ANATOMY_REFERENCE,
  CURATED_QA,
  THEORY_UPDATES,
} from '../data/knowledge';
import {
  ABSORB_OIL_DISH_WARNINGS,
  HIGH_FAT_MEAT_BLACKLIST,
  LOW_CAL_SNACKS,
  SUGAR_OIL_BLACKLIST,
  TAKEOUT_GUIDE,
} from '../engine/foods';

export const KnowledgeHub: React.FC = () => {
  const [subTab, setSubTab] = useState<'updates' | 'redblack' | 'qa' | 'anatomy'>('updates');
  const [updateCat, setUpdateCat] = useState<string>('全部');
  const [qaQuery, setQaQuery] = useState('');
  const [jointFilter, setJointFilter] = useState<string>('全部');

  const filteredUpdates = useMemo(
    () =>
      updateCat === '全部'
        ? THEORY_UPDATES
        : THEORY_UPDATES.filter((t) => t.category === updateCat),
    [updateCat]
  );

  const filteredQa = useMemo(() => {
    const q = qaQuery.trim().toLowerCase();
    if (!q) return CURATED_QA;
    return CURATED_QA.filter(
      (item) =>
        item.q.toLowerCase().includes(q) ||
        item.a.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [qaQuery]);

  const filteredAnatomy = useMemo(
    () =>
      jointFilter === '全部'
        ? ANATOMY_REFERENCE
        : ANATOMY_REFERENCE.filter((a) => a.joint === jointFilter),
    [jointFilter]
  );

  return (
    <div className="space-y-6">
      {/* 子选项卡切换 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-extrabold text-slate-900">科学循证科普与执行百科</h2>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
          {[
            { id: 'updates' as const, label: '12项健身迷思与循证辟谣', icon: FlaskConical },
            { id: 'redblack' as const, label: '食物红黑榜与避坑', icon: AlertOctagon },
            { id: 'qa' as const, label: '高频执行问答', icon: HelpCircle },
            { id: 'anatomy' as const, label: '健身解剖速查表', icon: Bone },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. 12项科学升级对照 */}
      {subTab === 'updates' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {['全部', '能量代谢', '营养餐次', '训练解剖'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setUpdateCat(cat)}
                className={`rounded-full border px-3.5 py-1 text-xs font-bold transition cursor-pointer ${
                  updateCat === cat
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {filteredUpdates.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                      #{item.id} · {item.category}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">{item.title}</h3>

                  <div className="mt-3 space-y-2.5 text-xs leading-relaxed">
                    <div className="rounded-xl bg-rose-50/70 p-3 text-rose-950">
                      <strong className="text-rose-800">传统常见做法 / 误区：</strong>
                      {item.commonMyth}
                    </div>
                    <div className="rounded-xl bg-amber-50/70 p-3 text-amber-950">
                      <strong className="text-amber-800">局限与潜在问题：</strong>
                      {item.issueReason}
                    </div>
                    <div className="rounded-xl bg-indigo-50/70 p-3 text-indigo-950">
                      <strong className="text-indigo-800">2023–2026 循证依据：</strong>
                      {item.newEvidence}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-950">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    <strong>本网站已落地：</strong>
                    {item.appImplementation}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. 饮食红黑榜与避坑清单 */}
      {subTab === 'redblack' && (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm">
            <h3 className="text-base font-extrabold text-rose-800">🚫 高脂肉黑名单（非纯瘦肉）</h3>
            <p className="mt-1 text-xs text-slate-500">
              脂肪率通常在 10%–35%，外食减脂首要避开以下肉类，勿误当高蛋白瘦肉吃：
            </p>
            <ul className="mt-3 space-y-2 text-sm text-slate-800">
              {HIGH_FAT_MEAT_BLACKLIST.map((x) => (
                <li key={x} className="rounded-lg bg-rose-50/70 px-3 py-2 text-xs font-medium">
                  {x}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
            <h3 className="text-base font-extrabold text-amber-800">🚫 糖油混合物 &amp; 极吸油菜肴</h3>
            <p className="mt-1 text-xs text-slate-500">
              面粉+油脂或海绵结构极易吸油，几口即可耗光半天甚至全天脂肪预算：
            </p>
            <ul className="mt-3 space-y-2 text-xs text-slate-800">
              {SUGAR_OIL_BLACKLIST.map((x) => (
                <li key={x} className="rounded-lg bg-amber-50/70 px-3 py-2 font-medium">
                  {x}
                </li>
              ))}
              {ABSORB_OIL_DISH_WARNINGS.map((d) => (
                <li key={d.name} className="rounded-lg border border-amber-200 bg-white px-3 py-2">
                  <div className="font-bold text-amber-900">{d.name}</div>
                  <div className="text-slate-600">{d.reason}</div>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
            <h3 className="text-base font-extrabold text-emerald-800">✅ 外卖优选与解馋低卡零食</h3>
            <div className="mt-3 space-y-3 text-xs">
              <div>
                <div className="font-bold text-slate-800">好外卖搜索关键词：</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {TAKEOUT_GUIDE.goodKeywords.map((k) => (
                    <span
                      key={k}
                      className="rounded-full bg-emerald-100 px-2.5 py-1 font-semibold text-emerald-900"
                    >
                      {k}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <div className="font-bold text-slate-800">低热量填肚子零食：</div>
                <ul className="mt-1.5 space-y-1.5 text-slate-700">
                  {LOW_CAL_SNACKS.map((s) => (
                    <li key={s}>• {s}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-base font-extrabold text-slate-900">⚠️ 外卖避雷区</h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-700">
              {TAKEOUT_GUIDE.badTrap.map((b) => (
                <li key={b} className="rounded-lg bg-slate-50 p-3">
                  {b}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* 3. 高频 Q&A */}
      {subTab === 'qa' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={qaQuery}
              onChange={(e) => setQaQuery(e.target.value)}
              placeholder="搜索常见问题：例如 称重 / 外卖 / 肌酸 / 体脂秤 / 放纵餐..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="space-y-3">
            {filteredQa.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    {item.category}
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900">{item.q}</h3>
                </div>
                <p className="text-xs leading-relaxed text-slate-700">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. 基础健身解剖动作速查 */}
      {subTab === 'anatomy' && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                基础健身解剖：关节活动与对应肌肉速查
              </h3>
              <p className="text-xs text-slate-500">
                看懂每个训练动作在驱动哪块肌肉、哪个关节活动，训练事半功倍
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['全部', '肩关节', '肘关节', '肩胛骨', '髋关节', '膝关节', '踝关节'].map((j) => (
                <button
                  key={j}
                  type="button"
                  onClick={() => setJointFilter(j)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    jointFilter === j
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {j}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="whitespace-nowrap px-3 py-2.5 font-bold">关节</th>
                  <th className="px-3 py-2.5 font-bold">解剖活动</th>
                  <th className="px-3 py-2.5 font-bold">大白话动作方向</th>
                  <th className="px-3 py-2.5 font-bold">主力参与肌肉</th>
                  <th className="px-3 py-2.5 font-bold">常见代表动作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAnatomy.map((row) => (
                  <tr key={row.motion} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-3 py-3 font-bold text-indigo-700">{row.joint}</td>
                    <td className="px-3 py-3 font-bold text-slate-900">{row.motion}</td>
                    <td className="px-3 py-3 text-slate-600">{row.plainDesc}</td>
                    <td className="px-3 py-3 font-medium text-emerald-800">{row.muscles}</td>
                    <td className="px-3 py-3 text-slate-700">{row.sampleExercises}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
