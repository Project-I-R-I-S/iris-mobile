import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { Check, ChevronDown, X } from '@tamagui/lucide-icons';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import {
  Adapt,
  Button,
  Label,
  Paragraph,
  Select,
  Sheet,
  Spinner,
  Switch,
  Text,
  XStack,
  YStack,
} from 'tamagui';

import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Field, FieldRef } from '@/components/ui/Field';
import { useToast } from '@/components/ui/Toast';
import { RootStackParamList } from '@/navigation/types';
import { useSelectedDate } from '@/state/DateContext';
import { instantForDate } from '@/utils/date';
import { getErrorMessage } from '@/utils/errors';
import { capitalize, formatNumber, parseNumber } from '@/utils/format';

import { FoodSearchResults } from '../components/FoodSearchResults';
import { IngredientEditor } from '../components/IngredientEditor';
import { PortionChoice, PortionPicker } from '../components/PortionPicker';
import { SourceBadge } from '../components/SourceBadge';
import { useCreateCustomFood, useCreateFoodEntry, useFoodSearch, useUpdateFoodEntry } from '../hooks';
import { ingredientNotes, ingredientSummary, toRecipeIngredients, withQuantities } from '../dish';
import { round, scaleNutrients, servingForLog } from '../portions';
import { mealForHour } from '../totals';
import {
  FoodEntryPayload,
  FoodSearchResult,
  MEAL_TYPES,
  MealType,
  NUTRIENT_KEYS,
  NutrientKey,
} from '../types';
import { FormScrollView } from '@/components/ui/FormScrollView';

