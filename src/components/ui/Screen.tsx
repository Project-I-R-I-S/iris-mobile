import { ReactNode } from 'react';
import { KeyboardAvoidingView, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { H2, Paragraph, XStack, YStack } from 'tamagui';
import { FormScrollView } from './FormScrollView';

interface ScreenProps {
  title: string;
  subtitle?: string;
  /** Rendered to the right of the title (e.g. a settings button). */
  headerRight?: ReactNode;
  /** Rendered under the title, above the scrolling content (e.g. the date switcher). */
  toolbar?: ReactNode;
  /** Pinned to the bottom, above the tab bar (primary action). Content scrolls clear of it. */
  footer?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  children: ReactNode;
}

/**
 * Standard tab screen: large title header, optional toolbar, scrolling body
 * with pull-to-refresh, optional pinned footer action. Replaces the stock
 * navigator header so each screen has exactly one title.
 */
export function Screen({
  title,
  subtitle,
  headerRight,
  toolbar,
  footer,
  refreshing = false,
  onRefresh,
  children,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
    <YStack flex={1} backgroundColor="$background">
      <YStack paddingTop={insets.top + 12} paddingHorizontal="$4" paddingBottom="$2" gap="$3">
        <XStack alignItems="center" justifyContent="space-between" gap="$3">
          <YStack flex={1} gap="$1">
            {subtitle ? (
              <Paragraph color="$color10" size="$3">
                {subtitle}
              </Paragraph>
            ) : null}
            <H2 fontWeight="700" letterSpacing={-0.5}>
              {title}
            </H2>
          </YStack>
          {headerRight}
        </XStack>
        {toolbar}
      </YStack>
      <FormScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: footer ? 112 : 32, gap: 12 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined
        }
      >
        {children}
      </FormScrollView>
      {footer ? (
        <YStack position="absolute" left={0} right={0} bottom={0} padding="$4" backgroundColor="transparent">
          {footer}
        </YStack>
      ) : null}
    </YStack>
    </KeyboardAvoidingView>
  );
}
