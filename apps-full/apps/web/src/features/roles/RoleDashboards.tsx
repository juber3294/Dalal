import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, ClipboardList, IndianRupee, PackageCheck, ReceiptText, Store, Users, WalletCards } from "lucide-react";
import { Card } from "../../components/ui/card";
import { DataTable } from "../../components/ui/table";
import { Input } from "../../components/ui/input";
import { apiGet } from "../../lib/api";
import { currency } from "../../lib/utils";
import { useAuthStore } from "../../store/auth-store";

type Product = { name: string; unit: string };
type MarketRate = { id: string; product: Product; minPrice: string; maxPrice: string; averagePrice: string; demandLevel: string };
type Arrival = { id: string; arrivalTime: string; quantity: string; unit: string; status: string; product: Product; dalal?: { businessName: string } };
type Sale = {
  id: string;
  createdAt: string;
  sellingRate: string;
  totalAmount: string;
  commissionAmount: string;
  farmerPayableAmount: string;
  arrival: { quantity: string; unit: string; product: Product };
  dalal?: { businessName: string };
};
type Payment = { id: string; amount: string; paymentType: string; status: string; paidAt?: string; createdAt: string };
type Order = { id: string; status: string; totalAmount: string; deliverySlot?: string; items: { id: string; quantity: string; expectedRate: string; product: Product }[]; createdAt: string };
type UserProfile = { id: string; businessName?: string; farmerCode?: string; village?: string; businessType?: string; user: { name: string; mobile: string; status: string }; dalal?: { businessName: string } };

function date(value: string) {
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

function StatCard({ label, value, helper, icon: Icon }: { label: string; value: string; helper: string; icon: typeof PackageCheck }) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase text-slate-500">{label}</p>
          <p className="mt-2 text-xl font-black text-ink">{value}</p>
          <p className="mt-1 text-xs font-medium text-slate-500">{helper}</p>
        </div>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-field text-leaf">
          <Icon className="h-4 w-4" />
        </div>
      </div>
    </Card>
  );
}

function QueryState({ loading, error }: { loading: boolean; error: unknown }) {
  if (loading) return <Card className="p-5 text-sm text-slate-600">Loading latest records...</Card>;
  if (error instanceof Error) return <Card className="p-5 text-sm font-semibold text-red-600">{error.message}</Card>;
  return null;
}

function useToken() {
  return useAuthStore((state) => state.token);
}

