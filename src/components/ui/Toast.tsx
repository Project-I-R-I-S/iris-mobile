import { Check, CircleAlert } from '@tamagui/lucide-icons';
import { createContext, ReactNode, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, XStack, YStack } from 'tamagui';

type ToastKind = 'success' | 'error';
interface ToastState {
  id: number;
  message: string;
  kind: ToastKind;
}

const ToastContext = createContext<((message: string, kind?: ToastKind) => void) | null>(null);

/** Lightweight, dependency-free toast for "Saved" / "Couldn't delete" feedback. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(0);

  const show = useCallback((message: string, kind: ToastKind = 'success') => {
    if (timer.current) clearTimeout(timer.current);
    nextId.current += 1;
    setToast({ id: nextId.current, message, kind });
    timer.current = setTimeout(() => setToast(null), kind === 'error' ? 4500 : 2500);
  }, []);

  const value = useMemo(() => show, [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <YStack
          key={toast.id}
          position="absolute"
          left={16}
          right={16}
          top={insets.top + 8}
          alignItems="center"
          pointerEvents="none"
          animation="quick"
          enterStyle={{ opacity: 0, y: -12 }}
          zIndex={100000}
        >
          <XStack
            role="status"
            aria-live="polite"
            alignItems="center"
            gap="$2"
            paddingVertical="$2.5"
            paddingHorizontal="$4"
            borderRadius={999}
            backgroundColor="$color12"
            maxWidth={420}
            shadowColor="#000"
            shadowOpacity={0.2}
            shadowRadius={12}
            shadowOffset={{ width: 0, height: 4 }}
          >
            {toast.kind === 'success' ? (
              <Check size={16} color="$green9" />
            ) : (
              <CircleAlert size={16} color="$red9" />
            )}
            <Text color="$color1" fontWeight="500" fontSize="$3">
              {toast.message}
            </Text>
          </XStack>
        </YStack>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}
