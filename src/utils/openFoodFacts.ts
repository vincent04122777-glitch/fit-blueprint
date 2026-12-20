import { BarcodeLookupResult } from '../engine/types';

export const STORAGE_OFF_CACHE_KEY = 'fitblueprint_off_cache_v1';
const OFF_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const OFF_CACHE_MAX_ENTRIES = 60;
const OFF_TIMEOUT_MS = 7000;

interface CachedOffEntry {
  cachedAt: number;
  result: Extract<BarcodeLookupResult, { status: 'found' }>;
}

type OffCacheMap = Record<string, CachedOffEntry>;

export function normalizeBarcode(raw: string): string {
  return raw.replace(/\D/g, '').trim();
}

export function isValidBarcode(code: string): boolean {
  const clean = normalizeBarcode(code);
  return clean.length === 8 || clean.length === 12 || clean.length === 13 || clean.length === 14;
}

function toNonNegFinite(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.max(0, value) : null;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? Math.max(0, parsed) : null;
  }
  return null;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * 纯函数解析 Open Food Facts v2 接口返回：
 * - 必须判断 data?.status === 1 && data?.product 才算命中（查无此物也可能 HTTP 200）。
 * - 仅取 energy-kcal_100g 与 energy-kj_100g，严格跳过歧义字段 energy_100g。
 * - 所有营养素经 Number.isFinite 校验并钳制非负。
 */
export function parseOpenFoodFactsResponse(
  barcode: string,
  payload: unknown
): BarcodeLookupResult {
  const cleanCode = normalizeBarcode(barcode);
  if (!payload || typeof payload !== 'object') {
    return {
      status: 'error',
      barcode: cleanCode,
      message: '条码接口返回了无法解析的响应格式。',
    };
  }

  const data = payload as Record<string, unknown>;
  const product = data.product as Record<string, unknown> | undefined;
  if (data.status !== 1 || !product || typeof product !== 'object') {
    return {
      status: 'not_found',
      barcode: cleanCode,
      message:
        'Open Food Facts 暂未收录该条码（国内部分中文预包装食品可能未建档）。你可以一键外部检索营养表，或直接手动录入。',
    };
  }

  const nutriments = (product.nutriments ?? {}) as Record<string, unknown>;

  const rawCarbs = toNonNegFinite(nutriments['carbohydrates_100g']) ?? 0;
  const rawProtein = toNonNegFinite(nutriments['proteins_100g']) ?? 0;
  const rawFat = toNonNegFinite(nutriments['fat_100g']) ?? 0;

  const carbs = round1(Math.min(100, rawCarbs));
  const protein = round1(Math.min(100, rawProtein));
  const fat = round1(Math.min(100, rawFat));

  // 严格只读取 energy-kcal_100g 与 energy-kj_100g，跳过歧义字段 energy_100g
  const kcalDirect = toNonNegFinite(nutriments['energy-kcal_100g']);
  const kjDirect = toNonNegFinite(nutriments['energy-kj_100g']);

  let kcal = 0;
  let kcalSource: 'kcal_100g' | 'kj_converted' | 'atwater_estimated' = 'atwater_estimated';

  if (kcalDirect !== null && kcalDirect > 0) {
    kcal = Math.round(Math.min(1200, kcalDirect));
    kcalSource = 'kcal_100g';
  } else if (kjDirect !== null && kjDirect > 0) {
    kcal = Math.round(Math.min(1200, kjDirect / 4.184));
    kcalSource = 'kj_converted';
  } else {
    kcal = Math.round(carbs * 4 + protein * 4 + fat * 9);
    kcalSource = 'atwater_estimated';
  }

  const nameZh = typeof product.product_name_zh === 'string' ? product.product_name_zh.trim() : '';
  const nameRaw = typeof product.product_name === 'string' ? product.product_name.trim() : '';
  const brands = typeof product.brands === 'string' ? product.brands.trim() : '';
  const servingSize = typeof product.serving_size === 'string' ? product.serving_size.trim() : undefined;
  const servingQuantityRaw = toNonNegFinite(product.serving_quantity);
  const servingQuantity =
    servingQuantityRaw !== null && servingQuantityRaw > 0 ? round1(servingQuantityRaw) : undefined;

  const displayName = nameZh || nameRaw || (brands ? `${brands} 食品` : `条码商品 ${cleanCode}`);

  return {
    status: 'found',
    fromCache: false,
    barcode: cleanCode,
    name: displayName.slice(0, 60),
    brand: brands ? brands.slice(0, 40) : undefined,
    servingSize: servingSize ? servingSize.slice(0, 40) : undefined,
    servingQuantity,
    kcal,
    carbs,
    protein,
    fat,
    kcalSource,
  };
}