export function FarmerDashboard({ view }: { view: "dashboard" | "maal" | "sales" | "payments" | "market-rates" }) {
  const token = useToken();
  const dashboard = useQuery({ queryKey: ["farmer-dashboard"], queryFn: () => apiGet<{ activeProducts: number; totalSales: number; saleCount: number; pendingPayments: number; todaysMarketRates: MarketRate[] }>("/farmer/dashboard"), enabled: Boolean(token) });
  const arrivals = useQuery({ queryKey: ["farmer-arrivals"], queryFn: () => apiGet<Arrival[]>("/farmer/arrivals"), enabled: Boolean(token) });
  const sales = useQuery({ queryKey: ["farmer-sales"], queryFn: () => apiGet<Sale[]>("/farmer/sales"), enabled: Boolean(token) });
  const payments = useQuery({ queryKey: ["farmer-payments"], queryFn: () => apiGet<{ totalSale: number; received: number; pending: number; history: Payment[] }>("/farmer/payments"), enabled: Boolean(token) });
  const rates = useQuery({ queryKey: ["farmer-rates"], queryFn: () => apiGet<MarketRate[]>("/farmer/market-rates"), enabled: Boolean(token) });
  const [filter, setFilter] = useState("");

  const filteredArrivals = useMemo(() => (arrivals.data ?? []).filter((item) => [item.product.name, item.status, date(item.arrivalTime)].join(" ").toLowerCase().includes(filter.toLowerCase())), [arrivals.data, filter]);

  return (
    <div className="space-y-5">
      <QueryState loading={dashboard.isLoading || arrivals.isLoading || sales.isLoading || payments.isLoading || rates.isLoading} error={dashboard.error ?? arrivals.error ?? sales.error ?? payments.error ?? rates.error} />
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="My Active Products" value={String(dashboard.data?.activeProducts ?? 0)} helper="Maal not yet sold" icon={PackageCheck} />
        <StatCard label="Total Sales" value={currency(dashboard.data?.totalSales ?? 0)} helper={`${dashboard.data?.saleCount ?? 0} completed sales`} icon={ReceiptText} />
        <StatCard label="Pending Payments" value={currency(payments.data?.pending ?? dashboard.data?.pendingPayments ?? 0)} helper="Farmer ledger balance" icon={WalletCards} />
        <StatCard label="Today's Market Rates" value={String(dashboard.data?.todaysMarketRates.length ?? 0)} helper="APMC rates available" icon={BarChart3} />
      </section>

      {view === "dashboard" || view === "maal" ? (
        <>
          <div className="max-w-sm"><Input placeholder="Filter by date, product, or status" value={filter} onChange={(event) => setFilter(event.target.value)} /></div>
          <DataTable title="My Maal" description="Simple arrival list for farmer-owned products." rows={filteredArrivals} getKey={(row) => row.id} columns={[
            { key: "product", header: "Product", render: (row) => row.product.name },
            { key: "qty", header: "Quantity", render: (row) => `${Number(row.quantity).toLocaleString("en-IN")} ${row.unit}` },
            { key: "dalal", header: "Dalal", render: (row) => row.dalal?.businessName ?? "-" },
            { key: "status", header: "Status", render: (row) => row.status },
            { key: "date", header: "Date", render: (row) => date(row.arrivalTime) }
          ]} />
        </>
      ) : null}

      {view === "dashboard" || view === "sales" ? <DataTable title="My Sales" rows={sales.data ?? []} getKey={(row) => row.id} columns={[
        { key: "product", header: "Product", render: (row) => row.arrival.product.name },
        { key: "qty", header: "Quantity", render: (row) => `${Number(row.arrival.quantity).toLocaleString("en-IN")} ${row.arrival.unit}` },
        { key: "rate", header: "Sold Rate", render: (row) => currency(Number(row.sellingRate)) },
        { key: "total", header: "Total Amount", render: (row) => currency(Number(row.totalAmount)) },
        { key: "commission", header: "Commission", render: (row) => currency(Number(row.commissionAmount)) },
        { key: "final", header: "Final Amount", render: (row) => currency(Number(row.farmerPayableAmount)) }
      ]} /> : null}

      {view === "payments" ? <PaymentLedger data={payments.data} /> : null}
      {view === "market-rates" ? <MarketRateTable rows={rates.data ?? []} /> : null}
    </div>
  );
}

