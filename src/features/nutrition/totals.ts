import { FoodEntry, MealType } from './types';

export interface DailyTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  caffeine: number;
}

export const EMPTY_TOTALS: DailyTotals = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, caffeine: 0 };

/** BigDecimals arrive as JSON numbers, but Number() guards against string-encoded values. */
export function sumTotals(entries: FoodEntry[] | undefined): DailyTotals {
  if (!entries) return EMPTY_TOTALS;
  return entries.reduce(
    (acc, e) => ({
      calories: acc.calories + Number(e.calories ?? 0),
      protein: acc.protein + Number(e.proteinG ?? 0),
      carbs: acc.carbs + Number(e.carbsG ?? 0),
      fat: acc.fat + Number(e.fatG ?? 0),
      fiber: acc.fiber + Number(e.fiberG ?? 0),
      caffeine: acc.caffeine + Number(e.caffeineMg ?? 0),
    }),
    EMPTY_TOTALS,
  );
}

export function groupByMeal(entries: FoodEntry[]): Array<{ mealType: MealType; entries: FoodEntry[] }> {
  const order: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack', 'drink'];
  return order
    .map((mealType) => ({ mealType, entries: entries.filter((e) => e.mealType === mealType) }))
    .filter((g) => g.entries.length > 0);
}

/** A sensible default meal for "now", so the form needs one less tap. */
export function mealForHour(hour: number): MealType {
  if (hour >= 5 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  if (hour >= 18 && hour < 22) return 'dinner';
  return 'snack';
}
