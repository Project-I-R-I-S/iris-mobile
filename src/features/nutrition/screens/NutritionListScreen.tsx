import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BookOpen, Plus, Utensils } from '@tamagui/lucide-icons';
import { Button, Separator, Spinner, Text, XStack, YStack } from 'tamagui';

import { useAuth } from '@/auth/AuthContext';
import { Card } from '@/components/ui/Card';
import { confirmAction } from '@/components/ui/confirm';
import { DateSwitcher } from '@/components/ui/DateSwitcher';
import { EmptyState } from '@/components/ui/EmptyState';
import { EntryRow } from '@/components/ui/EntryRow';
import { ErrorState } from '@/components/ui/ErrorState';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useToast } from '@/components/ui/Toast';
import { RootStackParamList } from '@/navigation/types';
import { useSelectedDate } from '@/state/DateContext';
import { formatTime } from '@/utils/date';
import { getErrorMessage } from '@/utils/errors';
import { capitalize, formatNumber } from '@/utils/format';

import { useDailyFoodEntries, useDeleteFoodEntry } from '../hooks';
import { groupByMeal, sumTotals } from '../totals';
import { FoodEntry } from '../types';

export function NutritionListScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user } = useAuth();
  const { date, timezone } = useSelectedDate();
  const toast = useToast();

  const { data: entries, isLoading, isError, error, refetch, isRefetching } = useDailyFoodEntries(date, timezone);
  const deleteEntry = useDeleteFoodEntry();
  const totals = sumTotals(entries);
  const goal = user?.dailyCalorieGoal ?? null;

  async function onDelete(entry: FoodEntry) {
    const ok = await confirmAction('Delete entry?', `Remove "${entry.name}" from your log?`);
    if (!ok) return;
    deleteEntry.mutate(entry.id, {
      onSuccess: () => toast('Entry deleted'),
      onError: (err) => toast(getErrorMessage(err, "Couldn't delete this entry"), 'error'),
    });
  }

  return (
    <Screen
      title="Food"
      headerRight={
        <Button size="$3" chromeless icon={BookOpen} onPress={() => navigation.navigate('MyFoods')}>
          My foods
        </Button>
      }
      toolbar={<DateSwitcher />}
      refreshing={isRefetching}
      onRefresh={refetch}
      footer={
        <Button size="$5" theme="accent" icon={Plus} borderRadius={999} onPress={() => navigation.navigate('AddFood')}>
          Log food
        </Button>
      }
    >
      <Card>
        <XStack justifyContent="space-between" alignItems="flex-end">
          <YStack>
            <Text color="$color10" fontSize="$2">
              Calories
            </Text>
            <Text fontSize="$9" fontWeight="700" fontVariant={['tabular-nums']} lineHeight="$9">
              {formatNumber(totals.calories)}
            </Text>
          </YStack>
          <Text color="$color10" fontSize="$3" marginBottom="$2">
            {goal != null ? `of ${formatNumber(goal)} kcal` : 'kcal'}
          </Text>
        </XStack>
        {goal != null ? (
          <ProgressBar progress={totals.calories / goal} color={totals.calories > goal ? 'red10' : 'orange10'} />
        ) : null}
        <XStack gap="$4" marginTop="$1">
          <MacroStat label="Protein" value={totals.protein} unit="g" />
          <MacroStat label="Carbs" value={totals.carbs} unit="g" />
          <MacroStat label="Fat" value={totals.fat} unit="g" />
          <MacroStat label="Fibre" value={totals.fiber} unit="g" />
          <MacroStat label="Caffeine" value={totals.caffeine} unit="mg" />
        </XStack>
      </Card>

      {isLoading ? (
        <YStack padding="$6" alignItems="center">
          <Spinner size="large" color="$orange10" />
        </YStack>
      ) : isError ? (
        <Card>
          <ErrorState error={error} onRetry={() => refetch()} what="your food log" />
        </Card>
      ) : !entries || entries.length === 0 ? (
        <EmptyState
          icon={Utensils}
          title="Nothing logged"
          body="Search for a food or type your own. Calories and macros fill in for you."
        />
      ) : (
        groupByMeal(entries).map((group) => (
          <YStack key={group.mealType} gap="$2">
            <SectionHeader
              title={capitalize(group.mealType)}
              right={
                <Text fontSize="$2" color="$color10" fontVariant={['tabular-nums']}>
                  {formatNumber(sumTotals(group.entries).calories)} kcal
                </Text>
              }
            />
            <Card paddingVertical="$1" gap={0}>
              {group.entries.map((entry, i) => (
                <YStack key={entry.id}>
                  {i > 0 ? <Separator borderColor="$borderColor" /> : null}
                  <EntryRow
                    title={entry.name}
                    subtitle={`${formatNumber(Number(entry.servingSize), 1)} ${entry.servingUnit} · ${formatTime(entry.consumedAt, timezone)}`}
                    value={`${formatNumber(Number(entry.calories))} kcal`}
                    valueCaption={`P ${formatNumber(Number(entry.proteinG))} · C ${formatNumber(Number(entry.carbsG))} · F ${formatNumber(Number(entry.fatG))} · Fb ${formatNumber(Number(entry.fiberG))}`}
                    onPress={() => navigation.navigate('AddFood', { entry })}
                    onDelete={() => onDelete(entry)}
                    deleteLabel={`Delete ${entry.name}`}
                  />
                </YStack>
              ))}
            </Card>
          </YStack>
        ))
      )}
    </Screen>
  );
}

function MacroStat({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <YStack flex={1}>
      <Text fontSize="$2" color="$color10">
        {label}
      </Text>
      <Text fontSize="$4" fontWeight="600" fontVariant={['tabular-nums']}>
        {formatNumber(value)}
        <Text fontSize="$2" color="$color10">
          {' '}
          {unit}
        </Text>
      </Text>
    </YStack>
  );
}
