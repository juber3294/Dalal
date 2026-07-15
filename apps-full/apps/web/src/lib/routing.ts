import type { Role } from "../store/auth-store";

export type AppRoute = {
  path: string;
  label: string;
  roles: Role[];
};

export const routeByRole: Record<Role, string> = {
  DALAL: "/dalal/dashboard",
  STAFF: "/dalal/dashboard",
  FARMER: "/farmer/dashboard",
  BUYER: "/buyer/dashboard",
  APMC_ADMIN: "/admin/dashboard",
  SUPER_ADMIN: "/admin/dashboard"
};

export const appRoutes: AppRoute[] = [
  { path: "/dalal/dashboard", label: "Dashboard", roles: ["DALAL", "STAFF"] },
  { path: "/dalal/farmers", label: "Farmers", roles: ["DALAL", "STAFF"] },
  { path: "/dalal/arrivals", label: "Arrivals", roles: ["DALAL", "STAFF"] },
  { path: "/dalal/sales", label: "Sales", roles: ["DALAL", "STAFF"] },
  { path: "/dalal/payments", label: "Payments", roles: ["DALAL", "STAFF"] },
  { path: "/dalal/crates", label: "Crates", roles: ["DALAL", "STAFF"] },
  { path: "/dalal/buyers", label: "Buyers", roles: ["DALAL", "STAFF"] },
  { path: "/dalal/reports", label: "Reports", roles: ["DALAL", "STAFF"] },
  { path: "/dalal/voice", label: "Voice Entries", roles: ["DALAL", "STAFF"] },
  { path: "/dalal/chat", label: "Chat", roles: ["DALAL", "STAFF"] },
  { path: "/farmer/dashboard", label: "Dashboard", roles: ["FARMER"] },
  { path: "/farmer/maal", label: "My Maal", roles: ["FARMER"] },
  { path: "/farmer/sales", label: "Sales", roles: ["FARMER"] },
  { path: "/farmer/payments", label: "Payments", roles: ["FARMER"] },
  { path: "/farmer/market-rates", label: "Market Rates", roles: ["FARMER"] },
  { path: "/buyer/dashboard", label: "Dashboard", roles: ["BUYER"] },
  { path: "/buyer/orders", label: "Orders", roles: ["BUYER"] },
  { path: "/buyer/purchases", label: "Purchase History", roles: ["BUYER"] },
  { path: "/buyer/payments", label: "Payments", roles: ["BUYER"] },
  { path: "/admin/dashboard", label: "Dashboard", roles: ["APMC_ADMIN", "SUPER_ADMIN"] },
  { path: "/admin/users", label: "Users", roles: ["APMC_ADMIN", "SUPER_ADMIN"] },
  { path: "/admin/reports", label: "APMC Reports", roles: ["APMC_ADMIN", "SUPER_ADMIN"] },
  { path: "/admin/settings", label: "Settings", roles: ["APMC_ADMIN", "SUPER_ADMIN"] }
];

export function navigate(path: string) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function canAccess(path: string, role?: Role) {
  const route = appRoutes.find((item) => item.path === path);
  if (!route || !role) return false;
  return route.roles.includes(role);
}
