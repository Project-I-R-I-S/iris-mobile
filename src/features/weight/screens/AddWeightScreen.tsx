import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useLayoutEffect, useState } from 'react';
import { KeyboardAvoidingView } from 'react-native';
import { Button, Paragraph, Spinner } from 'tamagui';

import { Field } from '@/components/ui/Field';
import { useToast } from '@/components/ui/Toast';
import { RootStackParamList } from '@/navigation/types';
import { getErrorMessage } from '@/utils/errors';
import { parseNumber } from '@/utils/format';

import { useCreateWeightEntry, useUpdateWeightEntry } from '../hooks';
import { WeightEntryPayload } from '../types';
import { FormScrollView } from '@/components/ui/FormScrollView';

export function AddWeightScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'AddWeight'>>();
  const editing = route.params?.entry;
  const toast = useToast();
  const create = useCreateWeightEntry();
  const update = useUpdateWeightEntry();
  const saving = create.isPending || update.isPending;

  const [weightKg, setWeightKg] = useState(editing ? String(Number(editing.weightKg)) : '');
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    navigation.setOptions({ title: editing ? 'Edit weight' : 'Log weight' });
  }, [navigation, editing]);

  async function onSubmit() {
    setError(null);
    const weight = parseNumber(weightKg);
    if (Number.isNaN(weight) || weight < 20 || weight > 400) {
      setError('Enter a weight between 20 and 400 kg.');
      return;
    }
    const payload: WeightEntryPayload = {
      weightKg: Math.round(weight * 100) / 100,
      recordedAt: editing?.recordedAt ?? new Date().toISOString(),
      notes: notes.trim() || undefined,
    };
    try {
      if (editing) {
        await update.mutateAsync({ id: editing.id, payload });
        toast('Entry updated');
      } else {
        await create.mutateAsync(payload);
        toast('Weight logged');
      }
      navigation.goBack();
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't save this entry."));
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <FormScrollView contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
        <Field
          label="Weight (kg)"
          value={weightKg}
          onChangeText={setWeightKg}
          keyboardType="decimal-pad"
          inputMode="decimal"
          placeholder="e.g. 72.5"
          autoFocus
          fontSize="$8"
          height={64}
        />
        <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Optional, e.g. after a run" maxLength={500} />
        {error ? (
          <Paragraph color="$red10" role="alert">
            {error}
          </Paragraph>
        ) : null}
        <Button size="$5" theme="accent" borderRadius={999} onPress={onSubmit} disabled={saving} icon={saving ? <Spinner /> : undefined}>
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Log weight'}
        </Button>
      </FormScrollView>
    </KeyboardAvoidingView>
  );
}
