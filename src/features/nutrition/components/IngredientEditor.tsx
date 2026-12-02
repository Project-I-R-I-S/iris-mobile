import { Minus, Plus, RotateCcw } from '@tamagui/lucide-icons';
import { Button, Text, XStack, YStack } from 'tamagui';

import { formatNumber } from '@/utils/format';

import { ingredientGrams } from '../dish';
import { round } from '../portions';
import { DishIngredient } from '../types';

interface Props {
  ingredients: DishIngredient[];
  qtys: number[];
  onChange: (index: number, qty: number) => void;
  onReset: () => void;
}

/**
 * "What's in it?": one stepper per ingredient of a dish (eggs, oil, onion...),
 * so the logged nutrition matches how it was actually made.
 */
export function IngredientEditor({ ingredients, qtys, onChange, onReset }: Props) {
  const changed = ingredients.some((ing, i) => Number(ing.qty) !== qtys[i]);
  return (
    <YStack gap="$2">
      <XStack justifyContent="space-between" alignItems="center">
        <Text color="$color10" fontSize="$3">
          What's in one serving?
        </Text>
        {changed ? (
          <Button size="$2" chromeless icon={RotateCcw} onPress={onReset} aria-label="Reset ingredients">
            Reset
          </Button>
        ) : null}
      </XStack>
      {ingredients.map((ing, i) => {
        const q = qtys[i] ?? 0;
        const step = Number(ing.step) || 1;
        const exact = ingredientGrams(ing, q);
        const grams = exact < 10 ? round(exact, 1) : Math.round(exact);
        return (
          <XStack key={`${ing.code}-${i}`} alignItems="center" gap="$2" opacity={q > 0 ? 1 : 0.6}>
            <YStack flex={1}>
              <Text fontSize="$3" fontWeight="600" numberOfLines={1}>
                {ing.name}
              </Text>
              <Text fontSize="$2" color="$color10" fontVariant={['tabular-nums']}>
                {`${grams} g · ${formatNumber((Number(ing.calories ?? 0) * exact) / 100)} kcal`}
              </Text>
            </YStack>
            <Button
              size="$2"
              circular
              icon={Minus}
              onPress={() => onChange(i, Math.max(0, round(q - step, 2)))}
              disabled={q <= 0}
              aria-label={`Less ${ing.name}`}
            />
            <Text minWidth={68} textAlign="center" fontVariant={['tabular-nums']} fontWeight="600">
              {ing.unit === 'g' ? `${formatNumber(q)} g` : `${formatNumber(q, 2)} ${unitLabel(ing.unit, q)}`}
            </Text>
            <Button size="$2" circular icon={Plus} onPress={() => onChange(i, round(q + step, 2))} aria-label={`More ${ing.name}`} />
          </XStack>
        );
      })}
    </YStack>
  );
}

const COUNTABLE = new Set(['egg', 'roti', 'slice', 'scoop', 'paratha', 'naan', 'piece']);

/** "3 eggs", "1 egg", "1.5 tsp": countable units take a plural. */
function unitLabel(unit: string, qty: number): string {
  return COUNTABLE.has(unit) && qty !== 1 ? `${unit}s` : unit;
}