export function BuyerDashboard({ view }: { view: "dashboard" | "orders" | "purchases" | "payments" }) {
  const token = useToken();
  const dashboard = useQuery({ queryKey: ["buyer-dashboard"], queryFn: () => apiGet<{ todaysOrders: number; monthlyPurchase: number; pendingPayments: number; activeOrders: number }>("/buyer/dashboard"), enabled: Boolean(token) });
  const orders = useQuery({ queryKey: ["buyer-orders"], queryFn: () => apiGet<Order[]>("/buyer/orders"), enabled: Boolean(token) });
  const purchases = useQuery({ queryKey: ["buyer-purchases"], queryFn: () => apiGet<Sale[]>("/buyer/purchases"), enabled: Boolean(token) });
  const payments = useQuery({ queryKey: ["buyer-payments"], queryFn: () => apiGet<{ totalPurchase: number; paid: number; remaining: number; history: Payment[] }>("/buyer/payments"), enabled: Boolean(token) });

  return (
    <div className="space-y-5">
      <QueryState loading={dashboard.isLoading || orders.isLoading || purchases.isLoading || payments.isLoading} error={dashboard.error ?? orders.error ?? purchases.error ?? payments.error} />
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Today's Orders" value={String(dashboard.data?.todaysOrders ?? 0)} helper="Orders created today" icon={ClipboardList} />
        <StatCard label="Monthly Purchase" value={currency(dashboard.data?.monthlyPurchase ?? 0)} helper="Current purchase value" icon={IndianRupee} />
        <StatCard label="Pending Payments" value={currency(dashboard.data?.pendingPayments ?? 0)} helper="Buyer ledger balance" icon={WalletCards} />
        <StatCard label="Active Orders" value={String(dashboard.data?.activeOrders ?? 0)} helper="Open fulfilment" icon={Store} />
      </section>
      {view === "dashboard" || view === "orders" ? <DataTable title="Orders" description="Order management and delivery expectations." rows={orders.data ?? []} getKey={(row) => row.id} columns={[
        { key: "items", header: "Product", render: (row) => row.items.map((item) => item.product.name).join(", ") },
        { key: "qty", header: "Quantity", render: (row) => row.items.map((item) => `${Number(item.quantity).toLocaleString("en-IN")} ${item.product.unit}`).join(", ") },
        { key: "price", header: "Expected Price", render: (row) => currency(row.items.reduce((sum, item) => sum + Number(item.expectedRate), 0)) },
        { key: "date", header: "Delivery Date", render: (row) => row.deliverySlot ?? "-" },
        { key: "status", header: "Status", render: (row) => row.status }
      ]} /> : null}
      {view === "dashboard" || view === "purchases" ? <DataTable title="Purchase History" rows={purchases.data ?? []} getKey={(row) => row.id} columns={[
        { key: "date", header: "Date", render: (row) => date(row.createdAt) },
        { key: "product", header: "Product", render: (row) => row.arrival.product.name },
        { key: "dalal", header: "Dalal", render: (row) => row.dalal?.businessName ?? "-" },
        { key: "qty", header: "Quantity", render: (row) => `${Number(row.arrival.quantity).toLocaleString("en-IN")} ${row.arrival.unit}` },
        { key: "rate", header: "Rate", render: (row) => currency(Number(row.sellingRate)) },
        { key: "amount", header: "Amount", render: (row) => currency(Number(row.totalAmount)) }
      ]} /> : null}
      {view === "payments" ? <PaymentLedger data={payments.data ? { totalSale: payments.data.totalPurchase, received: payments.data.paid, pending: payments.data.remaining, history: payments.data.history } : undefined} /> : null}
    </div>
  );
}

