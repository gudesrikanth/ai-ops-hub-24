import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "./api";

const AuthCtx = createContext({
  user: null,
  loading: true,
  devLogin: async () => {},
  googleLogin: () => {},
  logout: async () => {},
  refresh: async () => {},
});

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await api.get("/auth/me");
      setUser(res.data);
    } catch (e) {
      // 401 expected when not logged in; log others for visibility
      if (e?.response?.status && e.response.status !== 401) {
        console.error("auth refresh failed", e);
      }
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const devLogin = useCallback(async (email, name) => {
    const res = await api.post("/auth/dev-login", { email, name });
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const googleLogin = useCallback(() => {
    window.location.href = `${BACKEND_URL}/api/auth/google/login`;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch (e) {
      console.error("logout request failed", e);
    }
    setUser(null);
  }, []);

  return (
    <AuthCtx.Provider value={{ user, loading, devLogin, googleLogin, logout, refresh }}>
      {children}
    </AuthCtx.Provider>
  );
};

export const useAuth = () => useContext(AuthCtx);
