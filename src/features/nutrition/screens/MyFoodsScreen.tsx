import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChefHat, CookingPot } from '@tamagui/lucide-icons';

import { Button, Paragraph, Separator, Spinner, YStack } from 'tamagui';

import { Card } from '@/components/ui/Card';
import { confirmAction } from '@/components/ui/confirm';
import { EmptyState } from '@/components/ui/EmptyState';
import { EntryRow } from '@/components/ui/EntryRow';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToast } from '@/components/ui/Toast';
import { RootStackParamList } from '@/navigation/types';
import { getErrorMessage } from '@/utils/errors';
import { formatNumber } from '@/utils/format';

import { useCustomFoods, useDeleteCustomFood } from '../hooks';
import { CustomFood } from '../types';
import { FormScrollView } from '@/components/ui/FormScrollView';

function describe(f: CustomFood): string {
  if (f.ingredients?.length) {
    const n = f.ingredients.length;
    const servings = f.servings ?? 1;
    return `Recipe · ${n} ingredient${n === 1 ? '' : 's'} · ${servings} serving${servings === 1 ? '' : 's'}`;
  }
  return `per ${formatNumber(Number(f.basisAmount), 1)} ${f.basisUnit}`;
}

export function MyFoodsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const toast = useToast();
  const { data, isLoading, isError, error, refetch } = useCustomFoods();
  const remove = useDeleteCustomFood();

  async function onDelete(food: CustomFood) {
    if (!(await confirmAction('Delete food?', `Remove "${food.name}" from My foods? Entries you already logged stay.`))) return;
    remove.mutate(food.id, {
      onSuccess: () => toast('Deleted'),
      onError: (err) => toast(getErrorMessage(err, "Couldn't delete"), 'error'),
    });
  }

  return (
    <FormScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }}>
      <Paragraph color="$color10">
        Your own foods and recipes come first in search, ahead of the Indian, packaged and USDA databases.
      </Paragraph>
      <Button theme="accent" borderRadius={999} icon={ChefHat} onPress={() => navigation.navigate('RecipeBuilder')}>
        New recipe
      </Button>
      {isLoading ? (
        <YStack padding="$6" alignItems="center">
          <Spinner />
        </YStack>
      ) : isError ? (
        <Card>
          <ErrorState error={error} onRetry={() => refetch()} what="your foods" />
        </Card>
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={CookingPot}
          title="No saved foods yet"
          body="Build a recipe from its ingredients, or turn on “Save to My foods” when you log something by hand."
        />
      ) : (
        <Card paddingVertical="$1" gap={0}>
          {data.map((f, i) => (
            <YStack key={f.id}>
              {i > 0 ? <Separator borderColor="$borderColor" /> : null}
              <EntryRow
                title={f.name}
                subtitle={describe(f)}
                value={f.calories != null ? `${formatNumber(Number(f.calories))} kcal` : undefined}
                valueCaption={f.ingredients?.length ? 'per serving' : undefined}
                onDelete={() => onDelete(f)}
                deleteLabel={`Delete ${f.name}`}
              />
            </YStack>
          ))}
        </Card>
      )}
    </FormScrollView>
  );
}
