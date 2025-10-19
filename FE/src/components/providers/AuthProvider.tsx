"use client";

import { PropsWithChildren, useEffect } from "react";
import { setAuthToken, setTokenRefresher } from "@/lib/axios";
import { tokenStorage } from "@/lib/auth-storage";
import { refreshAccessToken } from "@/lib/auth-refresh";

export default function AuthProvider({ children }: PropsWithChildren) {
  useEffect(() => {
    // Initialize from storage
    const token = tokenStorage.getAccessToken();
    if (token) setAuthToken(token);

    // Wire the refresher
    setTokenRefresher(async () => {
      const newToken = await refreshAccessToken();
      if (newToken) {
        setAuthToken(newToken);
      } else {
        setAuthToken(null);
      }
      return newToken;
    });
  }, []);

  return children as any;
}
