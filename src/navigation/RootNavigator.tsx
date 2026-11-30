import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { CloudOff } from '@tamagui/lucide-icons';
import { Button, Spinner, YStack } from 'tamagui';

import { useAuth } from '@/auth/AuthContext';
import { EmptyState } from '@/components/ui/EmptyState';
import { AddFoodScreen } from '@/features/nutrition/screens/AddFoodScreen';
import { MyFoodsScreen } from '@/features/nutrition/screens/MyFoodsScreen';
import { RecipeBuilderScreen } from '@/features/nutrition/screens/RecipeBuilderScreen';
import { SettingsScreen } from '@/features/settings/screens/SettingsScreen';
import { AddSleepScreen } from '@/features/sleep/screens/AddSleepScreen';
import { AddWeightScreen } from '@/features/weight/screens/AddWeightScreen';
import { DateProvider } from '@/state/DateContext';

import { AuthNavigator } from './AuthNavigator';
import { MainTabNavigator } from './MainTabNavigator';
import { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const { isAuthenticated, isLoading, isOffline, retryRestore, logout } = useAuth();

  if (isLoading) {
    return (
      <YStack flex={1} justifyContent="center" alignItems="center" backgroundColor="$background">
        <Spinner size="large" color="$green10" />
      </YStack>
    );
  }

  if (isOffline) {
    return (
      <YStack flex={1} justifyContent="center" backgroundColor="$background" padding="$4">
        <EmptyState
          icon={CloudOff}
          title="Can't reach I.R.I.S"
          body="You're still signed in. Check your connection, then try again."
          action={
            <YStack gap="$2" alignItems="center">
              <Button theme="accent" onPress={retryRestore}>
                Try again
              </Button>
              <Button chromeless size="$3" onPress={logout}>
                Sign out
              </Button>
            </YStack>
          }
        />
      </YStack>
    );
  }

  if (!isAuthenticated) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Auth" component={AuthNavigator} />
      </Stack.Navigator>
    );
  }

  return (
    <DateProvider>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Main" component={MainTabNavigator} />
        <Stack.Group screenOptions={{ presentation: 'modal', headerShown: true, headerShadowVisible: false }}>
          <Stack.Screen name="AddFood" component={AddFoodScreen} options={{ title: 'Log food' }} />
          <Stack.Screen name="AddWeight" component={AddWeightScreen} options={{ title: 'Log weight' }} />
          <Stack.Screen name="AddSleep" component={AddSleepScreen} options={{ title: 'Log sleep' }} />
          <Stack.Screen name="RecipeBuilder" component={RecipeBuilderScreen} options={{ title: 'New recipe' }} />
        </Stack.Group>
        <Stack.Screen name="MyFoods" component={MyFoodsScreen} options={{ headerShown: true, title: 'My foods', headerShadowVisible: false }} />
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ headerShown: true, title: 'Settings', headerShadowVisible: false }}
        />
      </Stack.Navigator>
    </DateProvider>
  );
}
