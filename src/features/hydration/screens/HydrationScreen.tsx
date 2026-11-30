import { Droplets, GlassWater } from '@tamagui/lucide-icons';
import { useState } from 'react';
import { Button, Paragraph, Separator, Spinner, Text, XStack, YStack } from 'tamagui';

import { Card } from '@/components/ui/Card';
import { confirmAction } from '@/components/ui/confirm';
import { DateSwitcher } from '@/components/ui/DateSwitcher';
import { EmptyState } from '@/components/ui/EmptyState';
import { EntryRow } from '@/components/ui/EntryRow';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field } from '@/components/ui/Field';
import { IconBadge } from '@/components/ui/IconBadge';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useToast } from '@/components/ui/Toast';
import { useSelectedDate } from '@/state/DateContext';
import { formatTime, instantForDate } from '@/utils/date';
import { getErrorMessage } from '@/utils/errors';
import { formatNumber, parseNumber } from '@/utils/format';

import { useAddWater, useDailyHydration, useDailyWaterEntries, useDeleteWater } from '../hooks';
import { WaterEntry } from '../types';

const QUICK_AMOUNTS = [150, 250, 500, 750];

export function HydrationScreen() {
  const { date, timezone } = useSelectedDate();
  const toast = useToast();
  const daily = useDailyHydration(date, timezone);
  const entries = useDailyWaterEntries(date, timezone);
  const addWater = useAddWater();
  const deleteWater = useDeleteWater();
  const [custom, setCustom] = useState('');

  const total = Number(daily.data?.totalMl ?? 0);
  const goal = daily.data?.goalMl ?? null;
  const fromFood = Number(daily.data?.fluidFromFoodMl ?? 0);

  function log(amountMl: number) {
    addWater.mutate(
      { amountMl: Math.round(amountMl), consumedAt: instantForDate(date, timezone).toISOString() },
      {
        onSuccess: () => toast(`Added ${formatNumber(amountMl)} ml`),
        onError: (err) => toast(getErrorMessage(err, "Couldn't log water"), 'error'),
      },
    );
  }

  function logCustom() {
    const amount = parseNumber(custom);
    if (Number.isNaN(amount) || amount <= 0 || amount > 5000) {
      toast('Enter an amount between 1 and 5000 ml', 'error');
      return;
    }
    log(amount);
    setCustom('');
  }

  async function onDelete(entry: WaterEntry) {
    const ok = await confirmAction('Delete entry?', `Remove ${entry.amountMl} ml from your log?`);
    if (!ok) return;
    deleteWater.mutate(entry.id, {
      onSuccess: () => toast('Entry deleted'),
      onError: (err) => toast(getErrorMessage(err, "Couldn't delete this entry"), 'error'),
    });
  }

  return (
    <Screen
      title="Water"
      toolbar={<DateSwitcher />}
      refreshing={daily.isRefetching || entries.isRefetching}
      onRefresh={() => {
        daily.refetch();
        entries.refetch();
      }}
    >
      <Card alignItems="center" gap="$3" paddingVertical="$5">
        {daily.isError ? (
          <ErrorState error={daily.error} onRetry={() => daily.refetch()} what="your water total" />
        ) : (
          <>
            <ProgressRing progress={goal ? total / goal : 0} color="blue10" size={168} strokeWidth={14}>
              {daily.isLoading ? (
                <Spinner color="$blue10" />
              ) : (
                <YStack alignItems="center">
                  <Text fontSize="$9" fontWeight="700" fontVariant={['tabular-nums']} lineHeight="$9">
                    {formatNumber(total)}
                  </Text>
                  <Text color="$color10" fontSize="$3">
                    {goal ? `of ${formatNumber(goal)} ml` : 'ml'}
                  </Text>
                </YStack>
              )}
            </ProgressRing>
            {goal ? (
              <Text color="$color10">
                {total >= goal ? 'Goal reached. Nice.' : `${formatNumber(goal - total)} ml to go`}
              </Text>
            ) : null}
            {fromFood > 0 ? (
              <Paragraph size="$2" color="$color10">
                Includes {formatNumber(fromFood)} ml from drinks you logged as food
              </Paragraph>
            ) : null}
          </>
        )}
      </Card>

      <XStack gap="$2">
        {QUICK_AMOUNTS.map((amount) => (
          <Button
            key={amount}
            flex={1}
            size="$4"
            borderRadius="$5"
            backgroundColor="$blue3"
            borderColor="$blue6"
            borderWidth={1}
            pressStyle={{ backgroundColor: '$blue4' }}
            disabled={addWater.isPending}
            onPress={() => log(amount)}
            aria-label={`Add ${amount} millilitres`}
          >
            <Text color="$blue11" fontWeight="700" fontVariant={['tabular-nums']}>
              +{amount}
            </Text>
          </Button>
        ))}
      </XStack>

      <XStack gap="$2" alignItems="flex-end">
        <Field
          flex={1}
          label="Custom amount (ml)"
          value={custom}
          onChangeText={setCustom}
          keyboardType="number-pad"
          inputMode="numeric"
          placeholder="e.g. 330"
          onSubmitEditing={logCustom}
          returnKeyType="done"
        />
        <Button size="$4" theme="accent" disabled={addWater.isPending || !custom.trim()} onPress={logCustom}>
          Add
        </Button>
      </XStack>

      <SectionHeader title="Log" />
      {entries.isLoading ? (
        <YStack padding="$6" alignItems="center">
          <Spinner color="$blue10" />
        </YStack>
      ) : entries.isError ? (
        <Card>
          <ErrorState error={entries.error} onRetry={() => entries.refetch()} what="your entries" />
        </Card>
      ) : !entries.data || entries.data.length === 0 ? (
        <EmptyState icon={GlassWater} title="No water yet" body="Tap one of the amounts above to log a glass." />
      ) : (
        <Card paddingVertical="$1" gap={0}>
          {entries.data.map((entry, i) => (
            <YStack key={entry.id}>
              {i > 0 ? <Separator borderColor="$borderColor" /> : null}
              <EntryRow
                leading={<IconBadge icon={Droplets} color="blue10" size={32} />}
                title={`${formatNumber(entry.amountMl)} ml`}
                subtitle={formatTime(entry.consumedAt, timezone)}
                onDelete={() => onDelete(entry)}
                deleteLabel={`Delete ${entry.amountMl} ml entry`}
              />
            </YStack>
          ))}
        </Card>
      )}
    </Screen>
  );
}
