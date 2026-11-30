import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { Check, ChevronDown, Search } from '@tamagui/lucide-icons';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import {
  Adapt,
  Button,
  Label,
  ListItem,
  Paragraph,
  Select,
  Separator,
  Sheet,
  Spinner,
  Text,
  XStack,
  YGroup,
  YStack,
} from 'tamagui';

import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Field } from '@/components/ui/Field';
import { useToast } from '@/components/ui/Toast';
import { RootStackParamList } from '@/navigation/types';
import { useSelectedDate } from '@/state/DateContext';
import { instantForDate } from '@/utils/date';
import { getErrorMessage } from '@/utils/errors';
import { capitalize, formatNumber, parseNumber } from '@/utils/format';

import { useCreateFoodEntry, useFoodSearch, useUpdateFoodEntry } from '../hooks';
import { mealForHour } from '../totals';
import { FoodEntryPayload, FoodSearchResult, MEAL_TYPES, MealType } from '../types';

// Mirrored on the backend by FoodSearchService.KNOWN_UNITS so a search
// result's unit always has a matching option here.
const SERVING_UNITS = ['g', 'kg', 'mg', 'ml', 'l', 'oz', 'lb', 'cup', 'tbsp', 'tsp', 'piece(s)', 'slice(s)', 'serving'] as const;

type NutrientKey = 'calories' | 'proteinG' | 'carbsG' | 'fatG' | 'fiberG' | 'sugarG' | 'sodiumMg' | 'caffeineMg';
const NUTRIENT_KEYS: NutrientKey[] = ['calories', 'proteinG', 'carbsG', 'fatG', 'fiberG', 'sugarG', 'sodiumMg', 'caffeineMg'];

/** Per-unit nutrient rate for a linked search result, used to rescale live as serving size changes. */
type Rates = Record<NutrientKey, number | null>;

function ratesFrom(result: FoodSearchResult): Rates {
  const base = Number(result.baseServingSize) || 100;
  const out = {} as Rates;
  for (const k of NUTRIENT_KEYS) out[k] = result[k] == null ? null : Number(result[k]) / base;
  return out;
}

const fmt = (n: number | null | undefined, decimals = 1) =>
  n == null || Number.isNaN(n) ? '' : String(Number(n.toFixed(decimals)));

