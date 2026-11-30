import { ReactNode } from 'react';
import { Text, XStack } from 'tamagui';

export function SectionHeader({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <XStack alignItems="center" justifyContent="space-between" marginTop="$2" paddingHorizontal="$1">
      <Text fontSize="$3" fontWeight="600" color="$color10" textTransform="uppercase" letterSpacing={0.8}>
        {title}
      </Text>
      {right}
    </XStack>
  );
}
