import { PurineLevel } from '../engine/types';

const DECORATIVE_GLYPH_RE = /\s*(?:\u{1F525}|\u{1F6AB}|\u2705|\u26A0\uFE0F?|\u2605|\u23F1\uFE0F?|\u2713)\s*/gu;

/**
 * 在 UI 渲染层清理数据文案中附带的原生 Emoji，
 * 不改动底层数据模块以保证引擎与测试零回归。
 */
export function stripDecorativeEmoji(text: string): string {
  return text.replace(DECORATIVE_GLYPH_RE, '').trim();
}

export function hasWarningMarker(text: string): boolean {
  return /\u26A0/.test(text);
}

export function hasFlameMarker(text: string): boolean {
  return /\u{1F525}/u.test(text);
}

export interface PurineMeta {
  label: string;
  className: string;
}

/**
 * 统一三档嘌呤标签渲染，避免 high 回退错显为「中高嘌呤」。
 */
export function getPurineMeta(level: PurineLevel): PurineMeta {
  if (level === 'low') {
    return {
      label: '低嘌呤',
      className: 'bg-[var(--accent-tint)] text-[var(--accent-primary)]',
    };
  }
  if (level === 'high') {
    return {
      label: '高嘌呤',
      className: 'bg-[var(--macro-fat-tint)] text-[var(--macro-fat)]',
    };
  }
  return {
    label: '中高嘌呤',
    className: 'bg-[var(--status-warn-tint)] text-[var(--status-warn)]',
  };
}

/**
 * 获取本地时区 YYYY-MM-DD 日期字符串。
 */
export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
