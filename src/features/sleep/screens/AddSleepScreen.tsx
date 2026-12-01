import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { Bed, Minus, Plus, Sunrise } from '@tamagui/lucide-icons';
import { ComponentType, useLayoutEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView } from 'react-native';
import { Button, Label, Paragraph, Spinner, Text, XStack, YStack } from 'tamagui';

import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Field } from '@/components/ui/Field';
import { useToast } from '@/components/ui/Toast';
import { RootStackParamList } from '@/navigation/types';
import { useSelectedDate } from '@/state/DateContext';
import {
  addDaysIso,
  formatDayLabel,
  formatDuration,
  formatMinutesOfDay,
  isoInZone,
  minutesOfDayInZone,
  zonedTimeToInstant,
} from '@/utils/date';
import { getErrorMessage } from '@/utils/errors';

import { useCreateSleepEntry, useUpdateSleepEntry } from '../hooks';
import { QUALITY_LABELS } from '../types';
import { FormScrollView } from '@/components/ui/FormScrollView';

const STEP = 15;

export function AddSleepScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'AddSleep'>>();
  const editing = route.params?.entry;
  const { today, timezone } = useSelectedDate();
  const toast = useToast();
  const create = useCreateSleepEntry();
  const update = useUpdateSleepEntry();
  const saving = create.isPending || update.isPending;

  const [wakeDay, setWakeDay] = useState(editing ? isoInZone(new Date(editing.wokeAt), timezone) : today);
  const [bedMin, setBedMin] = useState(editing ? minutesOfDayInZone(new Date(editing.sleptAt), timezone) : 23 * 60);
  const [wakeMin, setWakeMin] = useState(editing ? minutesOfDayInZone(new Date(editing.wokeAt), timezone) : 7 * 60);
  const [quality, setQuality] = useState<number | null>(editing?.quality ?? null);
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    navigation.setOptions({ title: editing ? 'Edit sleep' : 'Log sleep' });
  }, [navigation, editing]);

  // Bedtime later on the clock than wake time means it was the evening before.
  const { sleptAt, wokeAt } = useMemo(() => {
    const woke = zonedTimeToInstant(wakeDay, wakeMin, timezone);
    const bedDay = bedMin > wakeMin ? addDaysIso(wakeDay, -1) : wakeDay;
    return { sleptAt: zonedTimeToInstant(bedDay, bedMin, timezone), wokeAt: woke };
  }, [wakeDay, wakeMin, bedMin, timezone]);
  const duration = Math.round((wokeAt.getTime() - sleptAt.getTime()) / 60000);

  const dayOptions = [today, addDaysIso(today, -1), addDaysIso(today, -2)];
  if (!dayOptions.includes(wakeDay)) dayOptions.push(wakeDay);

  async function onSubmit() {
    setError(null);
    if (duration <= 0) return setError('Wake-up time must be after bedtime.');
    if (wokeAt.getTime() > Date.now() + 5 * 60_000) return setError("Wake-up time can't be in the future.");
    const payload = {
      sleptAt: sleptAt.toISOString(),
      wokeAt: wokeAt.toISOString(),
      quality: quality ?? undefined,
      notes: notes.trim() || undefined,
    };
    try {
      if (editing) {
        await update.mutateAsync({ id: editing.id, payload });
        toast('Sleep updated');
      } else {
        await create.mutateAsync(payload);
        toast(`Logged ${formatDuration(duration)} of sleep`);
      }
      navigation.goBack();
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't save this entry."));
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
    <FormScrollView contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
      <YStack gap="$2">
        <Label size="$3" color="$color10" lineHeight="$3">
          Woke up
        </Label>
        <XStack gap="$2" flexWrap="wrap">
          {dayOptions.map((d) => (
            <Chip key={d} label={formatDayLabel(d, timezone)} selected={wakeDay === d} onPress={() => setWakeDay(d)} />
          ))}
        </XStack>
      </YStack>

      <Card gap="$4">
        <TimeStepper icon={Bed} color="purple10" label="Went to bed" minutes={bedMin} onChange={setBedMin} />
        <TimeStepper icon={Sunrise} color="orange10" label="Woke up" minutes={wakeMin} onChange={setWakeMin} />
        <XStack justifyContent="space-between" alignItems="center" borderTopWidth={1} borderColor="$borderColor" paddingTop="$3">
          <Text color="$color10">Time asleep</Text>
          <Text fontSize="$6" fontWeight="700" fontVariant={['tabular-nums']} color={duration > 0 ? '$color' : '$red10'}>
            {duration > 0 ? formatDuration(duration) : 'Check times'}
          </Text>
        </XStack>
      </Card>

      <YStack gap="$2">
        <Label size="$3" color="$color10" lineHeight="$3">
          How did you sleep?
        </Label>
        <XStack gap="$2" flexWrap="wrap">
          {[1, 2, 3, 4, 5].map((q) => (
            <Chip key={q} label={QUALITY_LABELS[q]} selected={quality === q} onPress={() => setQuality(quality === q ? null : q)} />
          ))}
        </XStack>
      </YStack>

      <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Optional" maxLength={500} />

      {error ? (
        <Paragraph color="$red10" role="alert">
          {error}
        </Paragraph>
      ) : null}

      <Button size="$5" theme="accent" borderRadius={999} onPress={onSubmit} disabled={saving} icon={saving ? <Spinner /> : undefined}>
        {saving ? 'Saving…' : editing ? 'Save changes' : 'Log sleep'}
      </Button>
    </FormScrollView>
    </KeyboardAvoidingView>
  );
}

/** Dependency-free time picker: works the same on iOS, Android and web. */
function TimeStepper({
  icon: Icon,
  color,
  label,
  minutes,
  onChange,
}: {
  icon: ComponentType<{ size?: number; color?: string }>;
  color: string;
  label: string;
  minutes: number;
  onChange: (m: number) => void;
}) {
  const wrap = (m: number) => ((m % 1440) + 1440) % 1440;
  return (
    <XStack alignItems="center" gap="$3">
      <Icon size={20} color={`$${color}`} />
      <YStack flex={1}>
        <Text color="$color10" fontSize="$2">
          {label}
        </Text>
        <Text fontSize="$7" fontWeight="700" fontVariant={['tabular-nums']}>
          {formatMinutesOfDay(minutes)}
        </Text>
      </YStack>
      <XStack gap="$1.5">
        <Button size="$3" onPress={() => onChange(wrap(minutes - 60))} aria-label={`${label}: one hour earlier`}>
          −1h
        </Button>
        <Button size="$3" circular icon={Minus} onPress={() => onChange(wrap(minutes - STEP))} aria-label={`${label}: 15 minutes earlier`} />
        <Button size="$3" circular icon={Plus} onPress={() => onChange(wrap(minutes + STEP))} aria-label={`${label}: 15 minutes later`} />
        <Button size="$3" onPress={() => onChange(wrap(minutes + 60))} aria-label={`${label}: one hour later`}>
          +1h
        </Button>
      </XStack>
    </XStack>
  );
}
