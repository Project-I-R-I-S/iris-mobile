# sleep

Manual sleep logging against `/api/v1/sleep/entries`.

- `types.ts`, `api.ts`, `hooks.ts`: CRUD, range list, latest (`sleepKeys`)
- `screens/SleepScreen.tsx`: last night, 7-day bar chart against an 8 h target, 14-day history
- `screens/AddSleepScreen.tsx`: wake-day chips plus bed/wake time steppers
  (no native date-picker dependency, so it behaves the same on web). A bedtime
  later on the clock than the wake time is treated as the evening before.

Later: sync from HealthKit (iOS) / Health Connect (Android).