export function AddFoodScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'AddFood'>>();
  const editing = route.params?.entry;
  const { date, timezone } = useSelectedDate();
  const toast = useToast();
  const create = useCreateFoodEntry();
  const update = useUpdateFoodEntry();
  const saving = create.isPending || update.isPending;

  const [name, setName] = useState(editing?.name ?? '');
  const [brand, setBrand] = useState<string | null>(editing?.brand ?? null);
  const [mealType, setMealType] = useState<MealType>(
    editing?.mealType ?? route.params?.mealType ?? mealForHour(new Date().getHours()),
  );
  const [servingSize, setServingSize] = useState(editing ? fmt(Number(editing.servingSize), 2) : '1');
  const [servingUnit, setServingUnit] = useState(editing?.servingUnit ?? 'serving');
  const [values, setValues] = useState<Record<NutrientKey, string>>(() => {
    const init = {} as Record<NutrientKey, string>;
    for (const k of NUTRIENT_KEYS) {
      const v = editing ? editing[k] : null;
      init[k] = v == null || (k !== 'calories' && Number(v) === 0) ? '' : fmt(Number(v));
    }
    return init;
  });
  const [fluidMl, setFluidMl] = useState(editing?.fluidMl != null ? fmt(Number(editing.fluidMl), 0) : '');
  const [fluidTouched, setFluidTouched] = useState(editing?.fluidMl != null);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [linked, setLinked] = useState<FoodSearchResult | null>(null);
  const rates = useMemo(() => (linked ? ratesFrom(linked) : null), [linked]);

  useLayoutEffect(() => {
    navigation.setOptions({ title: editing ? 'Edit food' : 'Log food' });
  }, [navigation, editing]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 350);
    return () => clearTimeout(t);
  }, [query]);

  const search = useFoodSearch(debouncedQuery);
  const showResults = !editing && !linked && debouncedQuery.trim().length >= 2;
  const isDrink = mealType === 'drink';

  function applyScale(sizeText: string, r: Rates) {
    const size = parseNumber(sizeText);
    if (Number.isNaN(size)) return;
    const next = {} as Record<NutrientKey, string>;
    for (const k of NUTRIENT_KEYS) next[k] = r[k] == null ? '' : fmt(r[k]! * size, k === 'calories' ? 0 : 1);
    setValues(next);
  }

  function selectResult(result: FoodSearchResult) {
    const size = result.suggestedServingSize ?? result.baseServingSize;
    const unit = result.suggestedServingUnit ?? result.baseServingUnit;
    setName(result.name);
    setBrand(result.brand);
    setServingSize(fmt(Number(size), 1));
    setServingUnit(unit);
    setLinked(result);
    applyScale(String(size), ratesFrom(result));
    if (unit === 'ml' && !fluidTouched) setFluidMl(fmt(Number(size), 0));
    setQuery('');
    setDebouncedQuery('');
  }

  function onServingSizeChange(text: string) {
    setServingSize(text);
    if (rates) applyScale(text, rates);
    if (servingUnit === 'ml' && !fluidTouched) setFluidMl(text);
  }

  function onUnitChange(unit: string) {
    setServingUnit(unit);
    // Scaling is only meaningful in the unit the search result reported.
    setLinked(null);
    if (unit === 'ml' && !fluidTouched) setFluidMl(servingSize);
  }

  function setNutrient(key: NutrientKey, text: string) {
    setValues((v) => ({ ...v, [key]: text }));
    setLinked(null);
  }

  async function onSubmit() {
    setError(null);
    const size = parseNumber(servingSize);
    if (!name.trim()) return setError('Give the food a name.');
    if (Number.isNaN(size) || size <= 0) return setError('Serving size must be a positive number.');
    const num = (k: NutrientKey) => {
      const n = parseNumber(values[k]);
      return Number.isNaN(n) ? undefined : n;
    };
    for (const k of NUTRIENT_KEYS) {
      const n = num(k);
      if (n !== undefined && n < 0) return setError('Nutrition values can\'t be negative.');
    }
    const fluid = parseNumber(fluidMl);

    const payload: FoodEntryPayload = {
      name: name.trim(),
      brand: brand ?? undefined,
      mealType,
      servingSize: size,
      servingUnit,
      calories: num('calories'),
      proteinG: num('proteinG'),
      carbsG: num('carbsG'),
      fatG: num('fatG'),
      fiberG: num('fiberG'),
      sugarG: num('sugarG'),
      sodiumMg: num('sodiumMg'),
      caffeineMg: num('caffeineMg'),
      fluidMl: isDrink && !Number.isNaN(fluid) && fluid > 0 ? fluid : undefined,
      notes: editing?.notes ?? undefined,
      consumedAt: editing?.consumedAt ?? instantForDate(date, timezone).toISOString(),
    };

    try {
      if (editing) {
        await update.mutateAsync({ id: editing.id, payload });
        toast('Entry updated');
      } else {
        await create.mutateAsync(payload);
        toast(`Logged ${payload.name}`);
      }
      navigation.goBack();
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't save this entry."));
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
      >
        <YStack gap="$2">
          <Field
            label={editing ? 'Food' : 'What did you have?'}
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (!editing) setQuery(text);
              if (linked) setLinked(null);
            }}
            placeholder="Search, or type your own (e.g. Dal makhani)"
            autoFocus={!editing}
            returnKeyType="search"
          />
          {showResults ? (
            <SearchResults
              loading={search.isFetching}
              error={search.isError ? search.error : null}
              results={search.data ?? []}
              onSelect={selectResult}
            />
          ) : null}
          {linked ? (
            <XStack gap="$2" alignItems="center">
              <Check size={14} color="$green10" />
              <Paragraph size="$2" color="$color10" flex={1}>
                Filled from USDA{linked.brand ? ` (${linked.brand})` : ''}. Change the serving size and the numbers follow.
              </Paragraph>
            </XStack>
          ) : null}
        </YStack>

        <YStack gap="$2">
          <Label size="$3" color="$color10" lineHeight="$3">
            Meal
          </Label>
          <XStack flexWrap="wrap" gap="$2">
            {MEAL_TYPES.map((m) => (
              <Chip key={m} label={capitalize(m)} selected={mealType === m} onPress={() => setMealType(m)} />
            ))}
          </XStack>
        </YStack>

        <XStack gap="$3">
          <Field
            flex={1}
            label="Serving size"
            value={servingSize}
            onChangeText={onServingSizeChange}
            keyboardType="decimal-pad"
            inputMode="decimal"
          />
          <YStack flex={1} gap="$1.5">
            <Label size="$3" color="$color10" lineHeight="$3">
              Unit
            </Label>
            <UnitSelect value={servingUnit} onChange={onUnitChange} />
          </YStack>
        </XStack>

        <Card gap="$3">
          <Text fontWeight="600">Nutrition</Text>
          <Field
            label="Calories (kcal)"
            value={values.calories}
            onChangeText={(t) => setNutrient('calories', t)}
            keyboardType="decimal-pad"
            inputMode="decimal"
            placeholder="Optional"
          />
          <XStack gap="$3">
            <Field flex={1} label="Protein (g)" value={values.proteinG} onChangeText={(t) => setNutrient('proteinG', t)} keyboardType="decimal-pad" inputMode="decimal" placeholder="0" />
            <Field flex={1} label="Carbs (g)" value={values.carbsG} onChangeText={(t) => setNutrient('carbsG', t)} keyboardType="decimal-pad" inputMode="decimal" placeholder="0" />
            <Field flex={1} label="Fat (g)" value={values.fatG} onChangeText={(t) => setNutrient('fatG', t)} keyboardType="decimal-pad" inputMode="decimal" placeholder="0" />
          </XStack>
          <XStack gap="$3">
            <Field flex={1} label="Caffeine (mg)" value={values.caffeineMg} onChangeText={(t) => setNutrient('caffeineMg', t)} keyboardType="decimal-pad" inputMode="decimal" placeholder="0" />
            {isDrink ? (
              <Field
                flex={1}
                label="Counts as water (ml)"
                value={fluidMl}
                onChangeText={(t) => {
                  setFluidMl(t);
                  setFluidTouched(true);
                }}
                keyboardType="decimal-pad"
                inputMode="decimal"
                placeholder="0"
              />
            ) : (
              <YStack flex={1} />
            )}
          </XStack>
          {isDrink ? (
            <Paragraph size="$2" color="$color10">
              Fluid from drinks is added to your water total.
            </Paragraph>
          ) : null}
        </Card>

        {error ? (
          <Paragraph color="$red10" role="alert">
            {error}
          </Paragraph>
        ) : null}

        <Button size="$5" theme="accent" borderRadius={999} onPress={onSubmit} disabled={saving} icon={saving ? <Spinner /> : undefined}>
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Log food'}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SearchResults({
  loading,
  error,
  results,
  onSelect,
}: {
  loading: boolean;
  error: unknown;
  results: FoodSearchResult[];
  onSelect: (r: FoodSearchResult) => void;
}) {
  if (loading && results.length === 0) {
    return (
      <XStack gap="$2" alignItems="center" paddingVertical="$2">
        <Spinner size="small" />
        <Paragraph size="$3" color="$color10">
          Searching USDA…
        </Paragraph>
      </XStack>
    );
  }
  if (error) {
    return (
      <Paragraph size="$3" color="$color10">
        {getErrorMessage(error, 'Search is unavailable right now. Enter the details by hand.')}
      </Paragraph>
    );
  }
  if (results.length === 0) {
    return (
      <XStack gap="$2" alignItems="center">
        <Search size={14} color="$color10" />
        <Paragraph size="$3" color="$color10">
          No matches. Keep typing, or fill in the details below.
        </Paragraph>
      </XStack>
    );
  }
  return (
    <YGroup separator={<Separator />} borderWidth={1} borderColor="$borderColor" borderRadius="$5" overflow="hidden">
      {results.slice(0, 8).map((r) => {
        const per = `${formatNumber(Number(r.baseServingSize))} ${r.baseServingUnit}`;
        return (
          <YGroup.Item key={r.sourceId}>
            <ListItem
              pressTheme
              title={r.name}
              subTitle={[r.brand, r.calories != null ? `${formatNumber(Number(r.calories))} kcal / ${per}` : null]
                .filter(Boolean)
                .join(' · ')}
              onPress={() => onSelect(r)}
            />
          </YGroup.Item>
        );
      })}
    </YGroup>
  );
}

function UnitSelect({ value, onChange }: { value: string; onChange: (unit: string) => void }) {
  return (
    <Select value={value} onValueChange={onChange} disablePreventBodyScroll>
      <Select.Trigger iconAfter={ChevronDown} borderColor="$borderColor" backgroundColor="$background">
        <Select.Value placeholder="Unit" />
      </Select.Trigger>
      <Adapt when="sm" platform="touch">
        <Sheet modal dismissOnSnapToBottom snapPointsMode="fit">
          <Sheet.Frame>
            <Sheet.ScrollView>
              <Adapt.Contents />
            </Sheet.ScrollView>
          </Sheet.Frame>
          <Sheet.Overlay animation="lazy" enterStyle={{ opacity: 0 }} exitStyle={{ opacity: 0 }} />
        </Sheet>
      </Adapt>
      <Select.Content zIndex={200000}>
        <Select.Viewport>
          <Select.Group>
            {SERVING_UNITS.map((unit, i) => (
              <Select.Item index={i} key={unit} value={unit}>
                <Select.ItemText>{unit}</Select.ItemText>
                <Select.ItemIndicator marginLeft="auto">
                  <Check size={16} />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Group>
        </Select.Viewport>
      </Select.Content>
    </Select>
  );
}
