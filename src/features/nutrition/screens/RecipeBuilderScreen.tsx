import { useNavigation } from '@react-navigation/native';
import { Minus, Plus, Trash2 } from '@tamagui/lucide-icons';
import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView } from 'react-native';
import { Button, Input, Paragraph, Separator, Spinner, Text, XStack, YStack } from 'tamagui';

import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useToast } from '@/components/ui/Toast';
import { getErrorMessage } from '@/utils/errors';
import { formatNumber, parseNumber } from '@/utils/format';

import { FoodSearchResults } from '../components/FoodSearchResults';
import { SourceBadge } from '../components/SourceBadge';
import { useCreateCustomFood, useFoodSearch } from '../hooks';
import { round } from '../portions';
import { FoodSearchResult, NUTRIENT_KEYS, NutrientKey, RecipeIngredient } from '../types';
import { FormScrollView } from '@/components/ui/FormScrollView';

interface Line {
  key: string;
  result: FoodSearchResult;
  amountText: string;
}

function toIngredient(line: Line): RecipeIngredient | null {
  const amount = parseNumber(line.amountText);
  if (Number.isNaN(amount) || amount <= 0) return null;
  const r = line.result;
  const ing: RecipeIngredient = { name: r.name.slice(0, 255), amount, basisAmount: Number(r.baseServingSize) || 100, unit: r.baseServingUnit };
  for (const k of NUTRIENT_KEYS) ing[k] = r[k] == null ? null : Number(r[k]);
  return ing;
}

/**
 * Build a dish from its ingredients (any search source), say how many servings
 * it makes, and save it to My foods. The server stores per-serving nutrition,
 * so logging "1 serving of Mom's rajma" is accurate for home cooking.
 */
