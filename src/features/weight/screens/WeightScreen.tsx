import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Plus, Ruler, Scale, TrendingDown, TrendingUp } from '@tamagui/lucide-icons';
import { useMemo } from 'react';
import { Button, Paragraph, Separator, Spinner, Text, XStack, YStack } from 'tamagui';

import { useAuth } from '@/auth/AuthContext';
import { Card } from '@/components/ui/Card';
import { confirmAction } from '@/components/ui/confirm';
import { EmptyState } from '@/components/ui/EmptyState';
import { EntryRow } from '@/components/ui/EntryRow';
import { ErrorState } from '@/components/ui/ErrorState';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useToast } from '@/components/ui/Toast';
import { RootStackParamList } from '@/navigation/types';
import { useSelectedDate } from '@/state/DateContext';
import { addDaysIso, formatShortDate } from '@/utils/date';
import { getErrorMessage } from '@/utils/errors';
import { formatNumber } from '@/utils/format';

import { bmiCategory } from '../bmi';
import { Sparkline } from '../components/Sparkline';
import { useDeleteWeightEntry, useWeightEntries } from '../hooks';
import { WeightEntry } from '../types';

const HISTORY_DAYS = 90;

export function WeightScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user } = useAuth();
  const { today, timezone } = useSelectedDate();
  const toast = useToast();
  const from = addDaysIso(today, -HISTORY_DAYS);

  const { data: entries, isLoading, isError, error, refetch, isRefetching } = useWeightEntries(from, today, timezone);
  const deleteEntry = useDeleteWeightEntry();

  const latest = entries?.[0] ?? null;
  const trend = useMemo(() => (entries ?? []).slice(0, 30).reverse().map((e) => Number(e.weightKg)), [entries]);
  const change = entries && entries.length > 1 ? Number(entries[0].weightKg) - Number(entries[entries.length - 1].weightKg) : null;

  async function onDelete(entry: WeightEntry) {
    const ok = await confirmAction('Delete entry?', `Remove ${formatNumber(Number(entry.weightKg), 1)} kg from ${formatShortDate(entry.recordedAt, timezone)}?`);
    if (!ok) return;
    deleteEntry.mutate(entry.id, {
      onSuccess: () => toast('Entry deleted'),
      onError: (err) => toast(getErrorMessage(err, "Couldn't delete this entry"), 'error'),
    });
  }

  return (
    <Screen
      title="Weight"
      refreshing={isRefetching}
      onRefresh={refetch}
      footer={
        <Button size="$5" theme="accent" icon={Plus} borderRadius={999} onPress={() => navigation.navigate('AddWeight')}>
          Log weight
        </Button>
      }
    >
      {isLoading ? (
        <YStack padding="$6" alignItems="center">
          <Spinner size="large" color="$green10" />
        </YStack>
      ) : isError ? (
        <Card>
          <ErrorState error={error} onRetry={() => refetch()} what="your weight history" />
        </Card>
      ) : !latest ? (
        <EmptyState
          icon={Scale}
          title="No weigh-ins yet"
          body="Log your weight now and then. A trend line appears after the second entry."
        />
      ) : (
        <>
          <Card>
            <XStack justifyContent="space-between" alignItems="flex-start">
              <YStack>
                <Text color="$color10" fontSize="$2">
                  Latest · {formatShortDate(latest.recordedAt, timezone)}
                </Text>
                <Text fontSize="$10" fontWeight="700" fontVariant={['tabular-nums']} lineHeight="$10">
                  {formatNumber(Number(latest.weightKg), 1)}
                  <Text fontSize="$5" color="$color10" fontWeight="500">
                    {' '}
                    kg
                  </Text>
                </Text>
              </YStack>
              {change != null && Math.abs(change) >= 0.05 ? (
                <XStack gap="$1" alignItems="center" backgroundColor="$color3" borderRadius={999} paddingHorizontal="$2.5" paddingVertical="$1">
                  {change < 0 ? <TrendingDown size={14} color="$color11" /> : <TrendingUp size={14} color="$color11" />}
                  <Text fontSize="$2" fontWeight="600" color="$color11" fontVariant={['tabular-nums']}>
                    {change > 0 ? '+' : ''}
                    {formatNumber(change, 1)} kg
                  </Text>
                </XStack>
              ) : null}
            </XStack>
            {trend.length > 1 ? <Sparkline values={trend} /> : null}
            {latest.bmi != null ? (
              <XStack gap="$2" alignItems="center">
                <Text fontWeight="600" fontVariant={['tabular-nums']}>
                  BMI {formatNumber(Number(latest.bmi), 1)}
                </Text>
                <Text color={`$${bmiCategory(Number(latest.bmi)).color}` as never}>· {bmiCategory(Number(latest.bmi)).label}</Text>
              </XStack>
            ) : null}
          </Card>

          {user?.heightCm == null ? (
            <Card pressable onPress={() => navigation.navigate('Settings')} flexDirection="row" alignItems="center" gap="$3">
              <Ruler size={20} color="$green10" />
              <YStack flex={1}>
                <Text fontWeight="600">Add your height to see BMI</Text>
                <Paragraph size="$2" color="$color10">
                  Set it once in Settings.
                </Paragraph>
              </YStack>
            </Card>
          ) : null}

          <SectionHeader title={`Last ${HISTORY_DAYS} days`} />
          <Card paddingVertical="$1" gap={0}>
            {entries!.map((entry, i) => (
              <YStack key={entry.id}>
                {i > 0 ? <Separator borderColor="$borderColor" /> : null}
                <EntryRow
                  title={`${formatNumber(Number(entry.weightKg), 1)} kg`}
                  subtitle={[formatShortDate(entry.recordedAt, timezone), entry.notes].filter(Boolean).join(' · ')}
                  value={entry.bmi != null ? formatNumber(Number(entry.bmi), 1) : undefined}
                  valueCaption={entry.bmi != null ? 'BMI' : undefined}
                  onPress={() => navigation.navigate('AddWeight', { entry })}
                  onDelete={() => onDelete(entry)}
                />
              </YStack>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}
