import { Check, ChevronDown } from '@tamagui/lucide-icons';
import { useNavigation } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';
import {
  Adapt,
  Button,
  H4,
  Input,
  Label,
  ListItem,
  Paragraph,
  Select,
  Separator,
  Sheet,
  YGroup,
  YStack,
} from 'tamagui';

import { useCreateFoodEntry, useFoodSearch } from '../hooks';
import { FoodEntryPayload, FoodSearchResult, MealType } from '../types';

const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack', 'drink'];

// Standard units a food/drink serving is generally logged in. Kept as a
// single flat list (rather than separate solid/liquid lists) since
// `mealType` already distinguishes drinks from food. Mirrored on the backend
// by FoodSearchService's KNOWN_UNITS so a USDA search result's serving unit
// always has a matching value here.
const SERVING_UNITS = [
  'g',
  'kg',
  'mg',
  'ml',
  'l',
  'oz',
  'lb',
  'cup',
  'tbsp',
  'tsp',
  'piece(s)',
  'slice(s)',
  'serving',
] as const;

// Per-serving-unit macro rate for a linked USDA search result, used to
// rescale every field live as the user edits serving size. `null` for a
// macro USDA didn't report, so it stays blank instead of scaling from zero.
interface LinkedRates {
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  caffeineMg: number | null;
}

function ratesFromResult(result: FoodSearchResult): LinkedRates {
  const base = result.baseServingSize || 1;
  const rate = (value: number | null) => (value === null ? null : value / base);
  return {
    calories: rate(result.calories),
    proteinG: rate(result.proteinG),
    carbsG: rate(result.carbsG),
    fatG: rate(result.fatG),
    caffeineMg: rate(result.caffeineMg),
  };
}

