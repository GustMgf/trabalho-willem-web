import { useMemo, useState } from "react";

import { AuthContext } from "./authContextValue";
import { clearSession, getStoredToken, getStoredUser, saveSession } from "../services/authStorage";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => getStoredUser());

  function login(sessionToken, sessionUser) {
    saveSession(sessionToken, sessionUser);
    setToken(sessionToken);
    setUser(sessionUser);
  }

  function logout() {
    clearSession();
    setToken(null);
    setUser(null);
  }

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      login,
      logout,
    }),
    [token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
