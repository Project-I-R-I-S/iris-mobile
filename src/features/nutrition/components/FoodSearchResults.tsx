import { Search } from '@tamagui/lucide-icons';
import { Paragraph, Separator, Spinner, Text, XStack, YStack } from 'tamagui';

import { getErrorMessage } from '@/utils/errors';
import { formatNumber } from '@/utils/format';

import { FoodSearchResult } from '../types';
import { SourceBadge } from './SourceBadge';

interface Props {
  loading: boolean;
  loadingMore: boolean;
  error: unknown;
  results: FoodSearchResult[] | undefined;
  onSelect: (result: FoodSearchResult) => void;
  limit?: number;
  /** Shown when nothing matches. */
  emptyHint?: string;
}

/** Hybrid search results with a source badge and the first portion's calories. */
export function FoodSearchResults({
  loading,
  loadingMore,
  error,
  results,
  onSelect,
  limit = 10,
  emptyHint = 'No matches. Keep typing, or fill in the details below.',
}: Props) {
  if (loading) {
    return (
      <XStack gap="$2" alignItems="center" paddingVertical="$2">
        <Spinner size="small" />
        <Paragraph size="$3" color="$color10">
          Searching…
        </Paragraph>
      </XStack>
    );
  }
  if (error && !results) {
    return (
      <Paragraph size="$3" color="$color10">
        {getErrorMessage(error, 'Search is unavailable right now. Enter the details by hand.')}
      </Paragraph>
    );
  }
  if (!results || results.length === 0) {
    return loadingMore ? null : (
      <XStack gap="$2" alignItems="center">
        <Search size={14} color="$color10" />
        <Paragraph size="$3" color="$color10" flex={1}>
          {emptyHint}
        </Paragraph>
      </XStack>
    );
  }
  return (
    <YStack borderWidth={1} borderColor="$borderColor" borderRadius="$5" overflow="hidden" backgroundColor="$color2">
      {results.slice(0, limit).map((r, i) => {
        const portion = r.portions?.[0];
        const kcal =
          r.calories != null && portion
            ? (Number(r.calories) * portion.amount) / (Number(r.baseServingSize) || 100)
            : null;
        return (
          <YStack key={r.sourceId}>
            {i > 0 ? <Separator borderColor="$borderColor" /> : null}
            <XStack
              padding="$3"
              gap="$3"
              alignItems="center"
              onPress={() => onSelect(r)}
              pressStyle={{ backgroundColor: '$color3' }}
              hoverStyle={{ backgroundColor: '$color3' }}
              cursor="pointer"
              role="button"
              aria-label={`Use ${r.name}`}
            >
              <YStack flex={1} gap={2}>
                <Text fontWeight="600" numberOfLines={2}>
                  {r.name}
                </Text>
                <XStack gap="$2" alignItems="center" flexWrap="wrap">
                  <SourceBadge source={r.source} />
                  {r.brand ? (
                    <Text fontSize="$2" color="$color10" numberOfLines={1}>
                      {r.brand}
                    </Text>
                  ) : null}
                </XStack>
              </YStack>
              {kcal != null && portion ? (
                <YStack alignItems="flex-end" maxWidth={130}>
                  <Text fontWeight="600" fontVariant={['tabular-nums']}>
                    {formatNumber(kcal)} kcal
                  </Text>
                  <Text fontSize="$1" color="$color10" numberOfLines={1}>
                    {portion.label}
                  </Text>
                </YStack>
              ) : null}
            </XStack>
          </YStack>
        );
      })}
      {loadingMore ? (
        <XStack gap="$2" alignItems="center" padding="$3" borderTopWidth={1} borderColor="$borderColor">
          <Spinner size="small" />
          <Text fontSize="$2" color="$color10">
            Checking packaged foods and USDA…
          </Text>
        </XStack>
      ) : null}
    </YStack>
  );
}
