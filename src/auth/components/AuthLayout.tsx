import { ReactNode } from 'react';
import { KeyboardAvoidingView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { H2, Paragraph, YStack } from 'tamagui';
import { FormScrollView } from '@/components/ui/FormScrollView';

/** Shared frame for the sign-in/sign-up screens: centred column, keyboard-safe. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <FormScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1 }}
      >
        <YStack paddingHorizontal="$5" gap="$5" width="100%" maxWidth={440} alignSelf="center">
          <YStack gap="$2">
            <H2 fontWeight="700" letterSpacing={-0.5}>
              {title}
            </H2>
            {subtitle ? <Paragraph color="$color10">{subtitle}</Paragraph> : null}
          </YStack>
          {children}
        </YStack>
      </FormScrollView>
    </KeyboardAvoidingView>
  );
}
