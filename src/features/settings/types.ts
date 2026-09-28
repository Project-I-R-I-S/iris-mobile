// Mirrors the subset of the backend's UpdateUserRequest fields this
// feature edits (com.iris.user.dto.UpdateUserRequest). The backend record
// has more fields (displayName, dateOfBirth, sex, heightCm, dayStartTime,
// dayEndTime, timezone, dailyCalorieGoal) — left out here since this screen
// doesn't edit them yet; add them here if/when it does.
export interface UpdateUserPayload {
  dailyWaterGoalMl?: number;
  dailyCaffeineLimitMg?: number;
}
