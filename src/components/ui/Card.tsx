import { styled, YStack } from 'tamagui';

/** The one surface style used for every grouped block of content. */
export const Card = styled(YStack, {
  name: 'IrisCard',
  backgroundColor: '$color2',
  borderColor: '$borderColor',
  borderWidth: 1,
  borderRadius: '$6',
  padding: '$4',
  gap: '$3',
  variants: {
    pressable: {
      true: {
        pressStyle: { backgroundColor: '$color3', scale: 0.99 },
        hoverStyle: { backgroundColor: '$color3' },
        cursor: 'pointer',
      },
    },
  } as const,
});
