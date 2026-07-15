import { create } from "zustand";

export type Role = "SUPER_ADMIN" | "DALAL" | "FARMER" | "BUYER" | "STAFF" | "APMC_ADMIN";

type AuthState = {
  // Access token is memory-only (never persisted) to limit XSS blast radius; the refresh token
  // lives in an httpOnly cookie the browser manages, invisible to JS entirely. A page reload
  // restores the session via a silent /auth/refresh-token call (see lib/api.ts bootstrapSession).
  token?: string;
  user?: {
    id: string;
    name: string;
    role: Role;
  };
  language: "en" | "gu";
  setSession: (session: { accessToken: string; user: AuthState["user"] }) => void;
  logout: () => void;
  setLanguage: (language: "en" | "gu") => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  token: undefined,
  user: localStorage.getItem("apmc_user") ? JSON.parse(localStorage.getItem("apmc_user") as string) : undefined,
  language: (localStorage.getItem("apmc_language") as "en" | "gu" | null) ?? "en",
  setSession: (session) => {
    localStorage.setItem("apmc_user", JSON.stringify(session.user));
    set({ token: session.accessToken, user: session.user });
  },
  logout: () => {
    localStorage.removeItem("apmc_user");
    set({ token: undefined, user: undefined });
  },
  setLanguage: (language) => {
    localStorage.setItem("apmc_language", language);
    set({ language });
  }
}));
