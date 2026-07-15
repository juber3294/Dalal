import { useState } from "react";
import { ArrowUpRight, Download, IndianRupee, Mic, Package, PackageCheck, ReceiptText, Search, Store, Truck, Users, WalletCards } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { currency } from "../../lib/utils";
import { FarmerTable } from "../farmers/FarmerTable";
import { ArrivalBoard } from "../arrivals/ArrivalBoard";
import { BuyerDemand } from "../buyers/BuyerDemand";
import { MarketRates } from "../market-rates/MarketRates";
import { WhatsAppInbox } from "../whatsapp/WhatsAppInbox";
import { apiGet, downloadPdf } from "../../lib/api";
import { useT } from "../../lib/i18n";
import { navigate } from "../../lib/routing";
import { useAuthStore } from "../../store/auth-store";
import { DigitalDiary } from "../diary/DigitalDiary";

type Summary = {
  todaysArrivalKg?: number;
  todaysArrivalLots?: number;
  todaysSales?: number;
  todaysSaleCount?: number;
  activeFarmers?: number;
  activeBuyers?: number;
  totalFarmers?: number;
  totalDalals?: number;
  totalBuyers?: number;
  pendingPayments?: number;
  commissionEarned?: number;
};

type Sale = {
  id: string;
  billNumber: string;
  createdAt: string;
  totalAmount: string;
  commissionAmount: string;
  paymentStatus: string;
  arrival: { quantity: string; product: { name: string } };
  farmer: { user: { name: string } };
  buyer: { businessName: string };
};

type Hisab = {
  farmer: { user: { name: string; mobile: string }; village: string };
  totalSales: number;
  paid: number;
  remaining: number;
};

