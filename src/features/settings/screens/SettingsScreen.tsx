import { useEffect, useState } from 'react';
import { Button, H2, Input, Label, ListItem, Paragraph, Separator, YGroup, YStack } from 'tamagui';

import { useAuth } from '@/auth/AuthContext';

import { useUpdateUser } from '../hooks';

export function SettingsScreen() {
  const { user, logout } = useAuth();
  const updateMutation = useUpdateUser();

  const [waterGoal, setWaterGoal] = useState('');
  const [caffeineLimit, setCaffeineLimit] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Re-sync the editable fields whenever the underlying user changes —
  // covers the initial load and the refetch after a successful save.
  useEffect(() => {
    if (!user) return;
    setWaterGoal(String(user.dailyWaterGoalMl));
    setCaffeineLimit(String(user.dailyCaffeineLimitMg));
  }, [user]);

  async function onSave() {
    setError(null);
    setSaved(false);
    const waterMl = parseFloat(waterGoal);
    const caffeineMg = parseFloat(caffeineLimit);
    if (isNaN(waterMl) || waterMl <= 0 || isNaN(caffeineMg) || caffeineMg <= 0) {
      setError('Enter a positive number for both goals.');
      return;
    }

    try {
      await updateMutation.mutateAsync({
        dailyWaterGoalMl: waterMl,
        dailyCaffeineLimitMg: caffeineMg,
      });
      setSaved(true);
    } catch (err) {
      const msg =
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ??
        'Failed to save settings';
      setError(msg);
    }
  }

  return (
    <YStack flex={1} padding="$6" gap="$4" backgroundColor="$background">
      <H2>Settings</H2>

      <YGroup separator={<Separator />} borderWidth={1} borderColor="$borderColor" borderRadius="$4">
        <YGroup.Item>
          <ListItem title="Email" subTitle={user?.email ?? '—'} />
        </YGroup.Item>
        <YGroup.Item>
          <ListItem title="Name" subTitle={user?.displayName ?? '—'} />
        </YGroup.Item>
        <YGroup.Item>
          <ListItem title="Timezone" subTitle={user?.timezone ?? '—'} />
        </YGroup.Item>
      </YGroup>

      <YStack gap="$2">
        <Label>Daily water goal (ml)</Label>
        <Input value={waterGoal} onChangeText={setWaterGoal} keyboardType="decimal-pad" />
      </YStack>

      <YStack gap="$2">
        <Label>Daily caffeine limit (mg)</Label>
        <Input value={caffeineLimit} onChangeText={setCaffeineLimit} keyboardType="decimal-pad" />
      </YStack>

      {error && <Paragraph color="$red10">{error}</Paragraph>}
      {saved && !error && <Paragraph color="$color10">Saved.</Paragraph>}

      <Button theme="accent" onPress={onSave} disabled={updateMutation.isPending}>
        {updateMutation.isPending ? 'Saving…' : 'Save'}
      </Button>

      <Button theme="red" onPress={logout} marginTop="auto">
        Sign out
      </Button>
    </YStack>
  );
}
