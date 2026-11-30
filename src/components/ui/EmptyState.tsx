import { ComponentType, ReactNode } from 'react';
import { Paragraph, Text, YStack } from 'tamagui';

interface EmptyStateProps {
  icon: ComponentType<{ size?: number; color?: string }>;
  title: string;
  body?: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, body, action }: EmptyStateProps) {
  return (
    <YStack alignItems="center" paddingVertical="$7" paddingHorizontal="$5" gap="$2">
      <YStack
        width={56}
        height={56}
        borderRadius={28}
        backgroundColor="$color3"
        alignItems="center"
        justifyContent="center"
        marginBottom="$2"
      >
        <Icon size={26} color="$color10" />
      </YStack>
      <Text fontSize="$5" fontWeight="600" textAlign="center">
        {title}
      </Text>
      {body ? (
        <Paragraph color="$color10" textAlign="center" maxWidth={300}>
          {body}
        </Paragraph>
      ) : null}
      {action ? <YStack marginTop="$3">{action}</YStack> : null}
    </YStack>
  );
}
