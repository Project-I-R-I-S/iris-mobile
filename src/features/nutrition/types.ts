import { ISODateTime, UUID } from '@/api/types';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'drink';

export const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack', 'drink'];

export interface FoodEntry {
  id: UUID;
  name: string;
  brand: string | null;
  mealType: MealType;
  servingSize: number;
  servingUnit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  sugarG: number | null;
  sodiumMg: number | null;
  caffeineMg: number;
  fluidMl: number | null;
  notes: string | null;
  consumedAt: ISODateTime;
}

export interface FoodEntryPayload {
  name: string;
  brand?: string;
  mealType: MealType;
  servingSize: number;
  servingUnit: string;
  calories?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  fiberG?: number;
  sugarG?: number;
  sodiumMg?: number;
  caffeineMg?: number;
  fluidMl?: number;
  notes?: string;
  consumedAt: ISODateTime;
}

/**
 * A match from GET /api/v1/nutrition/food-search. Nutrients are per
 * `baseServingSize` `baseServingUnit` (always 100 g or 100 ml). When the
 * product has a label serving (Branded foods), `suggestedServingSize`/`Unit`
 * carry it so the form can default to it. Macros are nullable since USDA
 * doesn't report every nutrient for every food.
 */
export interface FoodSearchResult {
  sourceId: string;
  name: string;
  brand: string | null;
  baseServingSize: number;
  baseServingUnit: string;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  fiberG: number | null;
  sugarG: number | null;
  sodiumMg: number | null;
  caffeineMg: number | null;
  suggestedServingSize: number | null;
  suggestedServingUnit: string | null;
}
