import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Barcode,
  Check,
  Database,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  FOOD_CATEGORY_LABELS,
  getFoodMealSwapRoles,
  searchFoodCatalog,
} from '../data/foodCatalog';
import {
  BarcodeLookupResult,
  CustomFoodItem,
  FoodBasis,
  FoodCatalogItem,
  FoodCategory,
  FoodSourceTag,
  PurineLevel,
} from '../engine/types';
import {
  buildExternalNutritionSearchUrl,
  isValidBarcode,
  lookupOpenFoodFactsBarcode,
  normalizeBarcode,
} from '../utils/openFoodFacts';
import { getPurineMeta } from '../utils/uiText';
import { AppleSelect } from './AppleSelect';

interface FoodLibraryModalProps {
  allFoods: FoodCatalogItem[];
  customFoods: CustomFoodItem[];
  prefillBarcode?: string;
  onConsumePrefillBarcode?: () => void;
  onSaveCustomFood: (food: CustomFoodItem) => void;
  onDeleteCustomFood: (id: string) => void;
  onQuickAddToDiary: (food: FoodCatalogItem) => void;
  onNotify: (msg: string) => void;
}

const CATEGORY_ENTRIES = Object.entries(FOOD_CATEGORY_LABELS) as [FoodCategory, string][];

const KCAL_SOURCE_LABEL: Record<'kcal_100g' | 'kj_converted' | 'atwater_estimated', string> = {
  kcal_100g: '直取 energy-kcal_100g',
  kj_converted: '由 energy-kj_100g ÷ 4.184 换算',
  atwater_estimated: '按 4-4-9 Atwater 系数估算',
};

