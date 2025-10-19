import apiClient from "./axios";
import { tokenStorage } from "./auth-storage";

type RefreshResponse = {
  accessToken: string;
  refreshToken?: string;
};

export async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) return null;
  try {
    const res = await apiClient.post<RefreshResponse>("/auth/refresh", {
      refreshToken,
    });
    const newAccess =
      (res as any)?.data?.accessToken ?? (res as any)?.accessToken;
    const newRefresh =
      (res as any)?.data?.refreshToken ?? (res as any)?.refreshToken;
    if (newAccess) {
      tokenStorage.setTokens(newAccess, newRefresh ?? undefined);
      return newAccess;
    }
    return null;
  } catch {
    tokenStorage.clearTokens();
    return null;
  }
}
