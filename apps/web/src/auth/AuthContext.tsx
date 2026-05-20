import { useCallback, useEffect, useMemo, useState } from "react";
import { apiClient } from "../api/client";
import type { User } from "../types/domain";
import { AuthContext } from "./auth-context";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    apiClient
      .me()
      .then((currentUser) => {
        if (mounted) setUser(currentUser);
      })
      .catch(() => {
        if (mounted) setUser(null);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setUser(await apiClient.login(email, password));
  }, []);

  const register = useCallback(async (email: string, password: string) => {
    setUser(await apiClient.register(email, password));
  }, []);

  const logout = useCallback(async () => {
    await apiClient.logout();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, isLoading, login, register, logout }), [isLoading, login, logout, register, user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
