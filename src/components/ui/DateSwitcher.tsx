import { ChevronLeft, ChevronRight } from '@tamagui/lucide-icons';
import { Button, Text, XStack } from 'tamagui';

import { useSelectedDate } from '@/state/DateContext';
import { formatDayLabel } from '@/utils/date';

export function DateSwitcher() {
  const { date, timezone, isToday, shift, goToToday } = useSelectedDate();
  return (
    <XStack
      alignItems="center"
      justifyContent="space-between"
      backgroundColor="$color2"
      borderColor="$borderColor"
      borderWidth={1}
      borderRadius={999}
      padding="$1"
    >
      <Button size="$3" circular chromeless icon={ChevronLeft} onPress={() => shift(-1)} aria-label="Previous day" />
      <XStack alignItems="center" gap="$2">
        <Text fontWeight="600" fontSize="$4">
          {formatDayLabel(date, timezone)}
        </Text>
        {!isToday ? (
          <Button size="$2" chromeless onPress={goToToday} paddingHorizontal="$2">
            <Text color="$green10" fontSize="$2" fontWeight="600">
              Back to today
            </Text>
          </Button>
        ) : null}
      </XStack>
      <Button
        size="$3"
        circular
        chromeless
        icon={ChevronRight}
        onPress={() => shift(1)}
        disabled={isToday}
        opacity={isToday ? 0.3 : 1}
        aria-label="Next day"
      />
    </XStack>
  );
}
