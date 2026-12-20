import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Ban,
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
import { stripDecorativeEmoji } from '../utils/uiText';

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
    <div className="space-y-8">
      {/* 顶部大标题 + Apple Segmented Control 子选项卡 */}
      <section className="flex flex-wrap items-end justify-between gap-4 pt-1">
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-5 w-5 text-[var(--accent-primary)]" strokeWidth={1.75} aria-hidden="true" />
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-[28px]">
              科学循证科普与执行百科
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              2023–2026 运动营养指南辟谣、食物红黑榜、高频问答与肌肉关节解剖速查
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl bg-[var(--bg-surface)] p-1">
          {[
            { id: 'updates' as const, label: '12 项迷思辟谣', icon: FlaskConical },
            { id: 'redblack' as const, label: '红黑榜避坑', icon: AlertOctagon },
            { id: 'qa' as const, label: '高频问答', icon: HelpCircle },
            { id: 'anatomy' as const, label: '解剖速查', icon: Bone },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                aria-pressed={active}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs transition-[background-color,color] duration-150 ease-[var(--ease-apple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
                    : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 1. 12 项科学升级对照：无外框 #1C1C1E + 缩进 Hairline */}
      {subTab === 'updates' && (
        <div className="space-y-5">
          <div className="inline-flex flex-wrap gap-1 rounded-xl bg-[var(--bg-surface)] p-1">
            {['全部', '能量代谢', '营养餐次', '训练解剖'].map((cat) => {
              const active = updateCat === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setUpdateCat(cat)}
                  aria-pressed={active}
                  className={`min-h-[34px] rounded-[9px] px-3.5 py-1 text-xs transition-[background-color,color] duration-150 ease-[var(--ease-apple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
                      : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {filteredUpdates.map((item) => (
              <article
                key={item.id}
                className="apple-surface-card flex flex-col justify-between overflow-hidden rounded-2xl bg-[var(--bg-surface)]"
              >
                <div className="p-5 pb-0">
                  <div className="mb-2 text-xs font-medium tabular-nums text-[var(--macro-protein)]">
                    #{String(item.id).padStart(2, '0')} · {item.category}
                  </div>
                  <h3 className="text-base font-semibold leading-snug text-[var(--text-primary)]">
                    {item.title}
                  </h3>

                  <div className="mt-4 text-[13px] leading-relaxed">
                    <div className="py-3">
                      <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-[var(--macro-fat)]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--macro-fat)]" aria-hidden="true" />
                        <span>传统常见做法 / 误区</span>
                      </div>
                      <p className="pl-3.5 text-[var(--text-secondary)]">{item.commonMyth}</p>
                    </div>

                    <div className="ml-3.5 h-px bg-[var(--separator)]" aria-hidden="true" />

                    <div className="py-3">
                      <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-[var(--status-warn)]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-warn)]" aria-hidden="true" />
                        <span>局限与潜在问题</span>
                      </div>
                      <p className="pl-3.5 text-[var(--text-secondary)]">{item.issueReason}</p>
                    </div>

                    <div className="ml-3.5 h-px bg-[var(--separator)]" aria-hidden="true" />

                    <div className="py-3">
                      <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-[var(--macro-protein)]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--macro-protein)]" aria-hidden="true" />
                        <span>2023–2026 循证依据</span>
                      </div>
                      <p className="pl-3.5 text-[var(--text-secondary)]">{item.newEvidence}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 border-t border-[var(--separator)] bg-[var(--bg-elevated)]/60 px-5 py-3.5 text-[13px] leading-relaxed text-[var(--text-primary)]">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-semibold text-[var(--accent-primary)]">本网站已落地：</strong>
                    {stripDecorativeEmoji(item.appImplementation)}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* 2. 饮食红黑榜与避坑清单（无外框、无 2px 顶条、零 Emoji） */}
      {subTab === 'redblack' && (
        <div className="grid gap-5 md:grid-cols-2">
          <section className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] p-5">
            <div className="flex items-center gap-2">
              <Ban className="h-4 w-4 shrink-0 text-[var(--macro-fat)]" strokeWidth={1.75} aria-hidden="true" />
              <h3 className="text-base font-semibold text-[var(--text-primary)]">高脂肉黑名单（非纯瘦肉）</h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              脂肪率通常在 10%–35%，外食减脂首要避开以下肉类，勿误当高蛋白瘦肉吃：
            </p>
            <ul className="mt-4 divide-y divide-[var(--separator)] text-[13px] text-[var(--text-primary)]">
              {HIGH_FAT_MEAT_BLACKLIST.map((x) => (
                <li key={x} className="py-2.5 last:pb-0">
                  {x}
                </li>
              ))}
            </ul>
          </section>

          <section className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] p-5">
            <div className="flex items-center gap-2">
              <Ban className="h-4 w-4 shrink-0 text-[var(--status-warn)]" strokeWidth={1.75} aria-hidden="true" />
              <h3 className="text-base font-semibold text-[var(--text-primary)]">糖油混合物 &amp; 极吸油菜肴</h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              面粉 + 油脂或海绵结构极易吸油，几口即可耗光半天甚至全天脂肪预算：
            </p>
            <ul className="mt-4 divide-y divide-[var(--separator)] text-[13px]">
              {SUGAR_OIL_BLACKLIST.map((x) => (
                <li key={x} className="py-2.5 text-[var(--text-primary)]">
                  {x}
                </li>
              ))}
              {ABSORB_OIL_DISH_WARNINGS.map((d) => (
                <li key={d.name} className="py-2.5 last:pb-0">
                  <div className="font-semibold text-[var(--status-warn)]">{d.name}</div>
                  <div className="mt-0.5 text-xs text-[var(--text-secondary)]">{d.reason}</div>
                </li>
              ))}
            </ul>
          </section>

          <section className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] p-5">
            <div className="flex items-center gap-2">
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <h3 className="text-base font-semibold text-[var(--text-primary)]">外卖优选与解馋低卡零食</h3>
            </div>
            <div className="mt-4 space-y-4 text-xs">
              <div>
                <div className="font-semibold text-[var(--text-secondary)]">好外卖搜索关键词</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TAKEOUT_GUIDE.goodKeywords.map((k) => (
                    <span
                      key={k}
                      className="rounded-lg bg-[var(--accent-tint)] px-2.5 py-1 text-xs font-medium text-[var(--accent-primary)]"
                    >
                      {k}
                    </span>
                  ))}
                </div>
              </div>
              <div className="border-t border-[var(--separator)] pt-3.5">
                <div className="font-semibold text-[var(--text-secondary)]">低热量填肚子零食</div>
                <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-[var(--text-primary)]">
                  {LOW_CAL_SNACKS.map((s) => (
                    <li key={s} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" aria-hidden="true" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] p-5">
            <div className="flex items-center gap-2">
              <AlertTriangle
                className="h-4 w-4 shrink-0 text-[var(--status-warn)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <h3 className="text-base font-semibold text-[var(--text-primary)]">外卖避雷区</h3>
            </div>
            <ul className="mt-4 divide-y divide-[var(--separator)] text-[13px] leading-relaxed text-[var(--text-secondary)]">
              {TAKEOUT_GUIDE.badTrap.map((b) => (
                <li key={b} className="py-3 first:pt-0 last:pb-0">
                  {b}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* 3. 高频 Q&A */}
      {subTab === 'qa' && (
        <div className="space-y-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="搜索常见问题"
              value={qaQuery}
              onChange={(e) => setQaQuery(e.target.value)}
              placeholder="搜索常见问题：例如 称重 / 外卖 / 肌酸 / 体脂秤 / 放纵餐…"
              className="w-full min-h-[46px] rounded-2xl bg-[var(--bg-surface)] py-3 pr-4 pl-11 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60"
            />
          </div>

          {filteredQa.length === 0 ? (
            <div className="rounded-2xl bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
              未找到匹配“{qaQuery}”的问答，请尝试清空或换个关键词。
            </div>
          ) : (
            <div className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] px-5 py-1">
              {filteredQa.map((item, idx) => (
                <React.Fragment key={item.id}>
                  {idx > 0 && <div className="h-px bg-[var(--separator)]" aria-hidden="true" />}
                  <article className="py-4">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[var(--accent-tint)] px-2 py-0.5 text-xs font-medium text-[var(--accent-primary)]">
                        {item.category}
                      </span>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{item.q}</h3>
                    </div>
                    <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">{item.a}</p>
                  </article>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. 基础健身解剖动作速查 */}
      {subTab === 'anatomy' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                基础健身解剖：关节活动与对应肌肉速查
              </h3>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                看懂每个训练动作在驱动哪块肌肉、哪个关节活动，训练事半功倍
              </p>
            </div>
            <div className="inline-flex flex-wrap gap-1 rounded-xl bg-[var(--bg-surface)] p-1">
              {['全部', '肩关节', '肘关节', '肩胛骨', '髋关节', '膝关节', '踝关节'].map((j) => {
                const active = jointFilter === j;
                return (
                  <button
                    key={j}
                    type="button"
                    onClick={() => setJointFilter(j)}
                    aria-pressed={active}
                    className={`min-h-[34px] rounded-[9px] px-3 py-1 text-xs transition-[background-color,color] duration-150 ease-[var(--ease-apple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer ${
                      active
                        ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
                        : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {j}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="apple-surface-card overflow-x-auto rounded-2xl bg-[var(--bg-surface)]">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--separator)] bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)]">
                  <th className="whitespace-nowrap px-4 py-3.5 font-semibold">关节</th>
                  <th className="px-4 py-3.5 font-semibold">解剖活动</th>
                  <th className="px-4 py-3.5 font-semibold">大白话动作方向</th>
                  <th className="px-4 py-3.5 font-semibold">主力参与肌肉</th>
                  <th className="px-4 py-3.5 font-semibold">常见代表动作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--separator)]">
                {filteredAnatomy.map((row) => (
                  <tr key={row.motion} className="transition-colors duration-150 hover:bg-[var(--bg-elevated)]/45">
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-[var(--macro-protein)]">
                      {row.joint}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[var(--text-primary)]">{row.motion}</td>
                    <td className="px-4 py-3.5 text-[var(--text-secondary)]">{row.plainDesc}</td>
                    <td className="px-4 py-3.5 font-medium text-[var(--accent-primary)]">{row.muscles}</td>
                    <td className="px-4 py-3.5 text-[var(--text-secondary)]">{row.sampleExercises}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
