import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { Keyboard, Platform, ScrollView, ScrollViewProps, TextInput } from 'react-native';

const GAP = 56; // clears the keyboard's suggestion/toolbar row too

/**
 * ScrollView that keeps the focused text field above the on-screen keyboard.
 *
 * Expo SDK 54 draws Android apps edge-to-edge, so the OS no longer resizes or
 * pans the window for the keyboard, and React Native doesn't scroll a focused
 * field into view on its own. When the keyboard opens, this measures the
 * focused input and scrolls just enough to reveal it. Pair it with a
 * KeyboardAvoidingView (behavior="padding") so there is room to scroll into.
 */
export const FormScrollView = forwardRef<ScrollView, ScrollViewProps>(function FormScrollView(
  { onScroll, scrollEventThrottle, ...props },
  ref,
) {
  const scrollRef = useRef<ScrollView>(null);
  const offsetY = useRef(0);
  useImperativeHandle(ref, () => scrollRef.current as ScrollView);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Keyboard.addListener('keyboardDidShow', (e) => {
      const input = TextInput.State.currentlyFocusedInput();
      if (!input || !scrollRef.current) return;
      input.measureInWindow((_x, y, _w, h) => {
        const overlap = y + h + GAP - e.endCoordinates.screenY;
        if (overlap > 0) scrollRef.current?.scrollTo({ y: offsetY.current + overlap, animated: true });
      });
    });
    return () => sub.remove();
  }, []);

  return (
    <ScrollView
      ref={scrollRef}
      keyboardShouldPersistTaps="handled"
      scrollEventThrottle={scrollEventThrottle ?? 16}
      onScroll={(e) => {
        offsetY.current = e.nativeEvent.contentOffset.y;
        onScroll?.(e);
      }}
      {...props}
    />
  );
});
