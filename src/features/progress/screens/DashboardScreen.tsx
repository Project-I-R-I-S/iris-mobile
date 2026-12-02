import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Coffee, Droplets, Globe, Moon, Plus, Scale, Settings, Utensils, Wheat } from '@tamagui/lucide-icons';
import { ReactNode, useState } from 'react';
import { Button, Paragraph, Spinner, Text, XStack, YStack } from 'tamagui';

import { useAuth } from '@/auth/AuthContext';
import { Card } from '@/components/ui/Card';
import { DateSwitcher } from '@/components/ui/DateSwitcher';
import { ErrorState } from '@/components/ui/ErrorState';
import { IconBadge } from '@/components/ui/IconBadge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useToast } from '@/components/ui/Toast';
import { useAddWater, useDailyHydration } from '@/features/hydration/hooks';
import { useDailyFoodEntries } from '@/features/nutrition/hooks';
import { sumTotals } from '@/features/nutrition/totals';
import { useUpdateUser } from '@/features/settings/hooks';
import { useSleepEntries } from '@/features/sleep/hooks';
import { QUALITY_LABELS, SLEEP_TARGET_MINUTES } from '@/features/sleep/types';
import { bmiCategory } from '@/features/weight/bmi';
import { useLatestWeight } from '@/features/weight/hooks';
import { RootStackParamList } from '@/navigation/types';
import { useSelectedDate } from '@/state/DateContext';
import { deviceTimezone, formatDuration, sameTimezone, formatShortDate, instantForDate } from '@/utils/date';
import { getErrorMessage } from '@/utils/errors';
import { formatNumber } from '@/utils/format';

