import { BarChart3, Bell, CircleDollarSign, ClipboardList, FileText, Home, LogOut, Menu, MessageCircle, Mic, Package, Settings, Store, Users, WalletCards, Zap } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Button } from "../ui/button";
import { useAuthStore } from "../../store/auth-store";
import { apiPost } from "../../lib/api";
import { appRoutes, navigate } from "../../lib/routing";
import { cn } from "../../lib/utils";
import { useT, type TranslationKey } from "../../lib/i18n";

const iconByLabel = {
  Dashboard: Home,
  Farmers: Users,
  Arrivals: ClipboardList,
  Sales: CircleDollarSign,
  Payments: WalletCards,
  Crates: Package,
  Buyers: Store,
  Reports: FileText,
  "Voice Entries": Mic,
  Chat: MessageCircle,
  "My Maal": ClipboardList,
  "Market Rates": BarChart3,
  Orders: Store,
  "Purchase History": FileText,
  Users,
  "APMC Reports": FileText,
  Settings
};

export function AppShell({ children }: { children: ReactNode }) {
  const { language, setLanguage, user, logout } = useAuthStore();
  const t = useT();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menu = useMemo(() => appRoutes.filter((item) => user?.role && item.roles.includes(user.role)), [user?.role]);
  const currentPath = window.location.pathname;
  const activeRoute = menu.find((item) => currentPath === item.path || currentPath.startsWith(`${item.path}/`))?.path;

  useEffect(() => {
    setIsMenuOpen(false);
  }, [currentPath]);

  function goTo(path: string) {
    navigate(path);
    setIsMenuOpen(false);
  }

  async function handleLogout() {
    try {
      await apiPost("/auth/logout", {});
    } catch {
      // ignore
    }
    logout();
  }

  const sidebar = (
    <>
      {/* Logo */}
      <div className="mb-5 px-1">
        <div className="flex items-center gap-3 py-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-leaf text-white shadow-lg shadow-leaf/25">
            <Zap className="h-[18px] w-[18px]" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-leaf">Digital APMC</p>
            <h1 className="text-base font-extrabold text-ink tracking-tight">APMC OS</h1>
          </div>
        </div>
        <div className="mt-3 rounded-xl bg-field border border-line px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-soil">{t("activeMandi")}</p>
          <p className="text-sm font-bold text-ink mt-0.5">{t("mandiContext")}</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="space-y-1">
        {menu.map((item) => {
          const Icon = iconByLabel[item.label as keyof typeof iconByLabel] ?? Home;
          const isActive = activeRoute === item.path;
          return (
            <button
              key={item.path}
              onClick={() => goTo(item.path)}
              className={cn(
                "flex h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold transition-all duration-200",
                isActive
                  ? "bg-leaf/10 text-leaf border border-leaf/20 shadow-sm"
                  : "text-soil hover:bg-field hover:text-ink"
              )}
            >
              <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-leaf" : "text-soil")} />
              {t(routeLabelKey(item.label))}
            </button>
          );
        })}
      </nav>

      {/* Rush Mode Footer */}
      <div className="lg:absolute lg:bottom-5 lg:left-4 lg:right-4 mt-6">
        <div className="rounded-xl border border-spice/20 bg-spice/10 p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-spice">{t("rushMode")}</p>
          <p className="mt-1 text-xs font-semibold text-spice/90 leading-relaxed">{t("rushModeText")}</p>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-field">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line bg-paper px-4 py-5 lg:block">
        {sidebar}
      </aside>

      <main className="lg:pl-64">
        {/* Header */}
        <header className="sticky top-0 z-10 border-b border-line bg-paper/95 px-4 backdrop-blur-md lg:px-8">
          <div className="flex min-h-14 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Button
                className="h-9 w-9 shrink-0 bg-transparent px-0 text-soil hover:bg-field hover:text-ink border-0 shadow-none ring-0 lg:hidden"
                aria-label="Menu"
                aria-expanded={isMenuOpen}
                onClick={() => setIsMenuOpen((v) => !v)}
              >
                <Menu className="h-5 w-5" />
              </Button>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-soil uppercase tracking-widest">{t("mandiContext")} · {user?.role ?? "DALAL"}</p>
                <h2 className="truncate text-base font-bold text-ink">{user?.name ?? "Mandi Control Room"}</h2>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                className="h-9 rounded-lg border border-line bg-paper px-3 text-xs font-bold text-soil hover:bg-field hover:text-ink transition-colors"
                onClick={() => setLanguage(language === "en" ? "gu" : "en")}
              >
                {language === "en" ? "ગુ" : "EN"}
              </button>
              <button
                className="h-9 w-9 flex items-center justify-center rounded-lg border border-line bg-paper text-soil hover:bg-field hover:text-ink transition-colors"
                aria-label={t("notifications")}
              >
                <Bell className="h-4 w-4" />
              </button>
              <button
                className="h-9 w-9 flex items-center justify-center rounded-lg border border-line bg-paper text-soil hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors"
                aria-label={t("logout")}
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Mobile horizontal nav */}
          <nav className="flex gap-2 overflow-x-auto pb-3 lg:hidden">
            {menu.map((item) => {
              const Icon = iconByLabel[item.label as keyof typeof iconByLabel] ?? Home;
              return (
                <button
                  key={item.path}
                  onClick={() => goTo(item.path)}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors",
                    activeRoute === item.path
                      ? "bg-leaf text-white"
                      : "bg-field text-soil hover:bg-line/60"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t(routeLabelKey(item.label))}
                </button>
              );
            })}
          </nav>

          {isMenuOpen ? (
            <div className="fixed inset-0 top-14 z-20 bg-ink/30 backdrop-blur-sm lg:hidden" onClick={() => setIsMenuOpen(false)}>
              <aside className="h-[calc(100vh-3.5rem)] w-72 max-w-[86vw] overflow-y-auto border-r border-line bg-paper px-4 py-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
                {sidebar}
              </aside>
            </div>
          ) : null}
        </header>

        <div className="px-4 py-6 sm:py-7 lg:px-8">{children}</div>
      </main>
    </div>
  );
}

function routeLabelKey(label: string): TranslationKey {
  const map: Record<string, TranslationKey> = {
    Dashboard: "dashboard",
    Farmers: "farmers",
    Arrivals: "arrivals",
    Sales: "sales",
    Payments: "payments",
    Buyers: "buyers",
    Reports: "reports",
    "Voice Entries": "voiceEntries",
    Crates: "crates",
    Chat: "chat",
    "My Maal": "arrivals",
    "Market Rates": "productDemand",
    Orders: "buyers",
    "Purchase History": "reports",
    Users: "farmers",
    "APMC Reports": "reports",
    Settings: "reports"
  };
  return map[label] ?? "dashboard";
}
