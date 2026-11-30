import { YStack } from 'tamagui';

interface ProgressBarProps {
  progress: number;
  color: string;
  height?: number;
}

export function ProgressBar({ progress, color, height = 8 }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0)) * 100;
  return (
    <YStack height={height} borderRadius={height} backgroundColor="$color4" overflow="hidden">
      <YStack height="100%" width={`${pct}%`} borderRadius={height} backgroundColor={`$${color}` as never} />
    </YStack>
  );
}