// Mirrored on the backend by UsdaFoodSource.KNOWN_UNITS.
const SERVING_UNITS = ['g', 'kg', 'mg', 'ml', 'l', 'oz', 'lb', 'cup', 'tbsp', 'tsp', 'piece(s)', 'slice(s)', 'serving', 'katori', 'bowl', 'plate', 'glass'] as const;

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
  const saveCustom = useCreateCustomFood();
  const saving = create.isPending || update.isPending || saveCustom.isPending;

  const [name, setName] = useState(editing?.name ?? '');
  const [mealType, setMealType] = useState<MealType>(
    editing?.mealType ?? route.params?.mealType ?? mealForHour(new Date().getHours()),
  );
  // Manual-entry state (also used when editing an existing entry).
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
  const [saveToMyFoods, setSaveToMyFoods] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Search-linked state.
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [linked, setLinked] = useState<FoodSearchResult | null>(null);
  const [choice, setChoice] = useState<PortionChoice>({ kind: 'portion', index: 0 });
  const [quantity, setQuantity] = useState(1);
  const [amountText, setAmountText] = useState('');
  // Dishes: quantity of each ingredient in one serving (eggs, tsp oil...).
  const [qtys, setQtys] = useState<number[]>([]);
  const dishIngredients = linked?.ingredients?.length ? linked.ingredients : null;

  useLayoutEffect(() => {
    navigation.setOptions({ title: editing ? 'Edit food' : 'Log food' });
  }, [navigation, editing]);

  // autoFocus fires during the modal's open animation on Android and is lost;
  // focus the search box once the transition has finished instead.
  const nameRef = useRef<FieldRef>(null);
  useEffect(() => {
    if (editing || Platform.OS === 'web') return;
    const unsubscribe = navigation.addListener('transitionEnd' as never, () => nameRef.current?.focus());
    return unsubscribe;
  }, [navigation, editing]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(t);
  }, [query]);

  const search = useFoodSearch(debouncedQuery);
  const showResults = !editing && !linked && debouncedQuery.trim().length >= 2;
  const isDrink = mealType === 'drink';

  /** Amount of the linked food in its base unit, from the portion choice. */
  const linkedAmount = useMemo(() => {
    if (!linked) return null;
    if (choice.kind === 'amount') {
      const a = parseNumber(amountText);
      return Number.isNaN(a) || a <= 0 ? null : a;
    }
    const p = linked.portions[choice.index];
    return p ? p.amount * quantity : null;
  }, [linked, choice, quantity, amountText]);

  const effective = useMemo(() => (linked ? withQuantities(linked, qtys) : null), [linked, qtys]);
  const linkedNutrients = effective && linkedAmount != null ? scaleNutrients(effective, linkedAmount) : null;

  // Drinks measured in ml count towards water unless the user typed a value.
  useEffect(() => {
    if (!linked || !isDrink || fluidTouched) return;
    if (linked.baseServingUnit === 'ml' && linkedAmount != null) setFluidMl(fmt(linkedAmount, 0));
  }, [linked, isDrink, linkedAmount, fluidTouched]);

  function selectResult(result: FoodSearchResult) {
    setName(result.name);
    setLinked(result);
    setChoice({ kind: 'portion', index: 0 });
    setQuantity(1);
    setAmountText(String(result.portions[0]?.amount ?? result.baseServingSize));
    setQtys(result.ingredients?.map((i) => Number(i.qty)) ?? []);
    setSaveToMyFoods(false);
    setQuery('');
    setDebouncedQuery('');
  }

  function unlink() {
    // Keep what was picked as editable manual values.
    if (linked && linkedNutrients && linkedAmount != null) {
      const s = servingForLog(linked, choice.kind === 'portion' ? linked.portions[choice.index] : null, quantity, linkedAmount);
      setServingSize(String(s.servingSize));
      setServingUnit(s.servingUnit);
      const next = {} as Record<NutrientKey, string>;
      for (const k of NUTRIENT_KEYS) next[k] = fmt(linkedNutrients[k], k === 'calories' ? 0 : 1);
      setValues(next);
    }
    setLinked(null);
  }

  async function onSubmit() {
    setError(null);
    if (!name.trim()) return setError('Give the food a name.');
    const fluid = parseNumber(fluidMl);
    const fluidValue = isDrink && !Number.isNaN(fluid) && fluid > 0 ? fluid : undefined;

    let payload: FoodEntryPayload;
    if (linked) {
      if (linkedAmount == null || !linkedNutrients) return setError('Choose how much you had.');
      const s = servingForLog(linked, choice.kind === 'portion' ? linked.portions[choice.index] : null, quantity, linkedAmount);
      const n = (k: NutrientKey) => (linkedNutrients[k] == null ? undefined : round(linkedNutrients[k]!, 2));
      const summary = dishIngredients ? ingredientSummary(dishIngredients, qtys) : '';
      payload = {
        name: (summary ? `${name.trim()} (${summary})` : name.trim()).slice(0, 255),
        brand: linked.brand ?? undefined,
        mealType,
        servingSize: s.servingSize,
        servingUnit: s.servingUnit,
        calories: n('calories'),
        proteinG: n('proteinG'),
        carbsG: n('carbsG'),
        fatG: n('fatG'),
        fiberG: n('fiberG'),
        sugarG: n('sugarG'),
        sodiumMg: n('sodiumMg'),
        caffeineMg: n('caffeineMg'),
        fluidMl: fluidValue,
        notes: dishIngredients ? ingredientNotes(dishIngredients, qtys) || undefined : undefined,
        consumedAt: instantForDate(date, timezone).toISOString(),
      };
    } else {
      const size = parseNumber(servingSize);
      if (Number.isNaN(size) || size <= 0) return setError('Serving size must be a positive number.');
      const num = (k: NutrientKey) => {
        const v = parseNumber(values[k]);
        return Number.isNaN(v) ? undefined : v;
      };
      for (const k of NUTRIENT_KEYS) {
        const v = num(k);
        if (v !== undefined && v < 0) return setError("Nutrition values can't be negative.");
      }
      payload = {
        name: name.trim(),
        brand: editing?.brand ?? undefined,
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
        fluidMl: fluidValue,
        notes: editing?.notes ?? undefined,
        consumedAt: editing?.consumedAt ?? instantForDate(date, timezone).toISOString(),
      };
    }

    try {
      if (editing) {
        await update.mutateAsync({ id: editing.id, payload });
        toast('Entry updated');
      } else {
        await create.mutateAsync(payload);
        if (dishIngredients && saveToMyFoods) {
          // Save this version of the dish (e.g. 3 eggs, 2 tsp oil) as a recipe of one serving.
          await saveCustom
            .mutateAsync({
              name: payload.name,
              ingredients: toRecipeIngredients(dishIngredients, qtys),
              servings: 1,
              servingLabel: (linked?.portions[0]?.label ?? 'serving').replace(/^1 /, '').slice(0, 64),
            })
            .then(() => toast(`Logged and saved "${payload.name}" to My foods`))
            .catch((err) => toast(getErrorMessage(err, 'Logged, but saving to My foods failed'), 'error'));
        } else if (!linked && saveToMyFoods) {
          // Save what was typed as a reusable food: these values are for this serving.
          await saveCustom
            .mutateAsync({
              name: payload.name,
              basisAmount: payload.servingSize,
              basisUnit: payload.servingUnit,
              calories: payload.calories,
              proteinG: payload.proteinG,
              carbsG: payload.carbsG,
              fatG: payload.fatG,
              fiberG: payload.fiberG,
              caffeineMg: payload.caffeineMg,
              servingLabel: `${payload.servingSize} ${payload.servingUnit}`.slice(0, 64),
              servingAmount: payload.servingSize,
            })
            .then(() => toast(`Logged and saved "${payload.name}" to My foods`))
            .catch((err) => toast(getErrorMessage(err, 'Logged, but saving to My foods failed'), 'error'));
        } else {
          toast(`Logged ${payload.name}`);
        }
      }
      navigation.goBack();
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't save this entry."));
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <FormScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        {linked ? (
          <Card>
            <XStack alignItems="flex-start" gap="$3">
              <YStack flex={1} gap="$1.5">
                <Text fontWeight="700" fontSize="$5">
                  {linked.name}
                </Text>
                <XStack gap="$2" alignItems="center" flexWrap="wrap">
                  <SourceBadge source={linked.source} />
                  {linked.brand ? (
                    <Text fontSize="$2" color="$color10">
                      {linked.brand}
                    </Text>
                  ) : null}
                </XStack>
              </YStack>
              <Button size="$2" circular chromeless icon={X} onPress={unlink} aria-label="Edit values by hand" />
            </XStack>
            {dishIngredients ? (
              <IngredientEditor
                ingredients={dishIngredients}
                qtys={qtys}
                onChange={(i, q) => setQtys((prev) => prev.map((v, j) => (j === i ? q : v)))}
                onReset={() => setQtys(dishIngredients.map((ing) => Number(ing.qty)))}
              />
            ) : null}
            <YStack gap="$2">
              <Text color="$color10" fontSize="$3">
                {dishIngredients ? 'How many servings?' : 'How much?'}
              </Text>
              <PortionPicker
                result={linked}
                choice={choice}
                quantity={quantity}
                amountText={amountText}
                onChoice={setChoice}
                onQuantity={setQuantity}
                onAmountText={setAmountText}
              />
            </YStack>
            <NutritionSummary nutrients={linkedNutrients} />
            {dishIngredients && !editing ? (
              <SaveToMyFoodsToggle
                checked={saveToMyFoods}
                onChange={setSaveToMyFoods}
                caption="Keep this version, with your amounts, for next time."
              />
            ) : null}
          </Card>
        ) : (
          <YStack gap="$2">
            <Field
              label={editing ? 'Food' : 'What did you have?'}
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (!editing) setQuery(text);
              }}
              placeholder="e.g. dal makhani, 2 roti, Parle-G"
              ref={nameRef}
              autoFocus={!editing && Platform.OS === 'web'}
              returnKeyType="search"
            />
            {showResults ? (
              <FoodSearchResults
                loading={search.isLoading}
                loadingMore={search.isLoadingMore}
                error={search.isError ? search.error : null}
                results={search.data}
                onSelect={selectResult}
              />
            ) : null}
          </YStack>
        )}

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

        {!linked ? (
          <>
            <XStack gap="$3">
              <Field flex={1} label="Serving size" value={servingSize} onChangeText={setServingSize} keyboardType="decimal-pad" inputMode="decimal" />
              <YStack flex={1} gap="$1.5">
                <Label size="$3" color="$color10" lineHeight="$3">
                  Unit
                </Label>
                <UnitSelect value={servingUnit} onChange={setServingUnit} />
              </YStack>
            </XStack>

            <Card gap="$3">
              <Text fontWeight="600">Nutrition for this serving</Text>
              <Field label="Calories (kcal)" value={values.calories} onChangeText={(t) => setValues((v) => ({ ...v, calories: t }))} keyboardType="decimal-pad" inputMode="decimal" placeholder="Optional" />
              <XStack gap="$3">
                <Field flex={1} label="Protein (g)" value={values.proteinG} onChangeText={(t) => setValues((v) => ({ ...v, proteinG: t }))} keyboardType="decimal-pad" inputMode="decimal" placeholder="0" />
                <Field flex={1} label="Carbs (g)" value={values.carbsG} onChangeText={(t) => setValues((v) => ({ ...v, carbsG: t }))} keyboardType="decimal-pad" inputMode="decimal" placeholder="0" />
                <Field flex={1} label="Fat (g)" value={values.fatG} onChangeText={(t) => setValues((v) => ({ ...v, fatG: t }))} keyboardType="decimal-pad" inputMode="decimal" placeholder="0" />
              </XStack>
              <XStack gap="$3">
                <Field flex={1} label="Fibre (g)" value={values.fiberG} onChangeText={(t) => setValues((v) => ({ ...v, fiberG: t }))} keyboardType="decimal-pad" inputMode="decimal" placeholder="0" />
                <Field flex={1} label="Caffeine (mg)" value={values.caffeineMg} onChangeText={(t) => setValues((v) => ({ ...v, caffeineMg: t }))} keyboardType="decimal-pad" inputMode="decimal" placeholder="0" />
              </XStack>
              {!editing ? (
                <SaveToMyFoodsToggle
                  checked={saveToMyFoods}
                  onChange={setSaveToMyFoods}
                  caption="Next time it shows up first when you search."
                />
              ) : null}
            </Card>
          </>
        ) : null}

        {isDrink ? (
          <Field
            label="Counts as water (ml)"
            value={fluidMl}
            onChangeText={(t) => {
              setFluidMl(t);
              setFluidTouched(true);
            }}
            keyboardType="decimal-pad"
            inputMode="decimal"
            placeholder="0"
            hint="Fluid from drinks is added to your water total."
          />
        ) : null}

        {error ? (
          <Paragraph color="$red10" role="alert">
            {error}
          </Paragraph>
        ) : null}

        <Button size="$5" theme="accent" borderRadius={999} onPress={onSubmit} disabled={saving} icon={saving ? <Spinner /> : undefined}>
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Log food'}
        </Button>
      </FormScrollView>
    </KeyboardAvoidingView>
  );
}

