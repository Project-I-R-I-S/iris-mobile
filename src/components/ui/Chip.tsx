import { Button } from 'tamagui';

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

export function Chip({ label, selected, onPress }: ChipProps) {
  return (
    <Button
      size="$3"
      borderRadius={999}
      theme={selected ? 'accent' : undefined}
      backgroundColor={selected ? undefined : '$color2'}
      borderColor={selected ? 'transparent' : '$borderColor'}
      borderWidth={1}
      onPress={onPress}
      aria-pressed={selected}
    >
      {label}
    </Button>
  );
}