function buildLastSevenDaysTrend(sales: Sale[]) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    return date;
  });

  return days.map((date) => {
    const key = date.toDateString();
    const salesForDay = sales.filter((sale) => new Date(sale.createdAt).toDateString() === key);
    return {
      day: date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
      sales: salesForDay.reduce((sum, sale) => sum + Number(sale.totalAmount), 0),
      arrivals: salesForDay.reduce((sum, sale) => sum + Number(sale.arrival.quantity), 0)
    };
  });
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl border border-line bg-paper/95 p-3 shadow-xl backdrop-blur-md">
        <p className="text-[10px] font-bold text-soil uppercase tracking-wider mb-1.5">{label}</p>
        <div className="space-y-1">
          {payload.map((pld: any) => (
            <div key={pld.name || pld.dataKey} className="flex items-center gap-6 justify-between">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: pld.color || pld.fill }} />
                <span className="text-[11px] font-medium text-soil capitalize">{pld.name || pld.dataKey}</span>
              </div>
              <span className="text-xs font-bold text-ink">
                {pld.name === "sales" ? currency(pld.value) : pld.name === "demand" ? `${pld.value} KG` : `${pld.value.toLocaleString("en-IN")} KG`}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

export function Dashboard() {
  const token = useAuthStore((state) => state.token);
  const t = useT();
  const [farmerSearch, setFarmerSearch] = useState("");
  const summary = useQuery({ queryKey: ["dashboard-summary"], queryFn: () => apiGet<Summary>("/dashboard/summary"), enabled: Boolean(token) });
  const sales = useQuery({ queryKey: ["sales"], queryFn: () => apiGet<Sale[]>("/sales"), enabled: Boolean(token) });
  const hisab = useQuery({
    queryKey: ["farmer-hisab", farmerSearch],
    queryFn: () => apiGet<Hisab>(`/diary/hisab?farmer=${encodeURIComponent(farmerSearch)}`),
    enabled: Boolean(token && farmerSearch.trim().length >= 2),
    retry: false
  });

  const stats = [
    { label: t("todayArrival"), value: `${summary.data?.todaysArrivalKg ?? 0} KG`, helper: `${summary.data?.todaysArrivalLots ?? 0} ${t("lotsCheckedIn")}`, icon: PackageCheck, bg: "bg-leaf/10 text-leaf border border-leaf/20" },
    { label: t("todaySales"), value: currency(summary.data?.todaysSales ?? 0), helper: `${summary.data?.todaysSaleCount ?? 0} ${t("completedSales")}`, icon: ReceiptText, bg: "bg-leaf/10 text-leaf border border-leaf/20" },
    { label: t("pendingPayments"), value: currency(summary.data?.pendingPayments ?? 0), helper: t("farmerBuyerLedger"), icon: WalletCards, bg: "bg-spice/10 text-spice border border-spice/20" },
    { label: t("activeFarmers"), value: String(summary.data?.activeFarmers ?? summary.data?.totalFarmers ?? 0), helper: t("dalalScopedFarmers"), icon: Users, bg: "bg-field text-soil border border-line" },
    { label: t("activeBuyers"), value: String(summary.data?.activeBuyers ?? summary.data?.totalBuyers ?? 0), helper: t("hotelsRetailTraders"), icon: Store, bg: "bg-field text-soil border border-line" },
    { label: t("commissionEarned"), value: currency(summary.data?.commissionEarned ?? 0), helper: t("today"), icon: IndianRupee, bg: "bg-leaf/10 text-leaf border border-leaf/20" }
  ];

  const salesTrend = buildLastSevenDaysTrend(sales.data ?? []);

  const productDemand = Object.values((sales.data ?? []).reduce<Record<string, { name: string; demand: number }>>((acc, sale) => {
    const name = sale.arrival.product.name;
    acc[name] = acc[name] ?? { name, demand: 0 };
    acc[name].demand += Number(sale.arrival.quantity);
    return acc;
  }, {})).slice(0, 5);

  const buyerRecovery = Object.values((sales.data ?? []).reduce<Record<string, { buyer: string; due: number; oldest: number }>>((acc, sale) => {
    if (sale.paymentStatus === "PAID") return acc;
    const key = sale.buyer.businessName;
    const age = Math.max(0, Math.floor((Date.now() - new Date(sale.createdAt).getTime()) / 86_400_000));
    acc[key] = acc[key] ?? { buyer: key, due: 0, oldest: 0 };
    acc[key].due += Number(sale.totalAmount);
    acc[key].oldest = Math.max(acc[key].oldest, age);
    return acc;
  }, {})).sort((a, b) => b.due - a.due).slice(0, 4);

  return (
    <div className="space-y-5">
      {/* Hero Banner */}
      <DalalHero summary={summary.data} />

      {/* Loading / Error States */}
      {summary.isLoading ? (
        <div className="flex items-center gap-2 rounded-xl border border-line bg-field p-4 text-sm font-medium text-soil">
          <span className="h-2 w-2 rounded-full bg-leaf animate-pulse" />
          Loading dashboard data...
        </div>
      ) : null}
      {summary.isError ? (
        <Card className="border-rose-100 bg-rose-50/50 p-4 text-sm font-semibold text-rose-600">
          {summary.error.message}
        </Card>
      ) : null}

      {/* Quick Action Command Bar */}
      <QuickActionBar />

      {/* KPI Stats Grid */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {stats.map((stat) => (
          <Card key={stat.label} className="group overflow-hidden p-4 border border-line hover:border-soil/40 shadow-[0_2px_8px_-2px_rgba(0,0,0,0.03)] hover:shadow-md transition-all duration-300 hover:-translate-y-0.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-soil truncate">{stat.label}</p>
                <p className="mt-2 text-xl font-bold tracking-tight text-ink truncate">{stat.value}</p>
                <p className="mt-1 text-[11px] font-semibold text-soil leading-normal truncate">{stat.helper}</p>
              </div>
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all duration-300 ${stat.bg} group-hover:scale-105`}>
                <stat.icon className="h-4 w-4" />
              </div>
            </div>
          </Card>
        ))}
      </section>

      {/* Charts Row */}
      <section className="grid gap-5 xl:grid-cols-[1.4fr_0.6fr]">
        <Card className="p-5 sm:p-6 border border-line shadow-[0_2px_8px_-2px_rgba(0,0,0,0.02)]">
          <div className="mb-5 flex items-center justify-between pb-4 border-b border-line">
            <div>
              <h3 className="text-base font-bold text-ink tracking-tight">{t("salesTrend")}</h3>
              <p className="text-xs font-semibold text-soil mt-0.5">{t("salesTrendCopy")}</p>
            </div>
            <Button
              className="bg-paper text-ink border border-line hover:bg-field font-bold shadow-sm h-8 px-3 text-xs"
              onClick={() => navigate("/dalal/reports")}
            >
              <ArrowUpRight className="h-3.5 w-3.5 mr-1" />
              {t("reports")}
            </Button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesTrend}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="arrivalsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#64748b" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#64748b" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="day" stroke="#94a3b8" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} dy={8} />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} dx={-8} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="sales" name="sales" stroke="#16a34a" strokeWidth={2} fill="url(#salesGrad)" />
                <Area type="monotone" dataKey="arrivals" name="arrivals" stroke="#64748b" strokeWidth={2} fill="url(#arrivalsGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 sm:p-6 border border-line shadow-[0_2px_8px_-2px_rgba(0,0,0,0.02)]">
          <div className="mb-5 pb-4 border-b border-line">
            <h3 className="text-base font-bold text-ink tracking-tight">{t("productDemand")}</h3>
            <p className="text-xs font-semibold text-soil mt-0.5">{t("productDemandCopy")}</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productDemand} barSize={24}>
                <defs>
                  <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#16a34a" />
                    <stop offset="100%" stopColor="#15803d" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} dy={8} />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} dx={-8} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "#f8fafc", opacity: 0.8 }} />
                <Bar dataKey="demand" name="demand" fill="url(#barGrad)" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>

      {/* Operations Row: Farmer Lookup + Buyer Recovery + Crate Tracker */}
      <section className="grid gap-4 xl:grid-cols-3">
        <FarmerHisabLookup value={farmerSearch} onChange={setFarmerSearch} hisab={hisab.data} isLoading={hisab.isLoading} error={hisab.error} />
        <BuyerRecoveryPanel rows={buyerRecovery} />
        <CrateTrackerWidget />
      </section>

      {/* Live Feed: Arrivals + Diary */}
      <section className="grid gap-4 xl:grid-cols-2">
        <ArrivalBoard />
        <DigitalDiary />
      </section>

      {/* Market Intelligence + Farmer Table */}
      <section className="grid gap-4 xl:grid-cols-[1fr_0.75fr]">
        <FarmerTable />
        <div className="space-y-4">
          <BuyerDemand />
          <MarketRates />
          <WhatsAppInbox />
        </div>
      </section>

      {/* Document Quick-Launch Footer */}
      <DocumentQuickLaunch latestSale={(sales.data ?? [])[0]} />
    </div>
  );
}

// ─── Document Quick-Launch ─────────────────────────────────────────────────────

function DocumentQuickLaunch({ latestSale }: { latestSale?: Sale }) {
  const t = useT();
  const [error, setError] = useState("");

  async function handleDownload(type: "farmer" | "buyer") {
    if (!latestSale) return;
    try {
      setError("");
      const slug = type === "farmer" ? "farmer-receipt" : "buyer-invoice";
      await downloadPdf(`/documents/sales/${latestSale.id}/${slug}.pdf`, `${slug}-${latestSale.billNumber}.pdf`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed");
    }
  }

  const cards = [
    {
      label: t("farmerReceipt"),
      helper: latestSale ? `${latestSale.billNumber} · ${latestSale.farmer.user.name}` : "No sales yet",
      onClick: () => handleDownload("farmer"),
      disabled: !latestSale
    },
    {
      label: t("buyerInvoice"),
      helper: latestSale ? `${latestSale.billNumber} · ${latestSale.buyer.businessName}` : "No sales yet",
      onClick: () => handleDownload("buyer"),
      disabled: !latestSale
    },
    {
      label: t("paymentReminder"),
      helper: t("pdfWhatsappReady"),
      onClick: () => navigate("/dalal/payments"),
      disabled: false
    }
  ];

  return (
    <section className="space-y-2">
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <button
            key={card.label}
            onClick={card.onClick}
            disabled={card.disabled}
            className="group flex items-center justify-between rounded-xl p-4 border border-line hover:border-leaf/30 bg-paper shadow-[0_2px_8px_-2px_rgba(0,0,0,0.03)] hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 text-left disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line disabled:hover:shadow-[0_2px_8px_-2px_rgba(0,0,0,0.03)] disabled:hover:translate-y-0"
          >
            <div className="min-w-0">
              <p className="font-bold text-ink tracking-tight group-hover:text-ink text-sm">{card.label}</p>
              <p className="text-[11px] font-semibold text-soil mt-0.5 truncate">{card.helper}</p>
            </div>
            <div className="h-9 w-9 shrink-0 flex items-center justify-center rounded-xl bg-leaf/10 text-leaf border border-leaf/20 group-hover:scale-105 group-hover:bg-leaf/15 transition-all duration-300">
              {card.label === t("paymentReminder") ? <Truck className="h-4 w-4" /> : <Download className="h-4 w-4" />}
            </div>
          </button>
        ))}
      </div>
      {error ? <p className="text-xs font-semibold text-rose-500">{error}</p> : null}
    </section>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

function DalalHero({ summary }: { summary?: Summary }) {
  const t = useT();
  return (
    <section className="overflow-hidden rounded-2xl border border-leaf/10 bg-gradient-to-br from-ink via-[#0d1b12] to-slate-950 shadow-xl">
      <div className="grid lg:grid-cols-[1.3fr_0.7fr]">
        {/* Left: Branding + Metrics */}
        <div className="p-7 sm:p-9 lg:p-10 flex flex-col justify-between gap-8">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-leaf/15 border border-leaf/25 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-leaf">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-leaf opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-leaf" />
              </span>
              <Mic className="h-3 w-3" />
              {t("voiceFirst")}
            </div>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-[2rem]">
              {t("heroTitle")}
            </h1>
            <p className="mt-3 text-[13px] leading-relaxed text-slate-300 max-w-md">
              {t("heroCopy")}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <HeroMetric label={t("aajeMaal")} value={`${summary?.todaysArrivalKg ?? 0} KG`} />
            <HeroMetric label={t("aajeVechan")} value={currency(summary?.todaysSales ?? 0)} />
            <HeroMetric label={t("baki")} value={currency(summary?.pendingPayments ?? 0)} accent />
          </div>
        </div>

        {/* Right: Voice Parse Demo */}
        <div className="bg-white/[0.03] border-t lg:border-t-0 lg:border-l border-white/[0.06] p-7 sm:p-9 lg:p-10 flex items-center justify-center">
          <div className="w-full max-w-xs rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-leaf flex items-center gap-1.5">
                <Mic className="h-3.5 w-3.5 animate-pulse" />
                {t("sayThis")}
              </p>
              <span className="text-[9px] font-bold text-slate-500 tracking-widest uppercase">AI Parse</span>
            </div>
            <p className="text-base font-bold text-white leading-snug mb-4">
              "Ahmedbhai Dhrol 50 katta dungri"
            </p>
            <div className="grid gap-2">
              <HeroParse label={t("farmer")} value="Ahmedbhai" />
              <HeroParse label={t("village")} value="Dhrol" />
              <HeroParse label={t("product")} value="Dungri" />
              <HeroParse label={t("qty")} value="50 katta" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroMetric({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`rounded-xl p-4 border transition-all duration-300 hover:scale-[1.02] group ${accent ? "bg-spice/10 border-spice/20 hover:bg-spice/15" : "bg-white/[0.04] border-white/[0.07] hover:bg-white/[0.08]"}`}>
      <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 group-hover:text-leaf transition-colors">{label}</p>
      <p className={`mt-1.5 text-xl font-bold tracking-tight ${accent ? "text-spice" : "text-white"}`}>{value}</p>
    </div>
  );
}

function HeroParse({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2">
      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</span>
      <span className="text-xs font-bold text-leaf">{value}</span>
    </div>
  );
}

// ─── Quick Action Bar ──────────────────────────────────────────────────────────

function QuickActionBar() {
  const t = useT();
  const actions = [
    { label: t("maal"), helper: t("aavyo"), icon: PackageCheck, path: "/dalal/arrivals", color: "leaf" },
    { label: t("vechan"), helper: t("sales"), icon: ReceiptText, path: "/dalal/sales", color: "leaf" },
    { label: t("hisab"), helper: t("search"), icon: WalletCards, path: "/dalal/payments", color: "spice" },
    { label: t("farmers"), helper: t("dalalScopedFarmers"), icon: Users, path: "/dalal/farmers", color: "soil" },
    { label: t("crates"), helper: t("cratesOutstandingCopy"), icon: Package, path: "/dalal/crates", color: "soil" },
  ] as const;

  const colorMap = {
    leaf: { icon: "bg-leaf/10 text-leaf border-leaf/20", card: "hover:border-leaf/30" },
    spice: { icon: "bg-spice/10 text-spice border-spice/20", card: "hover:border-spice/30" },
    soil: { icon: "bg-field text-soil border-line", card: "hover:border-soil/40" },
  };

  return (
    <div className="grid grid-cols-5 gap-3">
      {actions.map((a) => {
        const c = colorMap[a.color];
        return (
          <button
            key={a.path}
            onClick={() => navigate(a.path)}
            className={`group flex flex-col items-center justify-center gap-1.5 rounded-xl border border-line bg-paper p-4 text-center shadow-[0_2px_8px_-2px_rgba(0,0,0,0.03)] hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 ${c.card}`}
          >
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-300 ${c.icon} group-hover:scale-105`}>
              <a.icon className="h-5 w-5" />
            </span>
            <span className="text-sm font-bold text-ink tracking-tight leading-tight">{a.label}</span>
            <span className="hidden sm:block text-[10px] font-semibold text-soil leading-tight">{a.helper}</span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Farmer Hisab Lookup ───────────────────────────────────────────────────────

function FarmerHisabLookup({
  value,
  onChange,
  hisab,
  isLoading,
  error
}: {
  value: string;
  onChange: (value: string) => void;
  hisab?: Hisab;
  isLoading: boolean;
  error: unknown;
}) {
  const t = useT();
  return (
    <Card className="p-5 border border-line shadow-[0_2px_8px_-2px_rgba(0,0,0,0.02)] flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-leaf/10 text-leaf border border-leaf/20 shrink-0">
          <Search className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-sm font-bold text-ink tracking-tight">{t("farmerHisab")}</h3>
          <p className="text-[11px] font-semibold text-soil">{t("farmerHisabCopy")}</p>
        </div>
      </div>
      <div className="flex gap-2 rounded-xl border border-line bg-field/50 p-1.5 focus-within:border-leaf/40 focus-within:ring-2 focus-within:ring-leaf/15 focus-within:bg-paper transition-all duration-300">
        <input
          className="h-8 min-w-0 flex-1 bg-transparent px-2 text-sm outline-none placeholder-soil text-ink font-medium"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={t("farmerPlaceholder")}
        />
        <button className="flex h-8 w-8 items-center justify-center rounded-lg text-soil hover:text-leaf hover:bg-leaf/10 transition-colors shrink-0">
          <Mic className="h-4 w-4" />
        </button>
      </div>
      {isLoading && <p className="text-[11px] font-semibold text-soil animate-pulse">{t("loadingHisab")}</p>}
      {error instanceof Error && value.length >= 2 && <p className="text-[11px] font-bold text-rose-500">{t("farmerNotFound")}</p>}
      {hisab && (
        <div className="space-y-3">
          <div className="grid gap-2 grid-cols-3">
            <HisabMetric label={t("totalMaal")} value={currency(hisab.totalSales)} />
            <HisabMetric label={t("paid")} value={currency(hisab.paid)} />
            <HisabMetric label={t("baki")} value={currency(hisab.remaining)} highlight />
          </div>
          <div className="rounded-xl border border-line bg-field/60 p-3 text-center">
            <p className="text-[11px] font-bold text-soil">
              {hisab.farmer.user.name} <span className="text-line">·</span> {hisab.farmer.village} <span className="text-line">·</span> {hisab.farmer.user.mobile}
            </p>
          </div>
        </div>
      )}
    </Card>
  );
}

function HisabMetric({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-xl p-3 border ${highlight ? "bg-spice/10 border-spice/20" : "bg-field/60 border-line"}`}>
      <p className="text-[9px] font-bold uppercase tracking-wider text-soil">{label}</p>
      <p className={`mt-1 text-xs font-extrabold tracking-tight ${highlight ? "text-spice" : "text-ink"}`}>{value}</p>
    </div>
  );
}

// ─── Buyer Recovery Panel ─────────────────────────────────────────────────────

function BuyerRecoveryPanel({ rows }: { rows: { buyer: string; due: number; oldest: number }[] }) {
  const t = useT();
  return (
    <Card className="p-5 border border-line shadow-[0_2px_8px_-2px_rgba(0,0,0,0.02)] flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-spice/10 text-spice border border-spice/20 shrink-0">
          <WalletCards className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-sm font-bold text-ink tracking-tight">{t("buyerRecovery")}</h3>
          <p className="text-[11px] font-semibold text-soil">{t("buyerRecoveryCopy")}</p>
        </div>
      </div>
      <div className="space-y-2.5">
        {rows.length === 0 ? (
          <div className="rounded-xl bg-leaf/10 text-leaf border border-leaf/20 p-3.5 text-[11px] font-bold text-center">
            {t("noBuyerPressure")}
          </div>
        ) : null}
        {rows.map((row) => (
          <div key={row.buyer} className="flex items-center justify-between gap-3 rounded-xl border border-line hover:border-soil/40 bg-field/40 hover:bg-field p-3 transition-all duration-300">
            <div className="min-w-0">
              <p className="font-bold text-sm text-ink truncate">{row.buyer}</p>
              <span className="text-[10px] font-black uppercase tracking-wider text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 mt-1 inline-block">
                {row.oldest} {t("daysOldestDue")}
              </span>
            </div>
            <div className="text-right shrink-0">
              <p className="font-extrabold text-sm text-rose-600">{currency(row.due)}</p>
              <button
                className="mt-1 text-[10px] font-bold text-leaf hover:text-leaf bg-leaf/10 hover:bg-leaf/15 border border-leaf/20 px-2 py-0.5 rounded-lg transition-all"
                onClick={() => navigate("/dalal/payments")}
              >
                {t("recover")}
              </button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

// ─── Crate Tracker ─────────────────────────────────────────────────────────────

type CrateBalances = {
  farmers: { farmerId: string; farmer: { user: { name: string } }; balance: number }[];
  buyers: { buyerId: string; buyer: { businessName: string }; balance: number }[];
};

function CrateTrackerWidget() {
  const t = useT();
  const token = useAuthStore((state) => state.token);
  const balances = useQuery({ queryKey: ["crate-balances"], queryFn: () => apiGet<CrateBalances>("/crates/balances"), enabled: Boolean(token) });

  const totalFarmerCrates = (balances.data?.farmers ?? []).reduce((sum, f) => sum + f.balance, 0);
  const totalBuyerCrates = (balances.data?.buyers ?? []).reduce((sum, b) => sum + b.balance, 0);

  return (
    <Card
      className="p-5 cursor-pointer border border-line shadow-[0_2px_8px_-2px_rgba(0,0,0,0.02)] hover:border-soil/40 hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 group"
      onClick={() => navigate("/dalal/crates")}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-field text-soil border border-line shrink-0">
            <Package className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-ink tracking-tight">{t("cratesOutstanding")}</h3>
            <p className="text-[11px] font-semibold text-soil">{t("cratesOutstandingCopy")}</p>
          </div>
        </div>
        <ArrowUpRight className="h-4 w-4 text-soil group-hover:text-ink group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
      </div>

      {balances.isLoading && <p className="text-[11px] font-semibold text-soil animate-pulse">Loading...</p>}
      {!balances.isLoading && (
        <div className="grid gap-3 grid-cols-2">
          <div className="rounded-xl border border-line bg-field/60 p-3.5 text-center hover:bg-field transition-colors">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-soil">Farmers</p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight text-ink">{totalFarmerCrates}</p>
          </div>
          <div className="rounded-xl border border-line bg-field/60 p-3.5 text-center hover:bg-field transition-colors">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-soil">Buyers</p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight text-ink">{totalBuyerCrates}</p>
          </div>
        </div>
      )}
    </Card>
  );
}