type Nav = NativeStackNavigationProp<RootStackParamList>;

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardScreen() {
  const navigation = useNavigation<Nav>();
  const { user } = useAuth();
  const { date, timezone, isToday } = useSelectedDate();
  const toast = useToast();

  const food = useDailyFoodEntries(date, timezone);
  const water = useDailyHydration(date, timezone);
  const sleep = useSleepEntries(date, date, timezone);
  const weight = useLatestWeight();
  const addWater = useAddWater();

  const totals = sumTotals(food.data);
  const calorieGoal = user?.dailyCalorieGoal ?? null;
  const caffeineLimit = user?.dailyCaffeineLimitMg ?? 400;
  const fiberGoal = user?.dailyFiberGoalG ?? 30;
  const lastNight = sleep.data?.[0] ?? null;
  const latest = weight.data ?? null;

  const refreshing = food.isRefetching || water.isRefetching || sleep.isRefetching || weight.isRefetching;
  const onRefresh = () => {
    food.refetch();
    water.refetch();
    sleep.refetch();
    weight.refetch();
  };

  function quickAddWater() {
    addWater.mutate(
      { amountMl: 250, consumedAt: instantForDate(date, timezone).toISOString() },
      {
        onSuccess: () => toast('Added 250 ml of water'),
        onError: (err) => toast(getErrorMessage(err, "Couldn't log water"), 'error'),
      },
    );
  }

  const firstName = user?.displayName?.split(' ')[0];

  return (
    <Screen
      title={isToday ? 'Today' : 'Your day'}
      subtitle={`${greeting()}${firstName ? `, ${firstName}` : ''}`}
      headerRight={
        <Button
          circular
          size="$4"
          chromeless
          icon={<Settings size={22} />}
          onPress={() => navigation.navigate('Settings')}
          aria-label="Settings"
        />
      }
      toolbar={<DateSwitcher />}
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      <TimezoneBanner />

      {/* Rings: the two goals people check most */}
      <Card>
        <XStack justifyContent="space-around" alignItems="flex-start">
          <RingStat
            label="Calories"
            color="orange10"
            loading={food.isLoading}
            value={totals.calories}
            goal={calorieGoal}
            unit="kcal"
            emptyGoal={
              <Button size="$2" chromeless onPress={() => navigation.navigate('Settings')}>
                <Text color="$orange10" fontSize="$2" fontWeight="600">
                  Set a goal
                </Text>
              </Button>
            }
          />
          <RingStat
            label="Water"
            color="blue10"
            loading={water.isLoading}
            value={Number(water.data?.totalMl ?? 0)}
            goal={water.data?.goalMl ?? user?.dailyWaterGoalMl ?? null}
            unit="ml"
          />
        </XStack>
        {food.isError ? <ErrorState error={food.error} onRetry={() => food.refetch()} what="food" /> : null}
        {water.isError ? <ErrorState error={water.error} onRetry={() => water.refetch()} what="water" /> : null}
      </Card>

      {/* Quick actions */}
      <XStack gap="$2" flexWrap="wrap">
        <QuickAction
          icon={Droplets}
          label={addWater.isPending ? 'Adding…' : '+250 ml'}
          color="blue10"
          onPress={quickAddWater}
          disabled={addWater.isPending}
        />
        <QuickAction icon={Utensils} label="Food" color="orange10" onPress={() => navigation.navigate('AddFood')} />
        <QuickAction icon={Moon} label="Sleep" color="purple10" onPress={() => navigation.navigate('AddSleep')} />
        <QuickAction icon={Scale} label="Weight" color="green10" onPress={() => navigation.navigate('AddWeight')} />
      </XStack>

      <SectionHeader title="Nutrition" />
      <Card pressable onPress={() => navigation.navigate('Main', { screen: 'Food' })}>
        <XStack gap="$3">
          <Macro label="Protein" grams={totals.protein} color="pink10" total={totals.protein + totals.carbs + totals.fat} />
          <Macro label="Carbs" grams={totals.carbs} color="yellow10" total={totals.protein + totals.carbs + totals.fat} />
          <Macro label="Fat" grams={totals.fat} color="purple10" total={totals.protein + totals.carbs + totals.fat} />
        </XStack>
        <YStack gap="$2">
          <XStack justifyContent="space-between" alignItems="center">
            <XStack gap="$2" alignItems="center">
              <Wheat size={16} color="$color10" />
              <Text color="$color10" fontSize="$3">
                Fibre
              </Text>
            </XStack>
            <Text fontSize="$3" fontWeight="600" fontVariant={['tabular-nums']}>
              {formatNumber(totals.fiber)} / {formatNumber(fiberGoal)} g
            </Text>
          </XStack>
          <ProgressBar progress={totals.fiber / fiberGoal} color={totals.fiber >= fiberGoal ? 'green10' : 'green9'} />
        </YStack>
        <YStack gap="$2">
          <XStack justifyContent="space-between" alignItems="center">
            <XStack gap="$2" alignItems="center">
              <Coffee size={16} color="$color10" />
              <Text color="$color10" fontSize="$3">
                Caffeine
              </Text>
            </XStack>
            <Text fontSize="$3" fontWeight="600" fontVariant={['tabular-nums']}>
              {formatNumber(totals.caffeine)} / {formatNumber(caffeineLimit)} mg
            </Text>
          </XStack>
          <ProgressBar
            progress={totals.caffeine / caffeineLimit}
            color={totals.caffeine > caffeineLimit ? 'red10' : 'orange9'}
          />
        </YStack>
      </Card>

      <SectionHeader title="Body" />
      <XStack gap="$3">
        <Card flex={1} pressable onPress={() => navigation.navigate('Main', { screen: 'Sleep' })}>
          <XStack alignItems="center" gap="$2">
            <IconBadge icon={Moon} color="purple10" size={28} />
            <Text color="$color10" fontSize="$3">
              Sleep
            </Text>
          </XStack>
          {sleep.isLoading ? (
            <Spinner color="$purple10" />
          ) : lastNight ? (
            <YStack gap="$1">
              <Text fontSize="$7" fontWeight="700" fontVariant={['tabular-nums']}>
                {formatDuration(lastNight.durationMinutes)}
              </Text>
              <ProgressBar progress={lastNight.durationMinutes / SLEEP_TARGET_MINUTES} color="purple10" height={6} />
              <Text fontSize="$2" color="$color10">
                {lastNight.quality ? QUALITY_LABELS[lastNight.quality] : 'No rating'}
              </Text>
            </YStack>
          ) : (
            <Paragraph color="$color10" size="$3">
              Not logged
            </Paragraph>
          )}
        </Card>
        <Card flex={1} pressable onPress={() => navigation.navigate('Main', { screen: 'Weight' })}>
          <XStack alignItems="center" gap="$2">
            <IconBadge icon={Scale} color="green10" size={28} />
            <Text color="$color10" fontSize="$3">
              Weight
            </Text>
          </XStack>
          {weight.isLoading ? (
            <Spinner color="$green10" />
          ) : latest ? (
            <YStack gap="$1">
              <Text fontSize="$7" fontWeight="700" fontVariant={['tabular-nums']}>
                {formatNumber(Number(latest.weightKg), 1)}
                <Text fontSize="$4" color="$color10" fontWeight="500">
                  {' '}
                  kg
                </Text>
              </Text>
              <Text fontSize="$2" color={latest.bmi != null ? (`$${bmiCategory(Number(latest.bmi)).color}` as never) : '$color10'}>
                {latest.bmi != null
                  ? `BMI ${formatNumber(Number(latest.bmi), 1)} · ${bmiCategory(Number(latest.bmi)).label}`
                  : `Logged ${formatShortDate(latest.recordedAt, timezone)}`}
              </Text>
            </YStack>
          ) : (
            <Paragraph color="$color10" size="$3">
              Not logged
            </Paragraph>
          )}
        </Card>
      </XStack>
    </Screen>
  );
}

