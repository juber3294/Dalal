import { lazy, Suspense, useEffect, useState } from "react";
import { AppShell } from "./components/layout/AppShell";
import { Card } from "./components/ui/card";
import { bootstrapSession } from "./lib/api";
import { offlineSyncEngine } from "./lib/offline-sync-engine";
import { canAccess, navigate, routeByRole } from "./lib/routing";
import { type Role, useAuthStore } from "./store/auth-store";
import type { DalalView } from "./features/dalal/DalalWorkspace";

// Each feature screen is its own chunk, only fetched once it's actually needed — the pre-login
// bundle used to ship every role's workspace (dashboard, voice entry, dalal tooling) up front.
const AuthScreen = lazy(() => import("./features/auth/AuthScreen").then((m) => ({ default: m.AuthScreen })));
const Dashboard = lazy(() => import("./features/dashboard/Dashboard").then((m) => ({ default: m.Dashboard })));
const FarmerDashboard = lazy(() => import("./features/roles/RoleDashboards").then((m) => ({ default: m.FarmerDashboard })));
const BuyerDashboard = lazy(() => import("./features/roles/RoleDashboards").then((m) => ({ default: m.BuyerDashboard })));
const AdminDashboard = lazy(() => import("./features/roles/RoleDashboards").then((m) => ({ default: m.AdminDashboard })));
const VoiceEntries = lazy(() => import("./features/voice/VoiceEntries").then((m) => ({ default: m.VoiceEntries })));
const DalalWorkspace = lazy(() => import("./features/dalal/DalalWorkspace").then((m) => ({ default: m.DalalWorkspace })));
const ChatPanel = lazy(() => import("./features/whatsapp/ChatPanel").then((m) => ({ default: m.ChatPanel })));

function RouteFallback() {
  return <div className="grid min-h-[50vh] place-items-center text-sm font-semibold text-slate-500">Loading...</div>;
}

export function App() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const [path, setPath] = useState(window.location.pathname);
  const [bootstrapped, setBootstrapped] = useState(false);

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    // Access token lives in memory only, so a page reload always starts empty — try to restore
    // the session from the httpOnly refresh cookie before deciding whether to show the login screen.
    bootstrapSession().finally(() => setBootstrapped(true));
  }, []);

  useEffect(() => {
    // Runs app-wide (not gated on login) so arrivals/sales/advances queued while offline still
    // drain the moment connectivity returns, even before a session finishes restoring.
    offlineSyncEngine.start();
    return () => offlineSyncEngine.stop();
  }, []);

  useEffect(() => {
    if (!token || !user) return;
    if (path === "/" || path === "/login") navigate(routeByRole[user.role]);
  }, [path, token, user]);

  if (!bootstrapped) return null;
  if (!token || !user) {
    return (
      <Suspense fallback={<RouteFallback />}>
        <AuthScreen />
      </Suspense>
    );
  }

  return (
    <AppShell>
      <RoleGuard path={path} role={user.role}>
        <Suspense fallback={<RouteFallback />}>
          <RouteContent path={path} />
        </Suspense>
      </RoleGuard>
    </AppShell>
  );
}

function RoleGuard({ path, role, children }: { path: string; role: Role; children: React.ReactNode }) {
  if (path === "/" || path === "/login") return children;
  if (!canAccess(path, role)) {
    return (
      <Card className="mx-auto max-w-xl p-6">
        <p className="text-xs font-bold uppercase text-red-600">Access Denied</p>
        <h1 className="mt-2 text-2xl font-black text-ink">You cannot access this page.</h1>
        <p className="mt-2 text-sm text-slate-600">Your current role is {role}. This route belongs to another workspace.</p>
      </Card>
    );
  }
  return <>{children}</>;
}

function RouteContent({ path }: { path: string }) {
  if (path.startsWith("/farmer")) {
    const view = path.endsWith("/maal") ? "maal" : path.endsWith("/sales") ? "sales" : path.endsWith("/payments") ? "payments" : path.endsWith("/market-rates") ? "market-rates" : "dashboard";
    return <FarmerDashboard view={view} />;
  }
  if (path.startsWith("/buyer")) {
    const view = path.endsWith("/orders") ? "orders" : path.endsWith("/purchases") ? "purchases" : path.endsWith("/payments") ? "payments" : "dashboard";
    return <BuyerDashboard view={view} />;
  }
  if (path.startsWith("/admin")) {
    const view = path.endsWith("/users") ? "users" : path.endsWith("/reports") ? "reports" : path.endsWith("/settings") ? "settings" : "dashboard";
    return <AdminDashboard view={view} />;
  }
  if (path === "/dalal/voice") return <VoiceEntries />;
  if (path === "/dalal/chat") return <ChatPanel />;
  if (path.startsWith("/dalal")) {
    const view = path.endsWith("/farmers")
      ? "farmers"
      : path.endsWith("/arrivals")
        ? "arrivals"
        : path.endsWith("/sales")
          ? "sales"
          : path.endsWith("/payments")
            ? "payments"
            : path.endsWith("/crates")
              ? "crates"
              : path.endsWith("/buyers")
                ? "buyers"
                : path.endsWith("/reports")
                  ? "reports"
                  : "dashboard";
    return <DalalWorkspace view={view as DalalView} />;
  }
  return <Dashboard />;
}
