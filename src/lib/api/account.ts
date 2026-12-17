import { apiClient } from "@/lib/api-client";

export const MIN_PASSWORD_LENGTH = 8; // same rule as the backend

// The signed-in user changes their own password.
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await apiClient.post("/auth/change-password", { currentPassword, newPassword });
}
