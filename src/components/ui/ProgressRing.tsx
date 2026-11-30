import { ReactNode } from 'react';
import Svg, { Circle } from 'react-native-svg';
import { useTheme, YStack } from 'tamagui';

interface ProgressRingProps {
  /** 0..1+; values above 1 render a full ring. */
  progress: number;
  size?: number;
  strokeWidth?: number;
  /** A theme color key, e.g. "orange10". */
  color: string;
  children?: ReactNode;
}

export function ProgressRing({ progress, size = 96, strokeWidth = 9, color, children }: ProgressRingProps) {
  const theme = useTheme();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const stroke = (theme as Record<string, { val: string } | undefined>)[color]?.val ?? theme.color.val;
  const track = theme.color4?.val ?? theme.borderColor.val;

  return (
    <YStack width={size} height={size} alignItems="center" justifyContent="center">
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={track} strokeWidth={strokeWidth} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={stroke}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - clamped)}
        />
      </Svg>
      {children}
    </YStack>
  );
}
