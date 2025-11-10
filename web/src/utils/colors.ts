/**
 * Color utilities and theme definitions
 */

export type ToneType = 'ok' | 'warn' | 'danger' | 'info' | 'default';

export interface ColorSet {
  bg: string;
  fg: string;
}

/**
 * Get color set for a given tone
 * @param tone Tone type
 * @returns Background and foreground colors
 */
export const getToneColors = (tone: ToneType): ColorSet => {
  const colorMap: Record<ToneType, ColorSet> = {
    ok: {
      bg: '#e8faf0',
      fg: '#0f5132',
    },
    warn: {
      bg: '#fff7cc',
      fg: '#7a5c00',
    },
    danger: {
      bg: '#fee2e2',
      fg: '#7f1d1d',
    },
    info: {
      bg: '#e6f0ff',
      fg: '#0f4aa6',
    },
    default: {
      bg: '#f3f4f6',
      fg: '#111827',
    },
  };

  return colorMap[tone] || colorMap.default;
};

/**
 * Log tone type for console/logging
 */
export type LogTone = 'info' | 'warn' | 'error' | 'success';

/**
 * Get color palette for log entries
 * @param tone Log tone
 * @returns Background and foreground colors
 */
export const getLogColors = (tone: LogTone): ColorSet => {
  const colorMap: Record<LogTone, ColorSet> = {
    info: {
      bg: '#1e293b',
      fg: '#f8fafc',
    },
    warn: {
      bg: '#78350f',
      fg: '#fef3c7',
    },
    error: {
      bg: '#7f1d1d',
      fg: '#fee2e2',
    },
    success: {
      bg: '#14532d',
      fg: '#bbf7d0',
    },
  };

  return colorMap[tone] || colorMap.info;
};

/**
 * Color palette for charts and visualizations
 */
export const chartColors = {
  primary: '#2563eb',
  secondary: '#64748b',
  success: '#10b981',
  danger: '#ef4444',
  warning: '#f59e0b',
  info: '#3b82f6',
  purple: '#a855f7',
  pink: '#ec4899',
  indigo: '#6366f1',
  teal: '#14b8a6',
};

/**
 * Trading-specific colors
 */
export const tradingColors = {
  buy: '#10b981', // Green
  sell: '#ef4444', // Red
  bid: '#047857', // Dark green
  ask: '#b91c1c', // Dark red
  neutral: '#64748b', // Gray
};

/**
 * Get color based on price change
 * @param change Price change (positive or negative)
 * @returns Color string
 */
export const getPriceChangeColor = (change?: number): string => {
  if (change === null || change === undefined || Number.isNaN(change)) {
    return tradingColors.neutral;
  }
  return change >= 0 ? tradingColors.buy : tradingColors.sell;
};

/**
 * Get color based on deviation/premium
 * @param deviation Deviation percentage (0.05 = 5%)
 * @returns Color string
 */
export const getDeviationColor = (deviation?: number): string => {
  if (deviation === null || deviation === undefined || Number.isNaN(deviation)) {
    return tradingColors.neutral;
  }
  // Positive deviation = more expensive = red (bad for buying)
  // Negative deviation = cheaper = green (good for buying)
  return deviation >= 0 ? tradingColors.sell : tradingColors.buy;
};

/**
 * Get opacity based on value (for heat maps, etc.)
 * @param value Value between 0 and 1
 * @returns Opacity value
 */
export const getOpacity = (value: number): number => {
  return Math.max(0, Math.min(1, value));
};

/**
 * Interpolate between two colors
 * @param color1 Start color (hex)
 * @param color2 End color (hex)
 * @param factor Interpolation factor (0 to 1)
 * @returns Interpolated color (hex)
 */
export const interpolateColor = (
  color1: string,
  color2: string,
  factor: number
): string => {
  const c1 = parseInt(color1.slice(1), 16);
  const c2 = parseInt(color2.slice(1), 16);

  const r1 = (c1 >> 16) & 0xff;
  const g1 = (c1 >> 8) & 0xff;
  const b1 = c1 & 0xff;

  const r2 = (c2 >> 16) & 0xff;
  const g2 = (c2 >> 8) & 0xff;
  const b2 = c2 & 0xff;

  const r = Math.round(r1 + factor * (r2 - r1));
  const g = Math.round(g1 + factor * (g2 - g1));
  const b = Math.round(b1 + factor * (b2 - b1));

  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
};

/**
 * Common background colors
 */
export const backgrounds = {
  primary: '#ffffff',
  secondary: '#f8fafc',
  tertiary: '#f1f5f9',
  dark: '#0f172a',
  light: '#f7f7fb',
};

/**
 * Common border colors
 */
export const borders = {
  light: '#e5e7eb',
  medium: '#d1d5db',
  dark: '#9ca3af',
};

/**
 * Text colors
 */
export const textColors = {
  primary: '#111827',
  secondary: '#4b5563',
  tertiary: '#6b7280',
  disabled: '#9ca3af',
  inverse: '#ffffff',
};
