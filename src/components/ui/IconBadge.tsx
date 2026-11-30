import { ComponentType } from 'react';
import { YStack } from 'tamagui';

/** Small tinted circle with an icon; the color identifies the metric (food, water, sleep, weight). */
export function IconBadge({
  icon: Icon,
  color,
  size = 36,
}: {
  icon: ComponentType<{ size?: number; color?: string }>;
  color: string;
  size?: number;
}) {
  return (
    <YStack
      width={size}
      height={size}
      borderRadius={size / 2}
      alignItems="center"
      justifyContent="center"
      backgroundColor={`$${color.replace(/\d+$/, '')}4` as never}
    >
      <Icon size={size * 0.5} color={`$${color}`} />
    </YStack>
  );
}
