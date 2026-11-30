import { Minus, Plus } from '@tamagui/lucide-icons';
import { Button, Input, Text, XStack, YStack } from 'tamagui';

import { Chip } from '@/components/ui/Chip';
import { parseNumber } from '@/utils/format';

import { FoodPortion, FoodSearchResult } from '../types';

export type PortionChoice = { kind: 'portion'; index: number } | { kind: 'amount' };

interface Props {
  result: FoodSearchResult;
  choice: PortionChoice;
  quantity: number;
  amountText: string;
  onChoice: (choice: PortionChoice) => void;
  onQuantity: (q: number) => void;
  onAmountText: (text: string) => void;
}

const STEPS = [0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5];

/**
 * "How much did you have?": named portions from the food's source (katori,
 * chapati, tea cup, bar...) with a quantity stepper, or an exact amount in the
 * food's base unit (grams / ml) when that makes sense.
 */
export function PortionPicker({ result, choice, quantity, amountText, onChoice, onQuantity, onAmountText }: Props) {
  const unit = result.baseServingUnit;
  const massBased = unit === 'g' || unit === 'ml';
  const step = (dir: 1 | -1) => {
    const i = STEPS.findIndex((s) => s >= quantity - 1e-9);
    const idx = i === -1 ? STEPS.length - 1 : i;
    const next = dir === 1 ? STEPS[Math.min(STEPS.length - 1, STEPS[idx] > quantity ? idx : idx + 1)] : STEPS[Math.max(0, idx - 1)];
    onQuantity(next);
  };

  return (
    <YStack gap="$3">
      <XStack flexWrap="wrap" gap="$2">
        {result.portions.map((p: FoodPortion, i: number) => (
          <Chip
            key={`${p.label}-${i}`}
            label={p.label}
            selected={choice.kind === 'portion' && choice.index === i}
            onPress={() => onChoice({ kind: 'portion', index: i })}
          />
        ))}
        {massBased ? (
          <Chip label={`Exact ${unit}`} selected={choice.kind === 'amount'} onPress={() => onChoice({ kind: 'amount' })} />
        ) : null}
      </XStack>

      {choice.kind === 'portion' ? (
        <XStack alignItems="center" gap="$3">
          <Button size="$3" circular icon={Minus} onPress={() => step(-1)} disabled={quantity <= STEPS[0]} aria-label="Less" />
          <Text fontSize="$7" fontWeight="700" fontVariant={['tabular-nums']} minWidth={56} textAlign="center">
            {quantity}
          </Text>
          <Button size="$3" circular icon={Plus} onPress={() => step(1)} disabled={quantity >= STEPS[STEPS.length - 1]} aria-label="More" />
          <Text color="$color10" flex={1} numberOfLines={1}>
            × {result.portions[choice.index]?.label}
          </Text>
        </XStack>
      ) : (
        <XStack alignItems="center" gap="$2">
          <Input
            flex={1}
            size="$4"
            value={amountText}
            onChangeText={onAmountText}
            keyboardType="decimal-pad"
            inputMode="decimal"
            placeholder={`Amount in ${unit}`}
            borderColor={Number.isNaN(parseNumber(amountText)) && amountText ? '$red8' : '$borderColor'}
            aria-label={`Amount in ${unit}`}
          />
          <Text color="$color10">{unit}</Text>
        </XStack>
      )}
    </YStack>
  );
}
