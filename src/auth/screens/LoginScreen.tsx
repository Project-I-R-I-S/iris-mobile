import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Button, Paragraph, Spinner, Text, YStack } from 'tamagui';

import { useAuth } from '@/auth/AuthContext';
import { AuthLayout } from '@/auth/components/AuthLayout';
import { GoogleButton } from '@/auth/components/GoogleButton';
import { Field } from '@/components/ui/Field';
import { AuthStackParamList } from '@/navigation/types';
import { getErrorMessage } from '@/utils/errors';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(getErrorMessage(err, 'Sign-in failed. Try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to pick up where you left off.">
      <YStack gap="$3">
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
          autoComplete="password"
          textContentType="password"
          onSubmitEditing={onSubmit}
          returnKeyType="go"
        />
        {error ? (
          <Paragraph color="$red10" role="alert">
            {error}
          </Paragraph>
        ) : null}
        <Button size="$5" theme="accent" borderRadius={999} onPress={onSubmit} disabled={submitting} icon={submitting ? <Spinner /> : undefined} marginTop="$2">
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </YStack>
      <GoogleButton />
      <Button chromeless onPress={() => navigation.replace('Signup')}>
        <Text color="$color10">
          New here? <Text color="$green10" fontWeight="600">Create an account</Text>
        </Text>
      </Button>
    </AuthLayout>
  );
}
