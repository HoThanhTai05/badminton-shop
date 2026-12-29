import { createContext, useContext, useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import { authAPI, userAPI } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("smashpro_token"));
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem("smashpro_user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(token));

  const persistAuth = useCallback((nextToken, nextUser) => {
    if (nextToken) {
      localStorage.setItem("smashpro_token", nextToken);
      setToken(nextToken);
    } else {
      localStorage.removeItem("smashpro_token");
      setToken(null);
    }

    if (nextUser) {
      localStorage.setItem("smashpro_user", JSON.stringify(nextUser));
      setUser(nextUser);
    } else {
      localStorage.removeItem("smashpro_user");
      setUser(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!localStorage.getItem("smashpro_token")) {
      setLoading(false);
      return null;
    }
    try {
      const { data } = await userAPI.getMe();
      localStorage.setItem("smashpro_user", JSON.stringify(data));
      setUser(data);
      return data;
    } catch {
      persistAuth(null, null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [persistAuth]);

  useEffect(() => {
    if (token) {
      refreshProfile();
    } else {
      setLoading(false);
    }
  }, [token, refreshProfile]);

  const login = async (identifier, password) => {
    const { data } = await authAPI.login({ identifier, password });
    persistAuth(data.access_token, data.user);
    toast.success(`Chào mừng trở lại, ${data.user.full_name || data.user.username}!`);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await authAPI.register(payload);
    persistAuth(data.access_token, data.user);
    toast.success("Đăng ký thành công! Vui lòng kiểm tra email để xác thực tài khoản.");
    return data.user;
  };

  const handleOAuthToken = async (oauthJwt) => {
    localStorage.setItem("smashpro_token", oauthJwt);
    setToken(oauthJwt);
    const profile = await refreshProfile();
    if (profile) {
      toast.success(`Đăng nhập thành công với ${profile.full_name || profile.email}!`);
    }
    return profile;
  };

  const logout = () => {
    persistAuth(null, null);
    toast.success("Đã đăng xuất khỏi SmashPro.");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.role === "admin",
        login,
        register,
        logout,
        handleOAuthToken,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
