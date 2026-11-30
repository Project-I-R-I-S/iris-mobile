/** Rounds to at most `decimals` places (no trailing zeros) with thousands separators: 2450.4 -> "2,450". */
export function formatNumber(value: number | null | undefined, decimals = 0): string {
  if (value == null || Number.isNaN(Number(value))) return '0';
  return Number(value).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Parses a user-typed number, accepting a comma decimal separator. NaN when empty/invalid. */
export function parseNumber(text: string): number {
  const cleaned = text.trim().replace(',', '.');
  if (cleaned === '') return NaN;
  return Number(cleaned);
}
