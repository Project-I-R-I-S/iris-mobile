import { Text, XStack, YStack } from 'tamagui';

export interface BarDatum {
  label: string;
  value: number;
}

/** Minimal vertical bar chart (no chart library) with an optional target line. */
export function BarChart({
  data,
  color,
  target,
  height = 120,
  formatValue = (v) => String(Math.round(v)),
}: {
  data: BarDatum[];
  color: string;
  target?: number;
  height?: number;
  formatValue?: (v: number) => string;
}) {
  const max = Math.max(target ?? 0, ...data.map((d) => d.value), 1);
  // Bars and the target line share one scale; the top 16px is kept for value labels.
  const plot = height - 16;
  return (
    <YStack gap="$2">
      <XStack height={height} alignItems="flex-end" gap="$2" position="relative">
        {target ? (
          <YStack
            position="absolute"
            left={0}
            right={0}
            bottom={(target / max) * plot}
            borderTopWidth={1}
            borderStyle="dashed"
            borderColor="$color8"
          />
        ) : null}
        {data.map((d, i) => (
          <YStack key={`${d.label}-${i}`} flex={1} alignItems="center" justifyContent="flex-end" height="100%">
            {d.value > 0 ? (
              <Text fontSize={10} color="$color10" marginBottom={2} fontVariant={['tabular-nums']}>
                {formatValue(d.value)}
              </Text>
            ) : null}
            <YStack
              width="100%"
              maxWidth={28}
              height={Math.max(d.value > 0 ? 4 : 2, (d.value / max) * plot)}
              borderRadius={6}
              backgroundColor={d.value > 0 ? (`$${color}` as never) : '$color4'}
            />
          </YStack>
        ))}
      </XStack>
      <XStack gap="$2">
        {data.map((d, i) => (
          <Text key={`${d.label}-l-${i}`} flex={1} textAlign="center" fontSize="$1" color="$color10">
            {d.label}
          </Text>
        ))}
      </XStack>
    </YStack>
  );
}
