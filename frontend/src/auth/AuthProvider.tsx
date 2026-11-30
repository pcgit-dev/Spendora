import { useState, useEffect, useCallback, type ReactNode } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { AuthContext } from "./AuthContext";

import type { AuthUser } from "./types";

import { loginApi, getCurrentUserApi } from "../api/authApi";

import { setAccessToken } from "../api/client";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);

  const queryClient = useQueryClient();

  const logout = useCallback(() => {
    setAccessToken(null);

    setUser(null);

    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    window.addEventListener("spendora:unauthorized", logout);

    return () => {
      window.removeEventListener("spendora:unauthorized", logout);
    };
  }, [logout]);

  async function login(email: string, password: string) {
    logout();

    try {
      // Authenticate user.

      const result = await loginApi({
        email,
        password,
      });

      // Store access token.

      setAccessToken(result.access_token);

      // Retrieve authenticated user details.

      const profile = await getCurrentUserApi();

      setUser(profile);
    } catch (error) {
      logout();

      throw error;
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
