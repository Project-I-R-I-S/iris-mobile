import { NavigatorScreenParams } from '@react-navigation/native';

import { FoodEntry, MealType } from '@/features/nutrition/types';
import { SleepEntry } from '@/features/sleep/types';
import { WeightEntry } from '@/features/weight/types';

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Signup: undefined;
};

export type MainTabParamList = {
  Today: undefined;
  Food: undefined;
  Water: undefined;
  Sleep: undefined;
  Weight: undefined;
};

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Main: NavigatorScreenParams<MainTabParamList>;
  /** Without `entry` the form creates; with it, it edits that entry. */
  AddFood: { entry?: FoodEntry; mealType?: MealType } | undefined;
  AddWeight: { entry?: WeightEntry } | undefined;
  AddSleep: { entry?: SleepEntry } | undefined;
  Settings: undefined;
  MyFoods: undefined;
  RecipeBuilder: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
