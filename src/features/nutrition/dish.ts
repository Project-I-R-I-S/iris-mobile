import { round } from './portions';
import { DishIngredient, FoodSearchResult, NUTRIENT_KEYS, NutrientKey, RecipeIngredient } from './types';

/** Grams of an ingredient at quantity `qty` of its unit. */
export const ingredientGrams = (ing: DishIngredient, qty: number) => qty * Number(ing.unitGrams);

/** Nutrition of one serving with the given quantities (per 100 g values x grams). Null where nothing reports it. */
export function dishNutrients(ingredients: DishIngredient[], qtys: number[]): Record<NutrientKey, number | null> {
  const out = {} as Record<NutrientKey, number | null>;
  for (const k of NUTRIENT_KEYS) {
    let total: number | null = null;
    ingredients.forEach((ing, i) => {
      const v = ing[k];
      if (v == null) return;
      total = (total ?? 0) + (Number(v) * ingredientGrams(ing, qtys[i] ?? 0)) / 100;
    });
    out[k] = total;
  }
  return out;
}

/** The dish as a search result whose per-serving nutrients follow the edited quantities, so portions still scale it. */
export function withQuantities(result: FoodSearchResult, qtys: number[]): FoodSearchResult {
  if (!result.ingredients?.length) return result;
  return { ...result, ...dishNutrients(result.ingredients, qtys) };
}

const COUNT_UNITS = new Set(['egg', 'roti', 'slice', 'scoop', 'paratha', 'naan', 'piece']);

/** "3 eggs, 1.5 tsp oil, 1 cheese slice": the countable ingredients, for the log entry's name. Grams are left out. */
export function ingredientSummary(ingredients: DishIngredient[], qtys: number[]): string {
  return ingredients
    .map((ing, i) => {
      const q = qtys[i] ?? 0;
      if (q <= 0 || ing.unit === 'g') return null;
      const n = String(round(q, 2));
      const short = shortName(ing.name);
      if (COUNT_UNITS.has(ing.unit)) {
        if (ing.unit === short) return `${n} ${q === 1 ? ing.unit : plural(ing.unit)}`;
        return `${n} ${short} ${q === 1 ? ing.unit : plural(ing.unit)}`;
      }
      if (ing.unit === 'tsp' || ing.unit === 'tbsp') return `${n} ${ing.unit} ${short}`;
      return `${n} ${short}`;
    })
    .filter(Boolean)
    .join(', ');
}

/** Every ingredient with its amount, for the entry's notes: "Egg, whole: 3 egg (150 g) · Onion: 20 g". */
export function ingredientNotes(ingredients: DishIngredient[], qtys: number[]): string {
  return ingredients
    .map((ing, i) => {
      const q = qtys[i] ?? 0;
      if (q <= 0) return null;
      const grams = Math.round(ingredientGrams(ing, q));
      return ing.unit === 'g' ? `${ing.name}: ${grams} g` : `${ing.name}: ${round(q, 2)} ${ing.unit} (${grams} g)`;
    })
    .filter(Boolean)
    .join(' · ')
    .slice(0, 500);
}

/** The edited dish as recipe ingredients (per 100 g), for saving it to My foods. */
export function toRecipeIngredients(ingredients: DishIngredient[], qtys: number[]): RecipeIngredient[] {
  return ingredients.flatMap((ing, i) => {
    const grams = ingredientGrams(ing, qtys[i] ?? 0);
    if (grams <= 0) return [];
    const r: RecipeIngredient = { name: ing.name.slice(0, 255), amount: round(grams, 2), basisAmount: 100, unit: 'g' };
    for (const k of NUTRIENT_KEYS) r[k] = ing[k] == null ? null : Number(ing[k]);
    return [r];
  });
}

function shortName(name: string): string {
  return name.split(/[,(/]/)[0].trim().toLowerCase();
}

function plural(unit: string): string {
  return unit.endsWith('s') ? unit : `${unit}s`;
}
