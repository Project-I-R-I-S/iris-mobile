import { CloudOff } from '@tamagui/lucide-icons';
import { Button, Paragraph, XStack } from 'tamagui';

import { getErrorMessage } from '@/utils/errors';

/** Compact inline failure with a retry, used inside cards and lists. */
export function ErrorState({ error, onRetry, what }: { error: unknown; onRetry: () => void; what: string }) {
  return (
    <XStack alignItems="center" gap="$3" flexWrap="wrap">
      <CloudOff size={18} color="$red10" />
      <Paragraph flex={1} color="$color10" minWidth={160}>
        Couldn&apos;t load {what}. {getErrorMessage(error, '')}
      </Paragraph>
      <Button size="$3" onPress={onRetry}>
        Retry
      </Button>
    </XStack>
  );
}
