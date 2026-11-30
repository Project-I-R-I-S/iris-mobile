import Svg, { Circle, Polyline } from 'react-native-svg';
import { useTheme } from 'tamagui';

/** A small trend line for weight over time (oldest -> newest, left -> right). */
export function Sparkline({ values, width = 300, height = 64, color = 'green10' }: {
  values: number[];
  width?: number;
  height?: number;
  color?: string;
}) {
  const theme = useTheme();
  if (values.length < 2) return null;
  const stroke = (theme as Record<string, { val: string } | undefined>)[color]?.val ?? theme.color.val;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 6;
  const points = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * (width - pad * 2);
    const y = pad + (1 - (v - min) / span) * (height - pad * 2);
    return [x, y] as const;
  });
  const last = points[points.length - 1];
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <Polyline
        points={points.map(([x, y]) => `${x},${y}`).join(' ')}
        fill="none"
        stroke={stroke}
        strokeWidth={2.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Circle cx={last[0]} cy={last[1]} r={4} fill={stroke} />
    </Svg>
  );
}
