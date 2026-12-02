import { Text, XStack } from 'tamagui';

import { FoodSource, SOURCE_LABELS } from '../types';

const COLORS: Record<FoodSource, string> = {
  custom: 'green',
  dish: 'purple',
  core: 'teal',
  indb: 'orange',
  off: 'blue',
  usda: 'gray',
};

/** Small pill telling the user where a result's numbers come from. */
export function SourceBadge({ source }: { source: FoodSource }) {
  const c = COLORS[source] ?? 'gray';
  return (
    <XStack
      paddingHorizontal="$2"
      paddingVertical={2}
      borderRadius={999}
      backgroundColor={`$${c}3` as never}
      borderColor={`$${c}6` as never}
      borderWidth={1}
    >
      <Text fontSize={11} fontWeight="600" color={`$${c}11` as never}>
        {SOURCE_LABELS[source] ?? source}
      </Text>
    </XStack>
  );
}
