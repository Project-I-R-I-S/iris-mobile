import { DarkTheme, DefaultTheme, NavigationContainer, Theme as NavTheme } from '@react-navigation/native';
import { QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TamaguiProvider, Theme, useTheme } from 'tamagui';

import { queryClient } from '@/api/queryClient';
import { AuthProvider } from '@/auth/AuthContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ToastProvider } from '@/components/ui/Toast';
import { RootNavigator } from '@/navigation/RootNavigator';
import tamaguiConfig from './tamagui.config';

/**
 * React Navigation draws its own headers, tab bar and screen backgrounds. Feed
 * it the Tamagui palette so they match the app instead of stock white/blue.
 */
function ThemedNavigation({ dark }: { dark: boolean }) {
  const theme = useTheme();
  const navTheme = useMemo<NavTheme>(() => {
    const base = dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.green10.val,
        background: theme.background.val,
        card: theme.background.val,
        text: theme.color.val,
        border: theme.borderColor.val,
      },
    };
  }, [dark, theme]);

  return (
    <NavigationContainer
      theme={navTheme}
      documentTitle={{ formatter: (_, route) => (route?.name ? `${route.name} · I.R.I.S` : 'I.R.I.S') }}
    >
      <StatusBar style={dark ? 'light' : 'dark'} />
      <ErrorBoundary>
        <RootNavigator />
      </ErrorBoundary>
    </NavigationContainer>
  );
}

export default function App() {
  const colorScheme = useColorScheme();
  const dark = colorScheme === 'dark';
  const themeName = dark ? 'dark' : 'light';

  return (
    <TamaguiProvider config={tamaguiConfig} defaultTheme={themeName}>
      <Theme name={themeName}>
        <SafeAreaProvider>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <ToastProvider>
                <ThemedNavigation dark={dark} />
              </ToastProvider>
            </AuthProvider>
          </QueryClientProvider>
        </SafeAreaProvider>
      </Theme>
    </TamaguiProvider>
  );
}