export const FoodLibraryModal: React.FC<FoodLibraryModalProps> = ({
  allFoods,
  customFoods,
  prefillBarcode,
  onConsumePrefillBarcode,
  onSaveCustomFood,
  onDeleteCustomFood,
  onQuickAddToDiary,
  onNotify,
}) => {
  const uid = useId();
  const formRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // 条码查询状态
  const [barcodeInput, setBarcodeInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [lookupResult, setLookupResult] = useState<BarcodeLookupResult | null>(null);

  // 自定义食物表单状态
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [aliasesText, setAliasesText] = useState('');
  const [category, setCategory] = useState<FoodCategory>('takeout_combo');
  const [basis, setBasis] = useState<FoodBasis>('per100g');
  const [unitLabel, setUnitLabel] = useState('份');
  const [unitGrams, setUnitGrams] = useState('100');
  const [stateLabel, setStateLabel] = useState<FoodCatalogItem['stateLabel']>('即食');
  const [purineLevel, setPurineLevel] = useState<PurineLevel>('low');
  const [carbsStr, setCarbsStr] = useState('');
  const [proteinStr, setProteinStr] = useState('');
  const [fatStr, setFatStr] = useState('');
  const [energyUnit, setEnergyUnit] = useState<'kcal' | 'kj'>('kcal');
  const [energyStr, setEnergyStr] = useState('');
  const [formBarcode, setFormBarcode] = useState('');
  const [sourceTag, setSourceTag] = useState<FoodSourceTag>('用户自定义');
  const [crowdsourceBanner, setCrowdsourceBanner] = useState(false);
  const [formError, setFormError] = useState('');

  // 食物库浏览状态
  const [browseQuery, setBrowseQuery] = useState('');
  const [browseCat, setBrowseCat] = useState<FoodCategory | 'all'>('all');
  const [visibleCount, setVisibleCount] = useState(40);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = window.setTimeout(() => setCooldownSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [cooldownSec]);

  useEffect(() => {
    if (prefillBarcode) {
      setBarcodeInput(prefillBarcode);
      setFormBarcode(normalizeBarcode(prefillBarcode));
      onConsumePrefillBarcode?.();
    }
  }, [prefillBarcode, onConsumePrefillBarcode]);

  const parseNonNeg = (raw: string): number => {
    const n = Number(raw.trim());
    if (!Number.isFinite(n) || n < 0) return 0;
    return n;
  };

  const previewMacros = useMemo(() => {
    const carbs = Math.round(parseNonNeg(carbsStr) * 10) / 10;
    const protein = Math.round(parseNonNeg(proteinStr) * 10) / 10;
    const fat = Math.round(parseNonNeg(fatStr) * 10) / 10;
    const atwater = Math.round(carbs * 4 + protein * 4 + fat * 9);
    const hasEnergyInput = energyStr.trim() !== '' && Number.isFinite(Number(energyStr.trim()));
    const rawEnergy = hasEnergyInput ? Math.max(0, Number(energyStr.trim())) : 0;
    const kcal = hasEnergyInput
      ? Math.round(energyUnit === 'kj' ? rawEnergy / 4.184 : rawEnergy)
      : atwater;

    const tempFood: FoodCatalogItem = {
      id: '__preview__',
      name: name.trim() || '预览',
      aliases: [],
      category,
      basis,
      unitLabel: basis === 'perUnit' ? unitLabel.trim() || '份' : '100g',
      unitGrams: basis === 'perUnit' ? Math.max(1, parseNonNeg(unitGrams) || 100) : undefined,
      kcal,
      carbs,
      protein,
      fat,
      stateLabel,
      satiety: '中',
      gi: '中',
      purineLevel,
      insulinFriendly: category === 'protein' || category === 'dairy_egg_soy',
      sourceTag,
    };
    const roles = getFoodMealSwapRoles(tempFood);
    return { carbs, protein, fat, kcal, atwater, usedAutoAtwater: !hasEnergyInput, roles };
  }, [
    carbsStr,
    proteinStr,
    fatStr,
    energyStr,
    energyUnit,
    category,
    basis,
    unitLabel,
    unitGrams,
    stateLabel,
    purineLevel,
    sourceTag,
    name,
  ]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setAliasesText('');
    setCategory('takeout_combo');
    setBasis('per100g');
    setUnitLabel('份');
    setUnitGrams('100');
    setStateLabel('即食');
    setPurineLevel('low');
    setCarbsStr('');
    setProteinStr('');
    setFatStr('');
    setEnergyUnit('kcal');
    setEnergyStr('');
    setFormBarcode('');
    setSourceTag('用户自定义');
    setCrowdsourceBanner(false);
    setFormError('');
  };

  const handleBarcodeLookup = async () => {
    const clean = normalizeBarcode(barcodeInput);
    if (!isValidBarcode(clean)) {
      setLookupResult({
        status: 'error',
        barcode: clean,
        message: '请输入 8、12、13 或 14 位纯数字商品条码。',
      });
      return;
    }
    if (lookupLoading || cooldownSec > 0) return;

    setLookupLoading(true);
    setCooldownSec(2);
    try {
      const res = await lookupOpenFoodFactsBarcode(clean);
      setLookupResult(res);
      if (res.status === 'found') {
        setEditingId(null);
        setName(res.brand ? `${res.brand} ${res.name}`.slice(0, 60) : res.name);
        setAliasesText(res.brand ? res.brand : '');
        setBasis('per100g');
        setUnitGrams(res.servingQuantity ? String(res.servingQuantity) : '100');
        setCarbsStr(String(res.carbs));
        setProteinStr(String(res.protein));
        setFatStr(String(res.fat));
        setEnergyUnit('kcal');
        setEnergyStr(String(res.kcal));
        setFormBarcode(res.barcode);
        setSourceTag('Open Food Facts 众包核对');
        setCrowdsourceBanner(true);
        setFormError('');
        // 依据营养占比给一个合理默认分类，仍可随时修改
        if (res.protein >= 10 && res.protein > res.fat && res.protein >= res.carbs) {
          setCategory('protein');
        } else if (res.carbs >= 15 && res.carbs * 4 >= Math.max(res.kcal, 1) * 0.45) {
          setCategory('staple_carb');
        } else if (res.fat >= 20 && res.fat > res.carbs && res.fat > res.protein) {
          setCategory('fat_nut');
        } else {
          setCategory('takeout_combo');
        }
        window.setTimeout(() => {
          formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      }
    } finally {
      setLookupLoading(false);
    }
  };

  const handleJumpManualWithBarcode = () => {
    setFormBarcode(normalizeBarcode(barcodeInput));
    setSourceTag('用户自定义');
    setCrowdsourceBanner(false);
    setEditingId(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => nameInputRef.current?.focus(), 200);
  };

  const handleEditCustom = (item: CustomFoodItem) => {
    setEditingId(item.id);
    setName(item.name);
    setAliasesText(item.aliases.join('、'));
    setCategory(item.category);
    setBasis(item.basis);
    setUnitLabel(item.unitLabel);
    setUnitGrams(item.unitGrams ? String(item.unitGrams) : '100');
    setStateLabel(item.stateLabel);
    setPurineLevel(item.purineLevel);
    setCarbsStr(String(item.carbs));
    setProteinStr(String(item.protein));
    setFatStr(String(item.fat));
    setEnergyUnit('kcal');
    setEnergyStr(String(item.kcal));
    setFormBarcode(item.barcode || '');
    setSourceTag(item.sourceTag);
    setCrowdsourceBanner(false);
    setFormError('');
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setFormError('请填写食物名称后再保存。');
      return;
    }
    const cleanUnitGrams =
      basis === 'perUnit' ? Math.max(1, Math.min(2000, parseNonNeg(unitGrams) || 100)) : undefined;

    const now = new Date().toISOString();
    const aliases = aliasesText
      .split(/[,，、;\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    const record: CustomFoodItem = {
      id: editingId || `custom_food_${Date.now()}`,
      name: cleanName.slice(0, 60),
      aliases,
      category,
      basis,
      unitLabel: basis === 'perUnit' ? (unitLabel.trim() || '份').slice(0, 24) : '100g',
      unitGrams: cleanUnitGrams,
      kcal: previewMacros.kcal,
      carbs: previewMacros.carbs,
      protein: previewMacros.protein,
      fat: previewMacros.fat,
      stateLabel,
      satiety: previewMacros.protein >= 15 ? '高' : '中',
      gi: category === 'protein' || category === 'dairy_egg_soy' ? '低' : '中',
      purineLevel,
      insulinFriendly: category === 'protein' || category === 'dairy_egg_soy' || category === 'veg_fruit',
      sourceTag,
      isApprox: sourceTag === 'Open Food Facts 众包核对' ? true : undefined,
      rawCookNote: formBarcode ? `条码 ${formBarcode}` : '用户自定义录入',
      barcode: isValidBarcode(formBarcode) ? normalizeBarcode(formBarcode) : undefined,
      isCustom: true,
      createdAt: editingId
        ? customFoods.find((x) => x.id === editingId)?.createdAt || now
        : now,
      updatedAt: now,
    };

    onSaveCustomFood(record);
    onNotify(editingId ? `已更新自定义食物：${record.name}` : `已保存自定义食物：${record.name}`);
    resetForm();
  };

  const browseResults = useMemo(() => {
    return searchFoodCatalog(browseQuery, allFoods, browseCat);
  }, [browseQuery, allFoods, browseCat]);

  const externalUrl = buildExternalNutritionSearchUrl(
    barcodeInput.trim() || name.trim() || '食品'
  );

  return (
    <div className="space-y-8">
      {/* 1. Open Food Facts 免 Key 条码直连查询 */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
            条码直连查询（Open Food Facts）
          </h3>
          <span className="text-xs text-[var(--text-secondary)]">
            免 Key 公共接口 · 7s 超时与本地缓存 · 查到后需核对再保存
          </span>
        </div>

        <div className="apple-surface-card rounded-2xl bg-[var(--bg-surface)] p-5">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Barcode
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id={`${uid}-barcode`}
                type="text"
                inputMode="numeric"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleBarcodeLookup();
                  }
                }}
                placeholder="输入 8 / 12 / 13 / 14 位商品条码（如 3017620422003）"
                aria-label="预包装食品条码"
                className="min-h-[44px] w-full rounded-xl bg-[var(--bg-elevated)] py-2.5 pr-3.5 pl-10 text-sm tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleBarcodeLookup()}
              disabled={lookupLoading || cooldownSec > 0}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-xs font-semibold text-[#031A09] transition-[background-color,opacity] duration-150 hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer"
            >
              {lookupLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
                  <span>查询中…</span>
                </>
              ) : cooldownSec > 0 ? (
                <span className="tabular-nums">请稍候 ({cooldownSec}s)</span>
              ) : (
                <>
                  <Search className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>在线查询</span>
                </>
              )}
            </button>
          </div>

          {lookupResult && lookupResult.status === 'found' && (
            <div className="mt-4 flex flex-wrap items-start justify-between gap-3 rounded-xl bg-[var(--accent-tint)] p-3.5 text-xs leading-relaxed">
              <div className="space-y-1 text-[var(--text-primary)]">
                <div className="flex flex-wrap items-center gap-2 font-semibold text-[var(--accent-primary)]">
                  <Check className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>已命中并回填至下方表单（{lookupResult.fromCache ? '本地缓存' : '在线实时'}）</span>
                </div>
                <div>
                  {lookupResult.brand ? `${lookupResult.brand} · ` : ''}
                  {lookupResult.name}（每 100g：{lookupResult.kcal} kcal / {lookupResult.carbs}C /{' '}
                  {lookupResult.protein}P / {lookupResult.fat}F）
                </div>
                <div className="text-[var(--text-secondary)]">
                  热量来源：{KCAL_SOURCE_LABEL[lookupResult.kcalSource]} · 众包数据，请核对包装营养表后手动保存
                </div>
              </div>
            </div>
          )}

          {lookupResult && lookupResult.status !== 'found' && (
            <div className="mt-4 space-y-3 rounded-xl bg-[var(--status-warn-tint)] p-3.5 text-xs leading-relaxed">
              <div className="flex items-start gap-2 text-[var(--text-primary)]">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warn)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{lookupResult.message}</span>
              </div>
              <div className="flex flex-wrap gap-2 pl-6">
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[var(--bg-elevated)] px-3 py-1.5 font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-active)]"
                >
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>去外部检索营养表</span>
                </a>
                <button
                  type="button"
                  onClick={handleJumpManualWithBarcode}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[var(--bg-elevated)] px-3 py-1.5 font-medium text-[var(--accent-primary)] transition-colors hover:bg-[var(--bg-active)] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>切至下方手动录入（预填条码）</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. 新建 / 编辑自定义食物表单 */}
      <section ref={formRef} className="space-y-3 scroll-mt-32">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
            {editingId ? '编辑自定义食物' : '新建自定义食物（支持 kJ 自动换算）'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              取消编辑
            </button>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="apple-surface-card space-y-5 rounded-2xl bg-[var(--bg-surface)] p-5"
        >
          {crowdsourceBanner && (
            <div className="flex items-start gap-2 rounded-xl bg-[var(--status-warn-tint)] px-3.5 py-2.5 text-xs text-[var(--text-primary)]">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warn)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>
                众包数据 · 请核对包装营养表后保存。如包装仅标注千焦（kJ），可切换下方热量单位直接输入 kJ。
              </span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-2">
              <label
                htmlFor={`${uid}-name`}
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                食物名称 *
              </label>
              <input
                ref={nameInputRef}
                id={`${uid}-name`}
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="例如：某品牌无糖蛋白酸奶 / 自制卤牛腱"
                className="min-h-[42px] w-full rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60"
              />
            </div>

            <div>
              <label
                htmlFor={`${uid}-category`}
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                分类
              </label>
              <AppleSelect
                id={`${uid}-category`}
                value={category}
                onChange={(e) => setCategory(e.target.value as FoodCategory)}
                className="min-h-[42px]"
              >
                {CATEGORY_ENTRIES.map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </AppleSelect>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                基准计量单位
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
                <button
                  type="button"
                  onClick={() => setBasis('per100g')}
                  aria-pressed={basis === 'per100g'}
                  className={`min-h-[34px] rounded-[9px] text-xs transition-colors cursor-pointer ${
                    basis === 'per100g'
                      ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  每 100g / 100ml
                </button>
                <button
                  type="button"
                  onClick={() => setBasis('perUnit')}
                  aria-pressed={basis === 'perUnit'}
                  className={`min-h-[34px] rounded-[9px] text-xs transition-colors cursor-pointer ${
                    basis === 'perUnit'
                      ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  每份 / 个 / 瓶
                </button>
              </div>
            </div>

            {basis === 'perUnit' && (
              <>
                <div>
                  <label
                    htmlFor={`${uid}-unitlabel`}
                    className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    单位名称
                  </label>
                  <input
                    id={`${uid}-unitlabel`}
                    type="text"
                    value={unitLabel}
                    onChange={(e) => setUnitLabel(e.target.value)}
                    placeholder="个 / 瓶 / 份"
                    className="min-h-[42px] w-full rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`${uid}-unitgrams`}
                    className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    单份克重 (g)
                  </label>
                  <input
                    id={`${uid}-unitgrams`}
                    type="number"
                    min="1"
                    step="any"
                    value={unitGrams}
                    onChange={(e) => setUnitGrams(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2 text-sm tabular-nums text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60"
                  />
                </div>
              </>
            )}

            <div>
              <label
                htmlFor={`${uid}-state`}
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                状态说明
              </label>
              <AppleSelect
                id={`${uid}-state`}
                value={stateLabel}
                onChange={(e) => setStateLabel(e.target.value as FoodCatalogItem['stateLabel'])}
                className="min-h-[42px]"
              >
                {(['生重', '熟重', '干重', '即食', '液体'] as const).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </AppleSelect>
            </div>

            <div>
              <label
                htmlFor={`${uid}-purine`}
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                嘌呤等级
              </label>
              <AppleSelect
                id={`${uid}-purine`}
                value={purineLevel}
                onChange={(e) => setPurineLevel(e.target.value as PurineLevel)}
                className="min-h-[42px]"
              >
                <option value="low">低嘌呤</option>
                <option value="moderate">中高嘌呤</option>
                <option value="high">高嘌呤</option>
              </AppleSelect>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor={`${uid}-carbs`}
                className="mb-1.5 block text-xs font-medium text-[var(--macro-carb)]"
              >
                碳水化合物 (g)
              </label>
              <input
                id={`${uid}-carbs`}
                type="number"
                min="0"
                step="0.1"
                value={carbsStr}
                onChange={(e) => setCarbsStr(e.target.value)}
                placeholder="0"
                className="min-h-[42px] w-full rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2 text-sm tabular-nums text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--macro-carb)]/60"
              />
            </div>

            <div>
              <label
                htmlFor={`${uid}-protein`}
                className="mb-1.5 block text-xs font-medium text-[var(--macro-protein)]"
              >
                蛋白质 (g)
              </label>
              <input
                id={`${uid}-protein`}
                type="number"
                min="0"
                step="0.1"
                value={proteinStr}
                onChange={(e) => setProteinStr(e.target.value)}
                placeholder="0"
                className="min-h-[42px] w-full rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2 text-sm tabular-nums text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--macro-protein)]/60"
              />
            </div>

            <div>
              <label
                htmlFor={`${uid}-fat`}
                className="mb-1.5 block text-xs font-medium text-[var(--macro-fat)]"
              >
                脂肪 (g)
              </label>
              <input
                id={`${uid}-fat`}
                type="number"
                min="0"
                step="0.1"
                value={fatStr}
                onChange={(e) => setFatStr(e.target.value)}
                placeholder="0"
                className="min-h-[42px] w-full rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2 text-sm tabular-nums text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--macro-fat)]/60"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor={`${uid}-energy`}
                  className="text-xs font-medium text-[var(--text-secondary)]"
                >
                  能量（留空自动算）
                </label>
                <div className="inline-flex rounded-md bg-[var(--bg-elevated)] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setEnergyUnit('kcal')}
                    className={`rounded px-1.5 py-0.5 cursor-pointer ${
                      energyUnit === 'kcal'
                        ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    kcal
                  </button>
                  <button
                    type="button"
                    onClick={() => setEnergyUnit('kj')}
                    className={`rounded px-1.5 py-0.5 cursor-pointer ${
                      energyUnit === 'kj'
                        ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    kJ
                  </button>
                </div>
              </div>
              <input
                id={`${uid}-energy`}
                type="number"
                min="0"
                step="any"
                value={energyStr}
                onChange={(e) => setEnergyStr(e.target.value)}
                placeholder={energyUnit === 'kj' ? '输入千焦自动 ÷4.184' : `自动 ${previewMacros.atwater}`}
                className="min-h-[42px] w-full rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2 text-sm tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${uid}-aliases`}
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                别名/搜法（选填，逗号或空格分隔）
              </label>
              <input
                id={`${uid}-aliases`}
                type="text"
                value={aliasesText}
                onChange={(e) => setAliasesText(e.target.value)}
                placeholder="例如：蛋白酸奶、greek yogurt"
                className="min-h-[42px] w-full rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60"
              />
            </div>
            <div>
              <label
                htmlFor={`${uid}-form-barcode`}
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                关联条码备注（选填）
              </label>
              <input
                id={`${uid}-form-barcode`}
                type="text"
                inputMode="numeric"
                value={formBarcode}
                onChange={(e) => setFormBarcode(e.target.value)}
                placeholder="未查到条码也可在此留底备注"
                className="min-h-[42px] w-full rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2 text-sm tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60"
              />
            </div>
          </div>

          {/* 实时入池预览与提交 */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--separator)] pt-4">
            <div className="space-y-1 text-xs text-[var(--text-secondary)]">
              <div className="tabular-nums">
                保存预览：
                <strong className="ml-1 text-sm font-semibold text-[var(--text-primary)]">
                  {previewMacros.kcal} kcal
                </strong>
                {energyUnit === 'kj' && energyStr.trim() !== '' && '（已按 kJ ÷ 4.184 换算）'}
                {previewMacros.usedAutoAtwater && '（已按 4-4-9 自动补算）'}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} aria-hidden="true" />
                <span>
                  换算池去向：
                  {previewMacros.roles.canSwapCarb && ' 主食替换池'}
                  {previewMacros.roles.canSwapCarb && previewMacros.roles.canSwapProtein && ' +'}
                  {previewMacros.roles.canSwapProtein && ' 蛋白替换池'}
                  {!previewMacros.roles.canSwapCarb &&
                    !previewMacros.roles.canSwapProtein &&
                    ' 仅核销台与食物库（防高脂/复合食材反推异常克重）'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {formError && <span className="text-xs text-[var(--macro-fat)]">{formError}</span>}
              <button
                type="submit"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-[#031A09] transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
              >
                <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>{editingId ? '保存修改' : '保存到自定义库'}</span>
              </button>
            </div>
          </div>
        </form>

        {/* 已保存的自定义食物清单 */}
        {customFoods.length > 0 && (
          <div className="apple-surface-card overflow-hidden rounded-2xl bg-[var(--bg-surface)]">
            <div className="border-b border-[var(--separator)] px-5 py-3 text-xs font-semibold text-[var(--text-secondary)]">
              我的自定义食物（{customFoods.length} 项）
            </div>
            <div className="divide-y divide-[var(--separator)]">
              {customFoods.map((cf) => {
                const roles = getFoodMealSwapRoles(cf);
                const purine = getPurineMeta(cf.purineLevel);
                return (
                  <div
                    key={cf.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">{cf.name}</span>
                        <span className="rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 text-xs text-[var(--text-secondary)]">
                          {cf.basis === 'perUnit' ? `每${cf.unitLabel}` : '每100g'}
                        </span>
                        <span className={`rounded-md px-1.5 py-0.5 text-xs ${purine.className}`}>
                          {purine.label}
                        </span>
                        {(roles.canSwapCarb || roles.canSwapProtein) && (
                          <span className="rounded-md bg-[var(--accent-tint)] px-1.5 py-0.5 text-xs text-[var(--accent-primary)]">
                            已入{roles.canSwapCarb ? '主食' : ''}{roles.canSwapCarb && roles.canSwapProtein ? '/' : ''}{roles.canSwapProtein ? '蛋白' : ''}池
                          </span>
                        )}
                      </div>
                      <div className="text-xs tabular-nums text-[var(--text-secondary)]">
                        {cf.kcal} kcal · {cf.carbs}C / {cf.protein}P / {cf.fat}F · {cf.sourceTag}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onQuickAddToDiary(cf)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--bg-active)] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        <span>记入</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditCustom(cf)}
                        className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-active)] hover:text-[var(--text-primary)] cursor-pointer"
                        aria-label={`编辑 ${cf.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteCustomFood(cf.id);
                          if (editingId === cf.id) resetForm();
                          onNotify(`已删除自定义食物：${cf.name}`);
                        }}
                        className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--macro-fat)] hover:bg-[var(--macro-fat-tint)] cursor-pointer"
                        aria-label={`删除 ${cf.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 3. 权威中式与健身食物库浏览器 */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[var(--macro-protein)]" strokeWidth={1.75} aria-hidden="true" />
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              权威食物库（{allFoods.length} 条）
            </h3>
          </div>
          <span className="text-xs text-[var(--text-secondary)]">
            匹配 {browseResults.length} 条 · 支持中文、英文及别名检索
          </span>
        </div>

        <div className="space-y-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              id={`${uid}-lib-search`}
              name="foodLibrarySearch"
              type="text"
              value={browseQuery}
              onChange={(e) => {
                setBrowseQuery(e.target.value);
                setVisibleCount(40);
              }}
              placeholder="搜食物：如 鸡胸 / chicken breast / 藜麦 / 三文鱼 / 牛油果 / 美式"
              aria-label="搜索食物库"
              className="apple-surface-card min-h-[46px] w-full rounded-2xl bg-[var(--bg-surface)] py-3 pr-4 pl-11 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60"
            />
          </div>

          <div className="nav-scroll-clean flex gap-1 overflow-x-auto rounded-xl bg-[var(--bg-surface)] p-1">
            <button
              type="button"
              onClick={() => {
                setBrowseCat('all');
                setVisibleCount(40);
              }}
              className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-[9px] px-3 py-1 text-xs transition-colors cursor-pointer ${
                browseCat === 'all'
                  ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              全部
            </button>
            {CATEGORY_ENTRIES.map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setBrowseCat(val);
                  setVisibleCount(40);
                }}
                className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-[9px] px-3 py-1 text-xs transition-colors cursor-pointer ${
                  browseCat === val
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="apple-surface-card overflow-hidden rounded-2xl bg-[var(--bg-surface)]">
          {browseResults.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
              未找到匹配食物，可在上方用条码查询或新建自定义食物。
            </div>
          ) : (
            <div className="divide-y divide-[var(--separator)]">
              {browseResults.slice(0, visibleCount).map((item) => {
                const purine = getPurineMeta(item.purineLevel);
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {item.name}
                        </span>
                        <span className="rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 text-xs text-[var(--text-secondary)]">
                          {item.stateLabel} · {item.basis === 'perUnit' ? `每${item.unitLabel}` : '每100g'}
                        </span>
                        <span className={`rounded-md px-1.5 py-0.5 text-xs font-medium ${purine.className}`}>
                          {purine.label}
                        </span>
                        {item.isApprox && (
                          <span className="rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 text-xs text-[var(--text-tertiary)]">
                            估算参考
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs tabular-nums text-[var(--text-secondary)]">
                        <span className="font-semibold text-[var(--text-primary)]">{item.kcal} kcal</span>
                        <span className="text-[var(--macro-carb)]">{item.carbs}g 碳</span>
                        <span className="text-[var(--macro-protein)]">{item.protein}g 蛋</span>
                        <span className="text-[var(--macro-fat)]">{item.fat}g 脂</span>
                        <span className="text-[var(--text-tertiary)]">{item.sourceTag}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onQuickAddToDiary(item)}
                      className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--accent-primary)] transition-colors hover:bg-[var(--bg-active)] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>记入核销</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {browseResults.length > visibleCount && (
            <div className="border-t border-[var(--separator)] p-3 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((n) => n + 50)}
                className="inline-flex min-h-[38px] items-center rounded-xl bg-[var(--bg-elevated)] px-5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-active)] cursor-pointer"
              >
                展开更多（剩余 {browseResults.length - visibleCount} 条）
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
