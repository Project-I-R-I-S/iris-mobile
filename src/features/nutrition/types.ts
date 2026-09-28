import { ISODateTime, UUID } from '@/api/types';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'drink';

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

// A food/drink match from GET /api/v1/nutrition/food-search, used to
// prepopulate AddFoodScreen's nutrition fields when the user picks a search
// result instead of typing calories/macros by hand. Mirrors the backend's
// FoodSearchResult record — macros are nullable since USDA doesn't report
// every nutrient for every food.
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
}
