// Mirrors the backend's UpdateUserRequest (com.iris.user.dto.UpdateUserRequest).
// Every field is optional: the API only changes what is sent.
export interface UpdateUserPayload {
  displayName?: string;
  heightCm?: number;
  timezone?: string;
  dailyWaterGoalMl?: number;
  dailyCalorieGoal?: number;
  dailyCaffeineLimitMg?: number;
  dailyFiberGoalG?: number;
}
