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

/** Where a search result came from, in priority order. */
export type FoodSource = 'custom' | 'dish' | 'core' | 'indb' | 'off' | 'usda';

/** A named amount of a food in its `baseServingUnit`, e.g. { label: '1 katori (150 g)', amount: 150 }. */
export interface FoodPortion {
  label: string;
  amount: number;
}

/**
 * A match from GET /api/v1/nutrition/food-search (hybrid: your foods, the
 * Indian Nutrient Databank, Open Food Facts, USDA). Nutrients are per
 * `baseServingSize` `baseServingUnit` (100 g / 100 ml, or 1 serving for a
 * recipe). `portions` are named amounts in that unit. Nutrients are nullable
 * when a source doesn't report them.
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
  source: FoodSource;
  portions: FoodPortion[];
  /** Dishes only: the adjustable ingredients of one serving; the nutrients above are their sum. */
  ingredients?: DishIngredient[] | null;
}

/**
 * One adjustable ingredient of a dish: `qty` (default) of `unit` ("egg", "tsp",
 * or "g"), where one unit weighs `unitGrams`. Nutrients are per 100 g.
 */
export interface DishIngredient {
  code: string;
  name: string;
  qty: number;
  unit: string;
  unitGrams: number;
  step: number;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  fiberG: number | null;
  sugarG: number | null;
  sodiumMg: number | null;
  caffeineMg: number | null;
}

export const SOURCE_LABELS: Record<FoodSource, string> = {
  custom: 'My food',
  dish: 'Adjustable',
  core: 'Basic · USDA',
  indb: 'Indian',
  off: 'Packaged',
  usda: 'USDA',
};

export type NutrientKey = 'calories' | 'proteinG' | 'carbsG' | 'fatG' | 'fiberG' | 'sugarG' | 'sodiumMg' | 'caffeineMg';
export const NUTRIENT_KEYS: NutrientKey[] = ['calories', 'proteinG', 'carbsG', 'fatG', 'fiberG', 'sugarG', 'sodiumMg', 'caffeineMg'];
type Nutrients = { [K in NutrientKey]?: number | null };

/** One recipe ingredient: nutrients are for `basisAmount unit`; `amount` (same unit) went into the whole recipe. */
export interface RecipeIngredient extends Nutrients {
  name: string;
  amount: number;
  basisAmount: number;
  unit: string;
}

/** Body for POST/PUT /api/v1/nutrition/foods: either a simple food (basis + nutrients) or a recipe (ingredients + servings). */
export interface CustomFoodPayload extends Nutrients {
  name: string;
  brand?: string;
  basisAmount?: number;
  basisUnit?: string;
  servingLabel?: string;
  servingAmount?: number;
  ingredients?: RecipeIngredient[];
  servings?: number;
}

export interface CustomFood {
  id: UUID;
  name: string;
  brand: string | null;
  basisAmount: number;
  basisUnit: string;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  fiberG: number | null;
  sugarG: number | null;
  sodiumMg: number | null;
  caffeineMg: number | null;
  servingLabel: string | null;
  servingAmount: number | null;
  servings: number | null;
  ingredients: RecipeIngredient[] | null;
  createdAt: ISODateTime;
}