function readOffCache(): OffCacheMap {
  try {
    const raw = localStorage.getItem(STORAGE_OFF_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};

    const now = Date.now();
    const cleaned: OffCacheMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (!v || typeof v !== 'object') continue;
      const entry = v as CachedOffEntry;
      if (
        typeof entry.cachedAt === 'number' &&
        now - entry.cachedAt <= OFF_CACHE_TTL_MS &&
        entry.result &&
        entry.result.status === 'found' &&
        Number.isFinite(entry.result.kcal)
      ) {
        cleaned[k] = entry;
      }
    }
    return cleaned;
  } catch {
    return {};
  }
}

function writeOffCache(code: string, result: Extract<BarcodeLookupResult, { status: 'found' }>) {
  try {
    const cache = readOffCache();
    cache[code] = { cachedAt: Date.now(), result: { ...result, fromCache: false } };

    // 按时间裁剪至最多 60 条
    const entries = Object.entries(cache).sort((a, b) => b[1].cachedAt - a[1].cachedAt);
    const trimmed: OffCacheMap = {};
    for (const [k, v] of entries.slice(0, OFF_CACHE_MAX_ENTRIES)) {
      trimmed[k] = v;
    }
    localStorage.setItem(STORAGE_OFF_CACHE_KEY, JSON.stringify(trimmed));
  } catch {
    // 忽略 localStorage 配额限制或隐私模式错误
  }
}

export function buildExternalNutritionSearchUrl(query: string): string {
  const clean = query.trim() || '食品';
  const q = encodeURIComponent(`${clean} 每100g 热量 碳水 蛋白质 脂肪`);
  return `https://cn.bing.com/search?q=${q}`;
}

export async function lookupOpenFoodFactsBarcode(
  rawCode: string,
  options?: { bypassCache?: boolean }
): Promise<BarcodeLookupResult> {
  const barcode = normalizeBarcode(rawCode);
  if (!isValidBarcode(barcode)) {
    return {
      status: 'error',
      barcode,
      message: '请输入 8、12、13 或 14 位纯数字条码。',
    };
  }

  if (!options?.bypassCache) {
    const cache = readOffCache();
    const hit = cache[barcode];
    if (hit) {
      return { ...hit.result, fromCache: true };
    }
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      status: 'offline',
      barcode,
      message: '当前处于离线状态，无法联网查询条码。请恢复网络后再试，或直接手动录入营养成分表。',
    };
  }

  const fields =
    'code,product_name,product_name_zh,brands,serving_size,serving_quantity,nutriments';
  const url = `https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=${fields}`;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), OFF_TIMEOUT_MS);

  try {
    // 浏览器规范禁止覆写 User-Agent 请求头，不作无效设置
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) {
      if (res.status === 404) {
        return {
          status: 'not_found',
          barcode,
          message:
            'Open Food Facts 暂未收录该条码（国内部分中文预包装食品可能未建档）。你可以一键外部检索或手动录入。',
        };
      }
      return {
        status: 'error',
        barcode,
        message: `公共条码接口暂时不可用（HTTP ${res.status}），请稍后重试或手动录入。`,
      };
    }

    const payload: unknown = await res.json();
    const parsed = parseOpenFoodFactsResponse(barcode, payload);
    if (parsed.status === 'found') {
      writeOffCache(barcode, parsed);
    }
    return parsed;
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    if (isAbort) {
      return {
        status: 'timeout',
        barcode,
        message: '查询超时（超过 7 秒）。公共服务跨境访问偶尔较慢，可外部检索营养表或直接手动录入。',
      };
    }
    return {
      status: 'offline',
      barcode,
      message: '网络请求失败（可能离线或被浏览器拦截）。可先手动录入包装背面营养成分表。',
    };
  } finally {
    window.clearTimeout(timer);
  }
}
