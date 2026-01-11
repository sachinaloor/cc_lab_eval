import React, { createContext, useContext, useState, useEffect } from "react";
import { login as apiLogin, signup as apiSignup, validateToken } from "@/lib/api";

interface User {
  id: string;
  email: string;
  name: string;
  role?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (name: string, email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("token");
      if (token) {
        try {
          const res = await validateToken();
          if (res && res.valid && res.user) {
            setUser(res.user);
          } else {
            localStorage.removeItem("token");
          }
        } catch {
          localStorage.removeItem("token");
        }
      }
      setIsLoading(false);
    };
    checkAuth();
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const res = await apiLogin({ email, password });
      if (res.token) {
        localStorage.setItem("token", res.token);
        setUser(res.user);
        return {};
      }
      return { error: "Login failed" };
    } catch (err: any) {
      // Extract error message from API response
      let msg = "Login failed";
      if (err.message && err.message.includes("API call failed")) {
        // Try to parse the JSON error if possible, or just show the text
        msg = err.message.split(": ")[1] || msg;
      }
      return { error: msg };
    }
  };

  const signUp = async (name: string, email: string, password: string) => {
    try {
      const res = await apiSignup({ name, email, password });
      if (res.token) {
        localStorage.setItem("token", res.token);
        setUser(res.user);
        return {};
      }
      return { error: "Signup failed" };
    } catch (err: any) {
      let msg = "Signup failed";
      if (err.message && err.message.includes("API call failed")) {
        msg = err.message.split(": ")[1] || msg;
      }
      return { error: msg };
    }
  };

  const signOut = () => {
    setUser(null);
    localStorage.removeItem("token");
    // Optional: redirect to login
    window.location.href = "/auth";
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