function SaveToMyFoodsToggle({ checked, onChange, caption }: { checked: boolean; onChange: (v: boolean) => void; caption: string }) {
  return (
    <XStack alignItems="center" gap="$3" paddingTop="$1">
      <Switch
        size="$3"
        checked={checked}
        onCheckedChange={onChange}
        backgroundColor={checked ? '$green9' : '$color5'}
        borderColor={checked ? '$green9' : '$borderColor'}
        aria-label="Save to My foods"
      >
        <Switch.Thumb animation="quick" backgroundColor="white" />
      </Switch>
      <YStack flex={1}>
        <Text fontWeight="600">Save to My foods</Text>
        <Paragraph size="$2" color="$color10">
          {caption}
        </Paragraph>
      </YStack>
    </XStack>
  );
}

function NutritionSummary({ nutrients }: { nutrients: Record<NutrientKey, number | null> | null }) {
  const v = (k: NutrientKey) => (nutrients?.[k] == null ? '–' : formatNumber(nutrients[k]!, k === 'calories' ? 0 : 1));
  return (
    <XStack justifyContent="space-between" borderTopWidth={1} borderColor="$borderColor" paddingTop="$3">
      {(
        [
          ['calories', 'kcal'],
          ['proteinG', 'Protein'],
          ['carbsG', 'Carbs'],
          ['fatG', 'Fat'],
          ['fiberG', 'Fibre'],
        ] as const
      ).map(([k, label]) => (
        <YStack key={k} alignItems="center" flex={1}>
          <Text fontSize="$6" fontWeight="700" fontVariant={['tabular-nums']}>
            {v(k)}
            {k !== 'calories' && nutrients?.[k] != null ? <Text fontSize="$2" color="$color10"> g</Text> : null}
          </Text>
          <Text fontSize="$2" color="$color10">
            {label}
          </Text>
        </YStack>
      ))}
    </XStack>
  );
}

function UnitSelect({ value, onChange }: { value: string; onChange: (unit: string) => void }) {
  const options = SERVING_UNITS.includes(value as (typeof SERVING_UNITS)[number]) ? SERVING_UNITS : [value, ...SERVING_UNITS];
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
            {options.map((unit, i) => (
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