export function AddFoodScreen() {
  const navigation = useNavigation();
  const createMutation = useCreateFoodEntry();

  const [name, setName] = useState('');
  const [mealType, setMealType] = useState<MealType>('snack');
  const [servingSize, setServingSize] = useState('1');
  const [servingUnit, setServingUnit] = useState('serving');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [caffeine, setCaffeine] = useState('');
  const [fluidMl, setFluidMl] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Search-to-prepopulate (USDA FoodData Central). `linkedFood`/`linkedRates`
  // are set when the user picks a result; while linked, editing serving size
  // rescales every macro live from `linkedRates`. Editing the unit or
  // hand-editing any macro field detaches back to fully-manual entry.
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [linkedFood, setLinkedFood] = useState<FoodSearchResult | null>(null);
  const [linkedRates, setLinkedRates] = useState<LinkedRates | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const { data: searchResults, isFetching: isSearching } = useFoodSearch(debouncedQuery);
  const showResults = debouncedQuery.trim().length >= 2 && !linkedFood;

  const isDrink = mealType === 'drink';

  function selectResult(result: FoodSearchResult) {
    setName(result.name);
    setServingSize(String(result.baseServingSize));
    setServingUnit(result.baseServingUnit);
    setCalories(result.calories === null ? '' : String(result.calories));
    setProtein(result.proteinG === null ? '' : String(result.proteinG));
    setCarbs(result.carbsG === null ? '' : String(result.carbsG));
    setFat(result.fatG === null ? '' : String(result.fatG));
    setCaffeine(result.caffeineMg === null ? '' : String(result.caffeineMg));
    setLinkedFood(result);
    setLinkedRates(ratesFromResult(result));
    setSearchQuery('');
    setDebouncedQuery('');
  }

  function handleServingSizeChange(text: string) {
    setServingSize(text);
    if (!linkedRates) return;

    const size = parseFloat(text);
    if (isNaN(size)) return;

    const scale = (rate: number | null, decimals: number) =>
      rate === null ? '' : (rate * size).toFixed(decimals);

    setCalories(scale(linkedRates.calories, 0));
    setProtein(scale(linkedRates.proteinG, 1));
    setCarbs(scale(linkedRates.carbsG, 1));
    setFat(scale(linkedRates.fatG, 1));
    if (isDrink) setCaffeine(scale(linkedRates.caffeineMg, 0));
  }

  function handleUnitChange(unit: string) {
    setServingUnit(unit);
    // Scaling only makes sense within the unit the search result reported —
    // changing it detaches back to fully-manual entry.
    setLinkedFood(null);
    setLinkedRates(null);
  }

  // Wraps a macro field's setter so a manual edit detaches the linked food,
  // without detaching when the field is set programmatically (selecting a
  // result, or live-scaling on serving-size change) via the setter directly.
  function detachingSetter(setter: (text: string) => void) {
    return (text: string) => {
      setter(text);
      if (linkedFood) {
        setLinkedFood(null);
        setLinkedRates(null);
      }
    };
  }

  async function onSubmit() {
    setError(null);
    const size = parseFloat(servingSize);
    if (!name.trim() || isNaN(size)) {
      setError('Name and serving size are required.');
      return;
    }
    const cal = parseFloat(calories);

    const payload: FoodEntryPayload = {
      name: name.trim(),
      brand: linkedFood?.brand ?? undefined,
      mealType,
      servingSize: size,
      servingUnit,
      calories: isNaN(cal) ? undefined : cal,
      proteinG: parseFloat(protein) || 0,
      carbsG: parseFloat(carbs) || 0,
      fatG: parseFloat(fat) || 0,
      caffeineMg: isDrink ? parseFloat(caffeine) || 0 : undefined,
      fluidMl: isDrink ? parseFloat(fluidMl) || undefined : undefined,
      consumedAt: new Date().toISOString(),
    };

    try {
      await createMutation.mutateAsync(payload);
      navigation.goBack();
    } catch (err) {
      const msg =
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ??
        'Failed to save entry';
      setError(msg);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
      <YStack gap="$4">
        <YStack gap="$2">
          <Label htmlFor="name">Food name</Label>
          <Input
            id="name"
            value={linkedFood ? name : searchQuery || name}
            onChangeText={(text) => {
              setName(text);
              setSearchQuery(text);
              if (linkedFood) {
                setLinkedFood(null);
                setLinkedRates(null);
              }
            }}
            placeholder="Search USDA or type your own, e.g. Dal makhani"
          />
        </YStack>

        {isSearching && showResults && <Paragraph theme="alt2">Searching…</Paragraph>}

        {showResults && searchResults && searchResults.length > 0 && (
          <YGroup separator={<Separator />} borderWidth={1} borderColor="$borderColor" borderRadius="$4">
            {searchResults.slice(0, 8).map((result) => (
              <YGroup.Item key={result.sourceId}>
                <ListItem
                  pressTheme
                  title={result.name}
                  subTitle={
                    [result.brand, result.calories !== null ? `${result.calories} kcal` : null]
                      .filter(Boolean)
                      .join(' · ') || undefined
                  }
                  onPress={() => selectResult(result)}
                />
              </YGroup.Item>
            ))}
          </YGroup>
        )}

        {linkedFood && (
          <Paragraph theme="alt2" fontSize="$2">
            Auto-filled from USDA — edit any field to override
          </Paragraph>
        )}

        <YStack gap="$2">
          <Label>Meal type</Label>
          <YStack flexDirection="row" flexWrap="wrap" gap="$2">
            {MEAL_TYPES.map((m) => (
              <Button
                key={m}
                size="$3"
                theme={mealType === m ? 'accent' : undefined}
                variant={mealType === m ? undefined : 'outlined'}
                onPress={() => setMealType(m)}
              >
                {m}
              </Button>
            ))}
          </YStack>
        </YStack>

        <YStack flexDirection="row" gap="$3">
          <YStack flex={1} gap="$2">
            <Label>Serving size</Label>
            <Input value={servingSize} onChangeText={handleServingSizeChange} keyboardType="decimal-pad" />
          </YStack>
          <YStack flex={1} gap="$2">
            <Label>Unit</Label>
            <Select value={servingUnit} onValueChange={handleUnitChange} disablePreventBodyScroll>
              <Select.Trigger iconAfter={ChevronDown}>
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
          </YStack>
        </YStack>

        <H4 marginTop="$2">Nutrition</H4>

        <YStack gap="$2">
          <Label>Calories (kcal)</Label>
          <Input
            value={calories}
            onChangeText={detachingSetter(setCalories)}
            keyboardType="decimal-pad"
            placeholder="optional"
          />
        </YStack>

        <YStack flexDirection="row" gap="$3">
          <YStack flex={1} gap="$2">
            <Label>Protein (g)</Label>
            <Input value={protein} onChangeText={detachingSetter(setProtein)} keyboardType="decimal-pad" />
          </YStack>
          <YStack flex={1} gap="$2">
            <Label>Carbs (g)</Label>
            <Input value={carbs} onChangeText={detachingSetter(setCarbs)} keyboardType="decimal-pad" />
          </YStack>
          <YStack flex={1} gap="$2">
            <Label>Fat (g)</Label>
            <Input value={fat} onChangeText={detachingSetter(setFat)} keyboardType="decimal-pad" />
          </YStack>
        </YStack>

        {isDrink && (
          <YStack flexDirection="row" gap="$3">
            <YStack flex={1} gap="$2">
              <Label>Caffeine (mg)</Label>
              <Input value={caffeine} onChangeText={detachingSetter(setCaffeine)} keyboardType="decimal-pad" />
            </YStack>
            <YStack flex={1} gap="$2">
              <Label>Fluid (ml)</Label>
              <Input value={fluidMl} onChangeText={setFluidMl} keyboardType="decimal-pad" />
            </YStack>
          </YStack>
        )}

        {error && <Paragraph color="$red10">{error}</Paragraph>}

        <Button
          size="$5"
          theme="accent"
          onPress={onSubmit}
          disabled={createMutation.isPending}
          marginTop="$4"
        >
          {createMutation.isPending ? 'Saving…' : 'Save entry'}
        </Button>
      </YStack>
    </ScrollView>
  );
}
