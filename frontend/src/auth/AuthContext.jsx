import React, { createContext, useContext, useState, useMemo } from "react";

export const AuthContext = createContext();


const readSession = () => {
  try {
    const storedUser = localStorage.getItem("user");
    const storedToken = localStorage.getItem("token");

    return {
      user: storedUser ? JSON.parse(storedUser) : null,
      token: storedToken || null,
    };
  } catch (error) {
    console.error("Failed to read session from localStorage:", error);
    return { user: null, token: null };
  }
};

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  const value = useMemo(
    () => ({
      user: session.user,
      token: session.token,
      role: String(session.user?.role || session.user?.user_role || "").toLowerCase(),
      isLoggedIn: Boolean(session.token && session.user),
      isAdmin: String(session.user?.role || session.user?.user_role || "").toLowerCase() === "admin",

      signIn: ({ user, token }) => {
        localStorage.setItem("user", JSON.stringify(user));
        localStorage.setItem("token", token);
        setSession({ user, token });
      },

            signOut: () => {
        localStorage.removeItem("user");
        localStorage.removeItem("token");
        setSession({ user: null, token: null });
      },
    }),
    [session]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  return useContext(AuthContext);
};