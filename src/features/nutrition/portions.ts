import { FoodPortion, FoodSearchResult, NUTRIENT_KEYS, NutrientKey } from './types';

/** Nutrient amounts for `amount` of a search result (same unit as its base). Null stays null (unknown). */
export function scaleNutrients(result: FoodSearchResult, amount: number): Record<NutrientKey, number | null> {
  const base = Number(result.baseServingSize) || 100;
  const out = {} as Record<NutrientKey, number | null>;
  for (const k of NUTRIENT_KEYS) {
    const v = result[k];
    out[k] = v == null ? null : (Number(v) * amount) / base;
  }
  return out;
}

/** True for portions that just restate the base ("100 g"), where quantity means "lots of 100 g". */
export function isPer100Portion(portion: FoodPortion, result: FoodSearchResult): boolean {
  return /^100 (g|ml)$/.test(portion.label) || portion.label === `${result.baseServingSize} ${result.baseServingUnit}`;
}

/**
 * How a chosen portion is written into the food log entry: "1.5 katori (150 g)"
 * reads better than "225 g", but plain "100 g" portions are logged as grams.
 */
export function servingForLog(
  result: FoodSearchResult,
  portion: FoodPortion | null,
  quantity: number,
  grams: number | null,
): { servingSize: number; servingUnit: string } {
  if (!portion) return { servingSize: grams ?? 0, servingUnit: result.baseServingUnit };
  if (isPer100Portion(portion, result)) {
    return { servingSize: round(portion.amount * quantity, 1), servingUnit: result.baseServingUnit };
  }
  const unit = portion.label.replace(/^1 /, '').slice(0, 32);
  return { servingSize: round(quantity, 2), servingUnit: unit };
}

export function round(n: number, decimals: number): number {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}
