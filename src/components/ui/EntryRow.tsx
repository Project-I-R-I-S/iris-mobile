import { Trash2 } from '@tamagui/lucide-icons';
import { ReactNode } from 'react';
import { Button, Text, XStack, YStack } from 'tamagui';

interface EntryRowProps {
  title: string;
  subtitle?: string;
  value?: string;
  valueCaption?: string;
  leading?: ReactNode;
  onPress?: () => void;
  onDelete?: () => void;
  deleteLabel?: string;
}

/** One logged item: tappable to edit, with an explicit delete button. */
export function EntryRow({
  title,
  subtitle,
  value,
  valueCaption,
  leading,
  onPress,
  onDelete,
  deleteLabel = 'Delete entry',
}: EntryRowProps) {
  return (
    <XStack
      alignItems="center"
      gap="$3"
      paddingVertical="$3"
      paddingLeft="$1"
      onPress={onPress}
      cursor={onPress ? 'pointer' : undefined}
      pressStyle={onPress ? { opacity: 0.7 } : undefined}
      role={onPress ? 'button' : undefined}
    >
      {leading}
      <YStack flex={1} gap="$1">
        <Text fontSize="$4" fontWeight="600" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text fontSize="$2" color="$color10" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </YStack>
      {value ? (
        <YStack alignItems="flex-end">
          <Text fontSize="$4" fontWeight="600" fontVariant={['tabular-nums']}>
            {value}
          </Text>
          {valueCaption ? (
            <Text fontSize="$2" color="$color10">
              {valueCaption}
            </Text>
          ) : null}
        </YStack>
      ) : null}
      {onDelete ? (
        <Button
          size="$3"
          circular
          chromeless
          icon={<Trash2 size={18} color="$color10" />}
          onPress={(e) => {
            e.stopPropagation?.();
            onDelete();
          }}
          aria-label={deleteLabel}
        />
      ) : null}
    </XStack>
  );
}
