import { create } from "zustand";

type User = {
  id: number;
  phone: string;
  name: string;
  isAdmin: boolean;
  createdAt: string;
};

type AuthState = {
  token: string | null;
  user: User | null;
  setAuth: (token: string, user: User) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>((set) => {
  const token = localStorage.getItem("poket_token");
  const user = localStorage.getItem("poket_user");

  return {
    token: token || null,
    user: user ? JSON.parse(user) : null,
    setAuth: (token, user) => {
      localStorage.setItem("poket_token", token);
      localStorage.setItem("poket_user", JSON.stringify(user));
      set({ token, user });
    },
    logout: () => {
      localStorage.removeItem("poket_token");
      localStorage.removeItem("poket_user");
      set({ token: null, user: null });
    },
  };
});
