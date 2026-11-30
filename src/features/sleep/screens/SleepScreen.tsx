import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Bed, Moon, Plus, Sunrise } from '@tamagui/lucide-icons';
import { useMemo } from 'react';
import { Button, Separator, Spinner, Text, XStack, YStack } from 'tamagui';

import { BarChart } from '@/components/ui/BarChart';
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
import { addDaysIso, formatDayLabel, formatDuration, formatTime, isoInZone } from '@/utils/date';
import { getErrorMessage } from '@/utils/errors';

import { useDeleteSleepEntry, useSleepEntries } from '../hooks';
import { QUALITY_LABELS, SLEEP_TARGET_MINUTES, SleepEntry } from '../types';

const HISTORY_DAYS = 14;

export function SleepScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { today, timezone } = useSelectedDate();
  const toast = useToast();
  const from = addDaysIso(today, -(HISTORY_DAYS - 1));
  const { data: entries, isLoading, isError, error, refetch, isRefetching } = useSleepEntries(from, today, timezone);
  const deleteEntry = useDeleteSleepEntry();

  const week = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const e of entries ?? []) {
      const day = isoInZone(new Date(e.wokeAt), timezone);
      byDay.set(day, (byDay.get(day) ?? 0) + e.durationMinutes);
    }
    return Array.from({ length: 7 }, (_, i) => {
      const day = addDaysIso(today, i - 6);
      const [y, m, d] = day.split('-').map(Number);
      const label = new Intl.DateTimeFormat(undefined, { weekday: 'narrow', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
      return { label, value: (byDay.get(day) ?? 0) / 60 };
    });
  }, [entries, today, timezone]);

  const logged = week.filter((d) => d.value > 0);
  const avgHours = logged.length ? logged.reduce((s, d) => s + d.value, 0) / logged.length : 0;
  const lastNight = entries?.[0] ?? null;

  async function onDelete(entry: SleepEntry) {
    const ok = await confirmAction('Delete entry?', `Remove the ${formatDuration(entry.durationMinutes)} night from your log?`);
    if (!ok) return;
    deleteEntry.mutate(entry.id, {
      onSuccess: () => toast('Entry deleted'),
      onError: (err) => toast(getErrorMessage(err, "Couldn't delete this entry"), 'error'),
    });
  }

  return (
    <Screen
      title="Sleep"
      refreshing={isRefetching}
      onRefresh={refetch}
      footer={
        <Button size="$5" theme="accent" icon={Plus} borderRadius={999} onPress={() => navigation.navigate('AddSleep')}>
          Log sleep
        </Button>
      }
    >
      {isLoading ? (
        <YStack padding="$6" alignItems="center">
          <Spinner size="large" color="$purple10" />
        </YStack>
      ) : isError ? (
        <Card>
          <ErrorState error={error} onRetry={() => refetch()} what="your sleep log" />
        </Card>
      ) : !lastNight ? (
        <EmptyState icon={Moon} title="No nights logged" body="Log when you went to bed and woke up. It takes a few seconds." />
      ) : (
        <>
          <Card>
            <Text color="$color10" fontSize="$2">
              {formatDayLabel(isoInZone(new Date(lastNight.wokeAt), timezone), timezone) === 'Today' ? 'Last night' : `Woke ${formatDayLabel(isoInZone(new Date(lastNight.wokeAt), timezone), timezone)}`}
            </Text>
            <Text fontSize="$10" fontWeight="700" fontVariant={['tabular-nums']} lineHeight="$10">
              {formatDuration(lastNight.durationMinutes)}
            </Text>
            <XStack gap="$4" flexWrap="wrap">
              <XStack gap="$1.5" alignItems="center">
                <Bed size={16} color="$purple10" />
                <Text color="$color11">{formatTime(lastNight.sleptAt, timezone)}</Text>
              </XStack>
              <XStack gap="$1.5" alignItems="center">
                <Sunrise size={16} color="$orange10" />
                <Text color="$color11">{formatTime(lastNight.wokeAt, timezone)}</Text>
              </XStack>
              {lastNight.quality ? <Text color="$color11">{QUALITY_LABELS[lastNight.quality]}</Text> : null}
            </XStack>
          </Card>

          <Card>
            <XStack justifyContent="space-between" alignItems="baseline">
              <Text fontWeight="600">Past 7 days</Text>
              <Text color="$color10" fontSize="$2">
                {logged.length ? `Avg ${formatDuration(avgHours * 60)}` : ''}
              </Text>
            </XStack>
            <BarChart data={week} color="purple10" target={SLEEP_TARGET_MINUTES / 60} formatValue={(h) => h.toFixed(1)} />
            <Text color="$color10" fontSize="$1">
              Dashed line: 8 hour target
            </Text>
          </Card>

          <SectionHeader title={`Last ${HISTORY_DAYS} days`} />
          <Card paddingVertical="$1" gap={0}>
            {entries!.map((entry, i) => (
              <YStack key={entry.id}>
                {i > 0 ? <Separator borderColor="$borderColor" /> : null}
                <EntryRow
                  title={formatDuration(entry.durationMinutes)}
                  subtitle={`${formatDayLabel(isoInZone(new Date(entry.wokeAt), timezone), timezone)} · ${formatTime(entry.sleptAt, timezone)} to ${formatTime(entry.wokeAt, timezone)}`}
                  value={entry.quality ? QUALITY_LABELS[entry.quality] : undefined}
                  onPress={() => navigation.navigate('AddSleep', { entry })}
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