function RingStat({
  label,
  color,
  value,
  goal,
  unit,
  loading,
  emptyGoal,
}: {
  label: string;
  color: string;
  value: number;
  goal: number | null;
  unit: string;
  loading: boolean;
  emptyGoal?: ReactNode;
}) {
  const remaining = goal != null ? Math.max(0, goal - value) : null;
  return (
    <YStack alignItems="center" gap="$2" flex={1}>
      <ProgressRing progress={goal ? value / goal : 0} color={color} size={112} strokeWidth={10}>
        {loading ? (
          <Spinner color={`$${color}` as never} />
        ) : (
          <YStack alignItems="center">
            <Text fontSize="$7" fontWeight="700" fontVariant={['tabular-nums']}>
              {formatNumber(value)}
            </Text>
            <Text fontSize="$1" color="$color10">
              {goal != null ? `of ${formatNumber(goal)} ${unit}` : unit}
            </Text>
          </YStack>
        )}
      </ProgressRing>
      <Text fontWeight="600">{label}</Text>
      {goal == null ? (
        emptyGoal ?? null
      ) : (
        <Text fontSize="$2" color="$color10">
          {remaining === 0 ? 'Goal reached' : `${formatNumber(remaining)} ${unit} to go`}
        </Text>
      )}
    </YStack>
  );
}

function Macro({ label, grams, total, color }: { label: string; grams: number; total: number; color: string }) {
  return (
    <YStack flex={1} gap="$1.5">
      <Text fontSize="$2" color="$color10">
        {label}
      </Text>
      <Text fontSize="$5" fontWeight="700" fontVariant={['tabular-nums']}>
        {formatNumber(grams)}
        <Text fontSize="$2" color="$color10" fontWeight="500">
          {' '}
          g
        </Text>
      </Text>
      <ProgressBar progress={total > 0 ? grams / total : 0} color={color} height={6} />
    </YStack>
  );
}

function QuickAction({
  icon: Icon,
  label,
  color,
  onPress,
  disabled,
}: {
  icon: typeof Plus;
  label: string;
  color: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Card
      pressable
      flex={1}
      minWidth={72}
      padding="$3"
      alignItems="center"
      gap="$2"
      onPress={disabled ? undefined : onPress}
      opacity={disabled ? 0.6 : 1}
      role="button"
      aria-label={label}
    >
      <IconBadge icon={Icon} color={color} size={36} />
      <Text fontSize="$2" fontWeight="600">
        {label}
      </Text>
    </Card>
  );
}

/** Accounts created before device timezones were sent all got Asia/Kolkata. Offer a one-tap fix. */
function TimezoneBanner() {
  const { user } = useAuth();
  const toast = useToast();
  const update = useUpdateUser();
  const [dismissed, setDismissed] = useState(false);
  const device = deviceTimezone();
  if (!user || dismissed || sameTimezone(user.timezone, device)) return null;

  return (
    <Card borderColor="$blue7" backgroundColor="$blue2">
      <XStack gap="$3" alignItems="flex-start">
        <Globe size={20} color="$blue10" marginTop={2} />
        <YStack flex={1} gap="$1">
          <Text fontWeight="600">Use this device&apos;s timezone?</Text>
          <Paragraph size="$3" color="$color11">
            Your account uses {user.timezone}, but this device is set to {device}. Days are counted in your account&apos;s timezone.
          </Paragraph>
        </YStack>
      </XStack>
      <XStack gap="$2" justifyContent="flex-end">
        <Button size="$3" chromeless onPress={() => setDismissed(true)}>
          Keep {user.timezone.split('/').pop()?.replace('_', ' ')}
        </Button>
        <Button
          size="$3"
          theme="accent"
          disabled={update.isPending}
          onPress={() =>
            update.mutate(
              { timezone: device },
              {
                onSuccess: () => toast(`Timezone set to ${device}`),
                onError: (err) => toast(getErrorMessage(err), 'error'),
              },
            )
          }
        >
          Switch
        </Button>
      </XStack>
    </Card>
  );
}
