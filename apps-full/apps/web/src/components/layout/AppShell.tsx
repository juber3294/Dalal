import {
  BarChart3,
  Bell,
  CircleDollarSign,
  ClipboardList,
  FileText,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  Mic,
  Package,
  Settings,
  Sparkles,
  Store,
  Users,
  WalletCards
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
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
  const menu = useMemo(
    () => appRoutes.filter((item) => user?.role && item.roles.includes(user.role)),
    [user?.role]
  );
  const currentPath = window.location.pathname;
  const activeRoute = menu.find(
    (item) => currentPath === item.path || currentPath.startsWith(`${item.path}/`)
  )?.path;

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

  const initials = (user?.name ?? "U")
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const sidebar = (
    <div className="relative flex h-full flex-col text-white">
      {/* Brand */}
      <div className="px-2">
        <div className="flex items-center gap-3 py-1">
          <div className="relative grid h-10 w-10 place-items-center rounded-xl bg-grad-accent text-ink shadow-glow">
            <Sparkles className="h-[18px] w-[18px]" strokeWidth={2.4} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
              Digital APMC
            </p>
            <h1 className="font-display text-[17px] font-bold tracking-tightest text-white">
              Mandi OS
            </h1>
          </div>
        </div>
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/50">
            {t("activeMandi")}
          </p>
          <p className="mt-1 text-sm font-semibold text-white">{t("mandiContext")}</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="mt-6 space-y-1 px-1">
        {menu.map((item) => {
          const Icon = iconByLabel[item.label as keyof typeof iconByLabel] ?? Home;
          const isActive = activeRoute === item.path;
          return (
            <button
              key={item.path}
              onClick={() => goTo(item.path)}
              className={cn(
                "group relative flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-[13.5px] font-semibold transition-all duration-200",
                isActive
                  ? "bg-white/[0.06] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
                  : "text-white/60 hover:bg-white/[0.04] hover:text-white"
              )}
            >
              {isActive ? (
                <span className="absolute -left-1 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-accent shadow-glow" />
              ) : null}
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0 transition",
                  isActive ? "text-accent" : "text-white/50 group-hover:text-white"
                )}
                strokeWidth={2.2}
              />
              {t(routeLabelKey(item.label))}
            </button>
          );
        })}
      </nav>

      {/* Rush mode / user card */}
      <div className="mt-auto space-y-3 px-1 pt-6">
        <div className="rounded-2xl border border-spice/30 bg-gradient-to-br from-spice/15 to-spice/5 p-3.5">
          <div className="flex items-center gap-2">
            <span className="grid h-6 w-6 place-items-center rounded-md bg-spice/20 text-spice">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-spice">
              {t("rushMode")}
            </p>
          </div>
          <p className="mt-1.5 text-[12.5px] font-medium leading-snug text-white/80">
            {t("rushModeText")}
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-grad-primary text-[12px] font-bold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-white">
              {user?.name ?? "Signed in"}
            </p>
            <p className="truncate text-[11px] font-medium uppercase tracking-widest text-white/50">
              {user?.role ?? "USER"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-field">
      {/* Desktop sidebar (dark) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] bg-ink px-4 py-6 lg:block">
        <div className="absolute inset-0 bg-noise" aria-hidden />
        <div className="absolute inset-x-0 top-0 h-40 bg-[radial-gradient(circle_at_20%_0%,rgba(99,102,241,0.35),transparent_60%)]" aria-hidden />
        <div className="relative h-full">{sidebar}</div>
      </aside>

      <main className="lg:pl-[264px]">
        {/* Header */}
        <header className="sticky top-0 z-20 border-b border-line bg-paper/85 backdrop-blur-xl">
          <div className="flex min-h-16 items-center justify-between gap-3 px-4 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-white text-soil transition hover:bg-field hover:text-ink lg:hidden"
                aria-label="Menu"
                aria-expanded={isMenuOpen}
                onClick={() => setIsMenuOpen((v) => !v)}
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-[10.5px] font-bold uppercase tracking-[0.18em] text-soil">
                  {t("mandiContext")} · {user?.role ?? "DALAL"}
                </p>
                <h2 className="truncate font-display text-lg font-bold text-ink tracking-tightest">
                  {user?.name ?? "Mandi Control Room"}
                </h2>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                className="h-10 rounded-xl border border-line bg-white px-3.5 text-xs font-bold text-soil transition hover:border-leaf/40 hover:bg-leaf-soft hover:text-leaf"
                onClick={() => setLanguage(language === "en" ? "gu" : "en")}
              >
                {language === "en" ? "ગુ" : "EN"}
              </button>
              <button
                className="relative grid h-10 w-10 place-items-center rounded-xl border border-line bg-white text-soil transition hover:border-leaf/40 hover:bg-leaf-soft hover:text-leaf"
                aria-label={t("notifications")}
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-danger" />
              </button>
              <button
                className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-white text-soil transition hover:border-danger/40 hover:bg-danger/8 hover:text-danger"
                aria-label={t("logout")}
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Mobile horizontal nav */}
          <nav className="flex gap-2 overflow-x-auto px-4 pb-3 lg:hidden">
            {menu.map((item) => {
              const Icon = iconByLabel[item.label as keyof typeof iconByLabel] ?? Home;
              return (
                <button
                  key={item.path}
                  onClick={() => goTo(item.path)}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors",
                    activeRoute === item.path
                      ? "bg-ink text-white shadow-command"
                      : "border border-line bg-white text-soil hover:bg-field"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t(routeLabelKey(item.label))}
                </button>
              );
            })}
          </nav>

          {/* Mobile drawer */}
          {isMenuOpen ? (
            <div
              className="fixed inset-0 top-0 z-30 bg-ink/60 backdrop-blur-sm lg:hidden"
              onClick={() => setIsMenuOpen(false)}
            >
              <aside
                className="relative h-full w-72 max-w-[86vw] overflow-y-auto bg-ink px-4 py-6 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="absolute inset-0 bg-noise" aria-hidden />
                <div className="relative h-full">{sidebar}</div>
              </aside>
            </div>
          ) : null}
        </header>

        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:py-8 lg:px-8">{children}</div>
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
