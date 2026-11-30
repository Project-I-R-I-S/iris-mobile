import { Paragraph, Separator, Spinner, Text, XStack, YStack, Button } from 'tamagui';

import { useGoogleAuth } from '@/auth/useGoogleAuth';

/** Hidden entirely when no Google client ID is configured for this platform. */
export function GoogleButton() {
  const { signInWithGoogle, isReady, isSigningIn, error } = useGoogleAuth();
  if (!isReady) return null;
  return (
    <YStack gap="$3">
      <XStack alignItems="center" gap="$3">
        <Separator borderColor="$borderColor" />
        <Text color="$color10" fontSize="$2">
          or
        </Text>
        <Separator borderColor="$borderColor" />
      </XStack>
      <Button size="$5" borderRadius={999} variant="outlined" onPress={signInWithGoogle} disabled={isSigningIn} icon={isSigningIn ? <Spinner /> : undefined}>
        Continue with Google
      </Button>
      {error ? (
        <Paragraph color="$red10" role="alert">
          {error}
        </Paragraph>
      ) : null}
    </YStack>
  );
}