export function AdminDashboard({ view }: { view: "dashboard" | "users" | "reports" | "settings" }) {
  const token = useToken();
  const dashboard = useQuery({ queryKey: ["admin-dashboard"], queryFn: () => apiGet<{ totalDalals: number; totalFarmers: number; totalBuyers: number; todaysArrivals: number; todaysSales: number; totalTransactions: number }>("/admin/dashboard"), enabled: Boolean(token) });
  const users = useQuery({ queryKey: ["admin-users"], queryFn: () => apiGet<{ dalals: UserProfile[]; farmers: UserProfile[]; buyers: UserProfile[] }>("/admin/users"), enabled: Boolean(token) });
  const reports = useQuery({ queryKey: ["admin-reports"], queryFn: () => apiGet<{ pendingPayments: { amount: number; count: number }; recentSales: Sale[] }>("/admin/reports"), enabled: Boolean(token) });
  const rows = [...(users.data?.dalals ?? []), ...(users.data?.farmers ?? []), ...(users.data?.buyers ?? [])];

  return (
    <div className="space-y-5">
      <QueryState loading={dashboard.isLoading || users.isLoading || reports.isLoading} error={dashboard.error ?? users.error ?? reports.error} />
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <StatCard label="Total Dalals" value={String(dashboard.data?.totalDalals ?? 0)} helper="Registered dalals" icon={Users} />
        <StatCard label="Total Farmers" value={String(dashboard.data?.totalFarmers ?? 0)} helper="Farmer profiles" icon={PackageCheck} />
        <StatCard label="Total Buyers" value={String(dashboard.data?.totalBuyers ?? 0)} helper="Buyer profiles" icon={Store} />
        <StatCard label="Today's Arrivals" value={String(dashboard.data?.todaysArrivals ?? 0)} helper="APMC arrival lots" icon={ClipboardList} />
        <StatCard label="Today's Sales" value={currency(dashboard.data?.todaysSales ?? 0)} helper="Sale value" icon={ReceiptText} />
        <StatCard label="Transactions" value={currency(dashboard.data?.totalTransactions ?? 0)} helper="All payments" icon={IndianRupee} />
      </section>
      {view === "dashboard" || view === "users" ? <DataTable title="User Management" description="Dalals, farmers, and buyers without password fields." rows={rows} getKey={(row) => row.id} columns={[
        { key: "name", header: "Name", render: (row) => row.businessName ?? row.user.name },
        { key: "mobile", header: "Mobile", render: (row) => row.user.mobile },
        { key: "type", header: "Type", render: (row) => row.businessType ?? (row.farmerCode ? "FARMER" : "DALAL") },
        { key: "dalal", header: "Dalal", render: (row) => row.dalal?.businessName ?? "-" },
        { key: "status", header: "Status", render: (row) => row.user.status }
      ]} /> : null}
      {view === "dashboard" || view === "reports" ? <DataTable title="APMC Reports" description={`Pending payments: ${currency(reports.data?.pendingPayments.amount ?? 0)}`} rows={reports.data?.recentSales ?? []} getKey={(row) => row.id} columns={[
        { key: "date", header: "Date", render: (row) => date(row.createdAt) },
        { key: "product", header: "Product", render: (row) => row.arrival.product.name },
        { key: "dalal", header: "Dalal", render: (row) => row.dalal?.businessName ?? "-" },
        { key: "sales", header: "Daily Sales", render: (row) => currency(Number(row.totalAmount)) },
        { key: "commission", header: "Dalal Performance", render: (row) => currency(Number(row.commissionAmount)) }
      ]} /> : null}
      {view === "settings" ? <Card className="p-5 text-sm text-slate-600">Settings are ready for APMC-level configuration.</Card> : null}
    </div>
  );
}

function PaymentLedger({ data }: { data?: { totalSale: number; received: number; pending: number; history: Payment[] } }) {
  return (
    <div className="space-y-4">
      <section className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Total Sale" value={currency(data?.totalSale ?? 0)} helper="Ledger total" icon={ReceiptText} />
        <StatCard label="Received" value={currency(data?.received ?? 0)} helper="Cash, UPI, bank" icon={IndianRupee} />
        <StatCard label="Pending" value={currency(data?.pending ?? 0)} helper="Remaining balance" icon={WalletCards} />
      </section>
      <DataTable title="Payment History" rows={data?.history ?? []} getKey={(row) => row.id} columns={[
        { key: "date", header: "Date", render: (row) => date(row.paidAt ?? row.createdAt) },
        { key: "amount", header: "Amount", render: (row) => currency(Number(row.amount)) },
        { key: "mode", header: "Mode", render: (row) => row.paymentType },
        { key: "status", header: "Status", render: (row) => row.status }
      ]} />
    </div>
  );
}

function MarketRateTable({ rows }: { rows: MarketRate[] }) {
  return <DataTable title="Market Rates" description="Latest APMC product prices and demand." rows={rows} getKey={(row) => row.id} columns={[
    { key: "product", header: "Product", render: (row) => row.product.name },
    { key: "low", header: "Low Price", render: (row) => currency(Number(row.minPrice)) },
    { key: "high", header: "High Price", render: (row) => currency(Number(row.maxPrice)) },
    { key: "avg", header: "Average Price", render: (row) => currency(Number(row.averagePrice)) },
    { key: "demand", header: "Demand", render: (row) => row.demandLevel }
  ]} />;
}
