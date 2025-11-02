
import { createContext, useContext, useState, useEffect, ReactNode } from "react";

interface User {
  id: string;
  email: string;
  name: string;
  plan: "free" | "premium" | "lifetime";
  createdAt: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  hasAccess: (requiredPlan: "free" | "premium" | "lifetime") => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem("thriveUser");
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const users = JSON.parse(localStorage.getItem("thriveUsers") || "[]");
    const foundUser = users.find(
      (u: { email: string; password: string }) => 
        u.email === email && u.password === password
    );

    if (foundUser) {
      const { password: _, ...userWithoutPassword } = foundUser;
      setUser(userWithoutPassword);
      localStorage.setItem("thriveUser", JSON.stringify(userWithoutPassword));
    } else {
      throw new Error("Invalid credentials");
    }
  };

  const register = async (email: string, password: string, name: string) => {
    const users = JSON.parse(localStorage.getItem("thriveUsers") || "[]");
    
    if (users.find((u: { email: string }) => u.email === email)) {
      throw new Error("Email already registered");
    }

    const newUser = {
      id: Date.now().toString(),
      email,
      password,
      name,
      plan: "free" as const,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    localStorage.setItem("thriveUsers", JSON.stringify(users));

    const { password: _, ...userWithoutPassword } = newUser;
    setUser(userWithoutPassword);
    localStorage.setItem("thriveUser", JSON.stringify(userWithoutPassword));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("thriveUser");
  };

  const hasAccess = (requiredPlan: "free" | "premium" | "lifetime") => {
    if (!user) return false;
    
    const planHierarchy = { free: 0, premium: 1, lifetime: 2 };
    return planHierarchy[user.plan] >= planHierarchy[requiredPlan];
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        hasAccess
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
