/**
 * Formatting utilities for numbers, dates, and text
 */

/**
 * Format Unix timestamp to localized time string
 * @param ts Unix timestamp in seconds
 * @returns Formatted time string or '-' if invalid
 */
export const formatTime = (ts?: number): string => {
  if (!ts) return '-';
  return new Date(ts * 1000).toLocaleTimeString();
};

/**
 * Format number with proper decimal places and thousand separators
 * @param val Number to format
 * @param decimals Number of decimal places
 * @returns Formatted number string or '-' if invalid
 */
export const formatNumber = (val?: number, decimals = 2): string => {
  if (val === null || val === undefined || Number.isNaN(val)) return '-';

  // For large numbers (>= 1000), use thousand separators
  if (Math.abs(val) >= 1000) {
    return val.toLocaleString(undefined, { maximumFractionDigits: decimals });
  }

  return val.toFixed(decimals);
};

/**
 * Format number as percentage
 * @param val Decimal value (0.05 = 5%)
 * @param decimals Number of decimal places
 * @returns Formatted percentage string or '-' if invalid
 */
export const formatPercent = (val?: number, decimals = 2): string => {
  if (val === null || val === undefined || Number.isNaN(val)) return '-';
  return `${(val * 100).toFixed(decimals)}%`;
};

/**
 * Format currency (KRW)
 * @param val Amount in KRW
 * @returns Formatted currency string
 */
export const formatKRW = (val?: number): string => {
  if (val === null || val === undefined || Number.isNaN(val)) return '-';
  return `₩${formatNumber(val, 0)}`;
};

/**
 * Format currency (USD)
 * @param val Amount in USD
 * @returns Formatted currency string
 */
export const formatUSD = (val?: number): string => {
  if (val === null || val === undefined || Number.isNaN(val)) return '-';
  return `$${formatNumber(val, 2)}`;
};

/**
 * Shorten long text with ellipsis
 * @param text Text to shorten
 * @param limit Maximum length
 * @returns Shortened text with ellipsis if needed
 */
export const shortenText = (text?: string, limit = 160): string => {
  if (!text) return '';
  const trimmed = text.trim();
  return trimmed.length > limit ? `${trimmed.slice(0, limit)}…` : trimmed;
};

/**
 * Format address (show first and last characters)
 * @param address Blockchain address
 * @param startChars Number of characters to show at start
 * @param endChars Number of characters to show at end
 * @returns Formatted address
 */
export const formatAddress = (
  address?: string,
  startChars = 6,
  endChars = 4
): string => {
  if (!address || address.length <= startChars + endChars) return address || '';
  return `${address.slice(0, startChars)}...${address.slice(-endChars)}`;
};

/**
 * Format duration in seconds to human-readable string
 * @param seconds Duration in seconds
 * @returns Formatted duration (e.g., "2m 30s", "1h 15m")
 */
export const formatDuration = (seconds?: number): string => {
  if (!seconds || seconds < 0) return '-';

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);

  return parts.join(' ');
};

/**
 * Format file size
 * @param bytes Size in bytes
 * @returns Formatted size (e.g., "1.5 MB")
 */
export const formatFileSize = (bytes?: number): string => {
  if (!bytes || bytes === 0) return '0 B';

  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const size = bytes / Math.pow(1024, i);

  return `${size.toFixed(2)} ${sizes[i]}`;
};