export function RecipeBuilderScreen() {
  const navigation = useNavigation();
  const toast = useToast();
  const save = useCreateCustomFood();

  const [name, setName] = useState('');
  const [servings, setServings] = useState(4);
  const [servingLabel, setServingLabel] = useState('katori');
  const [lines, setLines] = useState<Line[]>([]);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 300);
    return () => clearTimeout(t);
  }, [query]);
  const search = useFoodSearch(debounced);

  const perServing = useMemo(() => {
    const totals = {} as Record<NutrientKey, number | null>;
    for (const k of NUTRIENT_KEYS) totals[k] = null;
    for (const line of lines) {
      const ing = toIngredient(line);
      if (!ing) continue;
      for (const k of NUTRIENT_KEYS) {
        const v = ing[k];
        if (v == null) continue;
        totals[k] = (totals[k] ?? 0) + (v * ing.amount) / ing.basisAmount;
      }
    }
    for (const k of NUTRIENT_KEYS) if (totals[k] != null) totals[k] = totals[k]! / servings;
    return totals;
  }, [lines, servings]);

  function add(result: FoodSearchResult) {
    const first = result.portions[0];
    setLines((ls) => [...ls, { key: `${result.sourceId}-${Date.now()}`, result, amountText: String(first?.amount ?? result.baseServingSize) }]);
    setQuery('');
    setDebounced('');
  }

  async function onSave() {
    setError(null);
    if (!name.trim()) return setError('Name the recipe.');
    const ingredients = lines.map(toIngredient);
    if (ingredients.length === 0) return setError('Add at least one ingredient.');
    if (ingredients.some((i) => i == null)) return setError('Every ingredient needs a positive amount.');
    try {
      await save.mutateAsync({
        name: name.trim(),
        servings,
        servingLabel: servingLabel.trim() || 'serving',
        ingredients: ingredients as RecipeIngredient[],
      });
      toast(`Saved "${name.trim()}"`);
      navigation.goBack();
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't save the recipe."));
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <FormScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <Field label="Recipe name" value={name} onChangeText={setName} placeholder="e.g. Mom's rajma" maxLength={255} />

        <XStack gap="$3" alignItems="flex-end">
          <YStack gap="$1.5">
            <Text color="$color10" fontSize="$3">
              Makes
            </Text>
            <XStack alignItems="center" gap="$2">
              <Button size="$3" circular icon={Minus} onPress={() => setServings((s) => Math.max(1, s - 1))} aria-label="Fewer servings" />
              <Text fontSize="$6" fontWeight="700" minWidth={28} textAlign="center" fontVariant={['tabular-nums']}>
                {servings}
              </Text>
              <Button size="$3" circular icon={Plus} onPress={() => setServings((s) => Math.min(100, s + 1))} aria-label="More servings" />
            </XStack>
          </YStack>
          <Field flex={1} label="Serving called" value={servingLabel} onChangeText={setServingLabel} placeholder="katori, plate, bowl…" maxLength={64} />
        </XStack>

        <SectionHeader title="Ingredients" />
        {lines.length > 0 ? (
          <Card paddingVertical="$1" gap={0}>
            {lines.map((line, i) => (
              <YStack key={line.key}>
                {i > 0 ? <Separator borderColor="$borderColor" /> : null}
                <XStack alignItems="center" gap="$2" paddingVertical="$2.5">
                  <YStack flex={1} gap={2}>
                    <Text fontWeight="600" numberOfLines={1}>
                      {line.result.name}
                    </Text>
                    <SourceBadge source={line.result.source} />
                  </YStack>
                  <Input
                    width={76}
                    size="$3"
                    value={line.amountText}
                    onChangeText={(t) => setLines((ls) => ls.map((l) => (l.key === line.key ? { ...l, amountText: t } : l)))}
                    keyboardType="decimal-pad"
                    inputMode="decimal"
                    textAlign="right"
                    aria-label={`Amount of ${line.result.name}`}
                  />
                  <Text color="$color10" width={44} numberOfLines={1}>
                    {line.result.baseServingUnit}
                  </Text>
                  <Button size="$2" circular chromeless icon={<Trash2 size={16} color="$color10" />} onPress={() => setLines((ls) => ls.filter((l) => l.key !== line.key))} aria-label={`Remove ${line.result.name}`} />
                </XStack>
              </YStack>
            ))}
          </Card>
        ) : (
          <Paragraph color="$color10" size="$3">
            Search for each ingredient and enter how much went into the whole pot.
          </Paragraph>
        )}

        <Field label="Add an ingredient" value={query} onChangeText={setQuery} placeholder="e.g. rajma, onion, ghee" returnKeyType="search" />
        {debounced.trim().length >= 2 ? (
          <FoodSearchResults loading={search.isLoading} loadingMore={search.isLoadingMore} error={search.isError ? search.error : null} results={search.data} onSelect={add} limit={6} emptyHint="No matches. Try another name, like the cooked dish or its main ingredient." />
        ) : null}

        <Card>
          <Text fontWeight="600">Per {servingLabel.trim() || 'serving'}</Text>
          <XStack justifyContent="space-between">
            {(
              [
                ['calories', 'kcal'],
                ['proteinG', 'Protein'],
                ['carbsG', 'Carbs'],
                ['fatG', 'Fat'],
              ] as const
            ).map(([k, label]) => (
              <YStack key={k} alignItems="center" flex={1}>
                <Text fontSize="$6" fontWeight="700" fontVariant={['tabular-nums']}>
                  {perServing[k] == null ? '–' : formatNumber(round(perServing[k]!, 1), k === 'calories' ? 0 : 1)}
                </Text>
                <Text fontSize="$2" color="$color10">
                  {label}
                </Text>
              </YStack>
            ))}
          </XStack>
        </Card>

        {error ? (
          <Paragraph color="$red10" role="alert">
            {error}
          </Paragraph>
        ) : null}
        <Button size="$5" theme="accent" borderRadius={999} onPress={onSave} disabled={save.isPending} icon={save.isPending ? <Spinner /> : undefined}>
          {save.isPending ? 'Saving…' : 'Save recipe'}
        </Button>
      </FormScrollView>
    </KeyboardAvoidingView>
  );
}
