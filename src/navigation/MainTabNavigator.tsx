import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Droplets, Home, Moon, Scale, Utensils } from '@tamagui/lucide-icons';

import { HydrationScreen } from '@/features/hydration/screens/HydrationScreen';
import { NutritionListScreen } from '@/features/nutrition/screens/NutritionListScreen';
import { DashboardScreen } from '@/features/progress/screens/DashboardScreen';
import { SleepScreen } from '@/features/sleep/screens/SleepScreen';
import { WeightScreen } from '@/features/weight/screens/WeightScreen';

import { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        // Each screen draws its own large title (see components/ui/Screen).
        headerShown: false,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tab.Screen
        name="Today"
        component={DashboardScreen}
        options={{ tabBarIcon: ({ color, size }) => <Home color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Food"
        component={NutritionListScreen}
        options={{ tabBarIcon: ({ color, size }) => <Utensils color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Water"
        component={HydrationScreen}
        options={{ tabBarIcon: ({ color, size }) => <Droplets color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Sleep"
        component={SleepScreen}
        options={{ tabBarIcon: ({ color, size }) => <Moon color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Weight"
        component={WeightScreen}
        options={{ tabBarIcon: ({ color, size }) => <Scale color={color} size={size} /> }}
      />
    </Tab.Navigator>
  );
}
