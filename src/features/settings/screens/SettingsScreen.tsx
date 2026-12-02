import { Globe, LogOut } from '@tamagui/lucide-icons';
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView } from 'react-native';
import { Button, Paragraph, Spinner, Text, XStack, YStack } from 'tamagui';

import { useAuth } from '@/auth/AuthContext';
import { Card } from '@/components/ui/Card';
import { confirmAction } from '@/components/ui/confirm';
import { Field } from '@/components/ui/Field';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useToast } from '@/components/ui/Toast';
import { deviceTimezone, isValidTimezone, sameTimezone } from '@/utils/date';
import { getErrorMessage } from '@/utils/errors';
import { parseNumber } from '@/utils/format';

import { useUpdateUser } from '../hooks';
import { UpdateUserPayload } from '../types';
import { FormScrollView } from '@/components/ui/FormScrollView';

type Form = {
  displayName: string;
  heightCm: string;
  timezone: string;
  dailyCalorieGoal: string;
  dailyWaterGoalMl: string;
  dailyCaffeineLimitMg: string;
  dailyFiberGoalG: string;
};
type Errors = Partial<Record<keyof Form, string>>;

const str = (v: number | string | null | undefined) => (v == null ? '' : String(v));

export function SettingsScreen() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const update = useUpdateUser();
  const device = deviceTimezone();

  const fromUser = (): Form => ({
    displayName: user?.displayName ?? '',
    heightCm: str(user?.heightCm),
    timezone: user?.timezone ?? device,
    dailyCalorieGoal: str(user?.dailyCalorieGoal),
    dailyWaterGoalMl: str(user?.dailyWaterGoalMl),
    dailyCaffeineLimitMg: str(user?.dailyCaffeineLimitMg),
    dailyFiberGoalG: str(user?.dailyFiberGoalG ?? 30),
  });
  const [form, setForm] = useState<Form>(fromUser);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Re-sync when the user object changes (initial load, after a save).
  useEffect(() => setForm(fromUser()), [user]);

  const set = (key: keyof Form) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function buildPayload(): UpdateUserPayload | null {
    const next: Errors = {};
    const payload: UpdateUserPayload = {};
    const int = (key: keyof Form, min: number, max: number, label: string, optional = false) => {
      const raw = form[key].trim();
      if (raw === '') {
        if (!optional) next[key] = `${label} is required`;
        return undefined;
      }
      const n = parseNumber(raw);
      if (Number.isNaN(n) || n < min || n > max) {
        next[key] = `Enter ${min} to ${max}`;
        return undefined;
      }
      return n;
    };

    if (form.displayName.trim() !== (user?.displayName ?? '')) payload.displayName = form.displayName.trim();
    const height = int('heightCm', 50, 250, 'Height', true);
    if (height !== undefined && height !== user?.heightCm) payload.heightCm = Math.round(height * 10) / 10;
    const tz = form.timezone.trim();
    if (!isValidTimezone(tz)) next.timezone = 'Use an IANA name like Europe/London';
    else if (tz !== user?.timezone) payload.timezone = tz;
    const cal = int('dailyCalorieGoal', 500, 10000, 'Calorie goal', true);
    if (cal !== undefined && Math.round(cal) !== user?.dailyCalorieGoal) payload.dailyCalorieGoal = Math.round(cal);
    const water = int('dailyWaterGoalMl', 250, 10000, 'Water goal');
    if (water !== undefined && Math.round(water) !== user?.dailyWaterGoalMl) payload.dailyWaterGoalMl = Math.round(water);
    const caf = int('dailyCaffeineLimitMg', 1, 2000, 'Caffeine limit');
    if (caf !== undefined && Math.round(caf) !== user?.dailyCaffeineLimitMg) payload.dailyCaffeineLimitMg = Math.round(caf);
    const fiber = int('dailyFiberGoalG', 5, 200, 'Fibre goal');
    if (fiber !== undefined && Math.round(fiber) !== user?.dailyFiberGoalG) payload.dailyFiberGoalG = Math.round(fiber);

    setErrors(next);
    return Object.keys(next).length ? null : payload;
  }

  async function onSave() {
    setFormError(null);
    const payload = buildPayload();
    if (!payload) return;
    if (Object.keys(payload).length === 0) {
      toast('Nothing to save');
      return;
    }
    try {
      await update.mutateAsync(payload);
      toast('Settings saved');
    } catch (err) {
      setFormError(getErrorMessage(err, "Couldn't save your settings."));
    }
  }

  async function onSignOut() {
    if (await confirmAction('Sign out?', 'You can sign back in any time.', 'Sign out')) logout();
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <FormScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <SectionHeader title="Profile" />
        <Card>
          <YStack gap="$1">
            <Text color="$color10" fontSize="$2">
              Email
            </Text>
            <Text>{user?.email}</Text>
          </YStack>
          <Field label="Name" value={form.displayName} onChangeText={set('displayName')} placeholder="What should we call you?" maxLength={120} error={errors.displayName} />
          <Field
            label="Height (cm)"
            value={form.heightCm}
            onChangeText={set('heightCm')}
            keyboardType="decimal-pad"
            inputMode="decimal"
            placeholder="Used for BMI"
            error={errors.heightCm}
          />
        </Card>

        <SectionHeader title="Daily goals" />
        <Card>
          <Field
            label="Calories (kcal)"
            value={form.dailyCalorieGoal}
            onChangeText={set('dailyCalorieGoal')}
            keyboardType="number-pad"
            inputMode="numeric"
            placeholder="Optional, e.g. 2000"
            error={errors.dailyCalorieGoal}
          />
          <Field label="Water (ml)" value={form.dailyWaterGoalMl} onChangeText={set('dailyWaterGoalMl')} keyboardType="number-pad" inputMode="numeric" error={errors.dailyWaterGoalMl} />
          <Field
            label="Caffeine limit (mg)"
            value={form.dailyCaffeineLimitMg}
            onChangeText={set('dailyCaffeineLimitMg')}
            keyboardType="number-pad"
            inputMode="numeric"
            hint="400 mg is the common guideline for adults"
            error={errors.dailyCaffeineLimitMg}
          />
          <Field
            label="Fibre (g)"
            value={form.dailyFiberGoalG}
            onChangeText={set('dailyFiberGoalG')}
            keyboardType="number-pad"
            inputMode="numeric"
            hint="25 to 40 g a day is the usual recommendation for adults"
            error={errors.dailyFiberGoalG}
          />
        </Card>

        <SectionHeader title="Timezone" />
        <Card>
          <Field
            label="Your days start and end in"
            value={form.timezone}
            onChangeText={set('timezone')}
            autoCapitalize="none"
            autoCorrect={false}
            error={errors.timezone}
          />
          {!sameTimezone(form.timezone, device) ? (
            <Button size="$3" icon={Globe} alignSelf="flex-start" onPress={() => set('timezone')(device)}>
              {`Use this device (${device})`}
            </Button>
          ) : (
            <Paragraph size="$2" color="$color10">
              Matches this device.
            </Paragraph>
          )}
        </Card>

        {formError ? (
          <Paragraph color="$red10" role="alert">
            {formError}
          </Paragraph>
        ) : null}

        <Button size="$5" theme="accent" borderRadius={999} onPress={onSave} disabled={update.isPending} icon={update.isPending ? <Spinner /> : undefined} marginTop="$2">
          {update.isPending ? 'Saving…' : 'Save'}
        </Button>

        <SectionHeader title="Food data" />
        <Card gap="$2">
          <Paragraph size="$2" color="$color10">
            Food search combines your own foods with the Indian Nutrient Databank (INDB), Open Food Facts (open data under
            the ODbL, openfoodfacts.org) and USDA FoodData Central. Values are estimates; home cooking varies, so save
            your own recipes for the most accurate tracking.
          </Paragraph>
        </Card>

        <Button size="$4" chromeless icon={LogOut} onPress={onSignOut} marginTop="$4">
          <Text color="$red10">Sign out</Text>
        </Button>
        <XStack justifyContent="center">
          <Text color="$color10" fontSize="$1">
            I.R.I.S {Constants.expoConfig?.version ?? ''}
          </Text>
        </XStack>
      </FormScrollView>
    </KeyboardAvoidingView>
  );
}
