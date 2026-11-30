import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Button, Paragraph, Spinner, Text, YStack } from 'tamagui';

import { useAuth } from '@/auth/AuthContext';
import { AuthLayout } from '@/auth/components/AuthLayout';
import { GoogleButton } from '@/auth/components/GoogleButton';
import { Field } from '@/components/ui/Field';
import { AuthStackParamList } from '@/navigation/types';
import { getErrorMessage } from '@/utils/errors';

type Props = NativeStackScreenProps<AuthStackParamList, 'Signup'>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignupScreen({ navigation }: Props) {
  const { signup } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    setError(null);
    if (!EMAIL_RE.test(email.trim())) return setError('Enter a valid email address.');
    if (password.length < 8) return setError('Use at least 8 characters for your password.');
    setSubmitting(true);
    try {
      await signup(email.trim(), password, displayName.trim() || undefined);
    } catch (err) {
      setError(getErrorMessage(err, 'Sign-up failed. Try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="Track food, water, sleep and weight in one place.">
      <YStack gap="$3">
        <Field label="Name" value={displayName} onChangeText={setDisplayName} placeholder="Optional" autoComplete="name" textContentType="name" maxLength={120} />
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          inputMode="email"
          textContentType="emailAddress"
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          hint="At least 8 characters"
          onSubmitEditing={onSubmit}
          returnKeyType="go"
        />
        {error ? (
          <Paragraph color="$red10" role="alert">
            {error}
          </Paragraph>
        ) : null}
        <Button size="$5" theme="accent" borderRadius={999} onPress={onSubmit} disabled={submitting} icon={submitting ? <Spinner /> : undefined} marginTop="$2">
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </YStack>
      <GoogleButton />
      <Button chromeless onPress={() => navigation.replace('Login')}>
        <Text color="$color10">
          Already have an account? <Text color="$green10" fontWeight="600">Sign in</Text>
        </Text>
      </Button>
    </AuthLayout>
  );
}
