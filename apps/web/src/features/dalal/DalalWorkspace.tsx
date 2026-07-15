import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Camera, ClipboardList, Download, FileText, IndianRupee, Mic, PackageCheck, Plus, ReceiptText, Scale, Send, ShieldCheck, Sparkles, Store, Users, WalletCards } from "lucide-react";
import { useWeighingScale } from "../../hooks/useWeighingScale";
import { ArrivalBoard } from "../arrivals/ArrivalBoard";
import { Dashboard } from "../dashboard/Dashboard";
import { FarmerTable } from "../farmers/FarmerTable";
import { AdvanceLedger } from "../farmers/AdvanceLedger";
import { BuyerDemand } from "../buyers/BuyerDemand";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { DataTable } from "../../components/ui/table";
import { Drawer } from "../../components/ui/drawer";
import { FieldLabel, SelectField, FormMessage } from "../../components/ui/form";
import { apiDelete, apiGet, apiPatch, apiPost, downloadPdf } from "../../lib/api";
import { currency, cn } from "../../lib/utils";
import { createBrowserVoiceProvider } from "../../lib/voice-provider";
import { useAuthStore } from "../../store/auth-store";
import { useT } from "../../lib/i18n";

type Product = { id: string; name: string; unit: string };
type ProductOption = { id: string; name: string; unit: string };
type FarmerOption = { id: string; village: string; user: { name: string; mobile: string } };
type BuyerOption = { id: string; businessName: string; businessType: string; user: { name: string; mobile: string } };
type ArrivalOption = {
  id: string;
  arrivalNumber: string;
  quantity: string;
  unit: string;
  status: string;
  farmerId: string;
  farmer: { user: { name: string } };
  product: Product;
  expectedPrice?: string;
  photoUrl?: string;
};
type Sale = {
  id: string;
  billNumber: string;
  createdAt: string;
  sellingRate: string;
  totalAmount: string;
  commissionAmount: string;
  expenseAmount: string;
  farmerPayableAmount: string;
  paymentStatus: string;
  farmer: { user: { name: string; mobile?: string } };
  buyer: { businessName: string; user?: { mobile?: string } };
  arrival: { quantity: string; unit: string; product: Product };
  payments?: { id: string; amount: string; status: string; farmerId?: string; buyerId?: string }[];
};
type Payment = {
  id: string;
  amount: string;
  paymentType: string;
  status: string;
  paidAt?: string;
  createdAt: string;
  farmer?: { user: { name: string } };
  buyer?: { businessName: string };
  sale: { arrival: { product: Product } };
};
type Summary = {
  todaysArrivalKg?: number;
  todaysArrivalLots?: number;
  todaysSales?: number;
  todaysSaleCount?: number;
  activeFarmers?: number;
  activeBuyers?: number;
  pendingPayments?: number;
  commissionEarned?: number;
};
type InvoiceRecipient = "farmer" | "buyer" | "both";
type SendInvoiceResult = {
  saleId: string;
  recipient: InvoiceRecipient;
  sent: { id: string; receiver: string; status: string }[];
};
type WhatsAppMessage = {
  id: string;
  receiver: string;
  mobile: string;
  message: string;
  status: string;
  createdAt: string;
  metadata?: { type?: string; saleId?: string; documentPath?: string };
};

export type DalalView = "dashboard" | "farmers" | "arrivals" | "sales" | "payments" | "crates" | "reports" | "buyers";

export function DalalWorkspace({ view }: { view: DalalView }) {
  if (view === "dashboard") return <Dashboard />;
  if (view === "farmers") return <FarmersPage />;
  if (view === "arrivals") return <ArrivalsPage />;
  if (view === "buyers") return <BuyersPage />;
  if (view === "sales") return <SalesPage />;
  if (view === "payments") return <PaymentsPage />;
  if (view === "crates") return <CrateLedgerPage />;
  return <ReportsPage />;
}

function PageHeader({ title, subtitle, actions }: { title: string; subtitle: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-bold uppercase text-leaf">Dalal Workspace</p>
        <h1 className="mt-1 text-2xl font-bold text-ink">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

function AddButton({ label, onClick, secondary }: { label: string; onClick: () => void; secondary?: boolean }) {
  return (
    <Button
      className={secondary ? "h-10 bg-white px-4 text-ink ring-1 ring-line hover:bg-field" : "h-10 bg-leaf px-4 hover:bg-leaf/90"}
      onClick={onClick}
    >
      <Plus className="h-4 w-4" />
      {label}
    </Button>
  );
}

function StatCard({ label, value, helper, icon: Icon, emphasis }: { label: string; value: string; helper: string; icon: typeof PackageCheck; emphasis?: boolean }) {
  return (
    <Card className={cn("p-4", emphasis && "border-leaf/30 bg-leaf/5 shadow-panel")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={cn("text-xs font-bold uppercase", emphasis ? "text-leaf" : "text-slate-500")}>{label}</p>
          <p className={cn("mt-2 font-black text-ink", emphasis ? "text-2xl" : "text-xl")}>{value}</p>
          <p className="mt-1 text-xs font-medium text-slate-500">{helper}</p>
        </div>
        <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-leaf", emphasis ? "bg-white" : "bg-field")}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
    </Card>
  );
}

function QueryState({ loading, error }: { loading: boolean; error: unknown }) {
  const t = useT();
  if (loading) return <Card className="p-5 text-sm text-slate-600">{t("loadingRecords")}</Card>;
  if (error instanceof Error) return <Card className="p-5 text-sm font-semibold text-red-600">{error.message}</Card>;
  return null;
}

function StepIndicator({ step, labels }: { step: number; labels: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {labels.map((label, index) => (
        <div key={label} className="flex items-center gap-2">
          <span
            className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white",
              index + 1 <= step ? "bg-leaf" : "bg-slate-300"
            )}
          >
            {index + 1}
          </span>
          <span className={cn("text-xs font-bold uppercase", index + 1 === step ? "text-ink" : "text-slate-400")}>{label}</span>
          {index < labels.length - 1 ? <span className="mx-1 h-px w-6 bg-line" /> : null}
        </div>
      ))}
    </div>
  );
}

function VoiceFillButton({ label = "Voice Fill", onTranscript }: { label?: string; onTranscript: (text: string) => void }) {
  const provider = useMemo(() => createBrowserVoiceProvider(), []);
  const [isListening, setIsListening] = useState(false);
  const [lastText, setLastText] = useState("");
  const [error, setError] = useState("");

  async function listen() {
    try {
      setError("");
      setIsListening(true);
      const result = await provider.listen();
      setLastText(result.transcript);
      onTranscript(result.transcript);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Voice input failed");
    } finally {
      setIsListening(false);
    }
  }

  return (
    <div className="sm:col-span-2">
      <div className="flex flex-wrap items-center gap-2 rounded-md border border-leaf/20 bg-field p-2">
        <Button type="button" className="h-9 bg-leaf px-3 text-xs hover:bg-leaf/90" disabled={!provider.isSupported || isListening} onClick={listen}>
          <Mic className="h-4 w-4" />
          {isListening ? "Listening" : label}
        </Button>
        <p className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-600">
          {lastText ? `Heard: ${lastText}` : provider.isSupported ? "Speak naturally, then review fields before saving." : "Voice input is not supported in this browser."}
        </p>
      </div>
      {error ? <p className="mt-1 text-xs font-semibold text-red-600">{error}</p> : null}
    </div>
  );
}

function normalizeText(text: string) {
  return text.toLowerCase().replace(/[₹,]/g, " ").replace(/\s+/g, " ").trim();
}

function firstNumber(text: string) {
  return normalizeText(text).match(/\d+(\.\d+)?/)?.[0] ?? "";
}

function mobileFromText(text: string) {
  return text.replace(/\D/g, "").match(/[6-9]\d{9}/)?.[0] ?? "";
}

function matchByText<T>(rows: T[], text: string, getLabel: (row: T) => string) {
  const normalized = normalizeText(text);
  return rows.find((row) => normalized.includes(normalizeText(getLabel(row)))) ?? rows.find((row) => normalizeText(getLabel(row)).split(" ").some((part) => part.length > 2 && normalized.includes(part)));
}

const productAliases: Record<string, string[]> = {
  Onion: ["dungri", "dungli", "dungali", "ડુંગળી", "ડુંગરી"],
  Tomato: ["tameta", "tamatar", "ટમેટા", "ટમેટું"],
  Potato: ["bateta", "bataka", "બટેટા", "બટાકા"],
  Chilli: ["marcha", "marchu", "mirchi", "મરચા", "મરચું", "green chilli"],
  "Green Chilli": ["marcha", "marchu", "mirchi", "મરચા", "મરચું"],
  Cabbage: ["kobi", "kobij", "કોબી", "કોબીજ"],
  Cauliflower: ["flower", "phool", "ફૂલ"]
};

function matchProduct(rows: ProductOption[], text: string) {
  const normalized = normalizeText(text);
  return matchByText(rows, text, (row) => row.name) ?? rows.find((row) => (productAliases[row.name] ?? []).some((alias) => normalized.includes(normalizeText(alias))));
}

function unitFromText(text: string, fallback = "KG") {
  const normalized = normalizeText(text);
  if (normalized.includes("crate") || normalized.includes("peti") || normalized.includes("પેટી")) return "CRATE";
  if (normalized.includes("bag") || normalized.includes("katta") || normalized.includes("kothla") || normalized.includes("bori") || normalized.includes("કટ્ટા") || normalized.includes("બોરી")) return "BAG";
  if (normalized.includes("piece") || normalized.includes("pcs") || normalized.includes("nang") || normalized.includes("નંગ")) return "PIECE";
  if (normalized.includes("mann") || normalized.includes("મણ")) return "MANN";
  if (normalized.includes("kg") || normalized.includes("kilo") || normalized.includes("કિલો")) return "KG";
  return fallback;
}

function vehicleFromText(text: string) {
  return text.toUpperCase().match(/[A-Z]{2}\s?-?\d{1,2}\s?-?[A-Z]{1,3}\s?-?\d{3,4}/)?.[0]?.replace(/\s+/g, "") ?? "";
}

function daysSince(value: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000));
}

function useDalalOptions() {
  const token = useAuthStore((state) => state.token);
  const farmers = useQuery({ queryKey: ["farmers", "options"], queryFn: () => apiGet<FarmerOption[]>("/farmers"), enabled: Boolean(token) });
  const buyers = useQuery({ queryKey: ["buyers"], queryFn: () => apiGet<BuyerOption[]>("/buyers"), enabled: Boolean(token) });
  const products = useQuery({ queryKey: ["products"], queryFn: () => apiGet<ProductOption[]>("/products"), enabled: Boolean(token) });
  const arrivals = useQuery({ queryKey: ["arrivals"], queryFn: () => apiGet<ArrivalOption[]>("/arrivals"), enabled: Boolean(token) });
  return { token, farmers, buyers, products, arrivals };
}

/* -------------------------------- Farmers -------------------------------- */

function FarmersPage() {
  const t = useT();
  const [drawerOpen, setDrawerOpen] = useState(false);
  return (
    <div className="space-y-5">
      <PageHeader
        title={t("pageFarmersTitle")}
        subtitle={t("pageFarmersSubtitle")}
        actions={<AddButton label={t("addFarmerTitle")} onClick={() => setDrawerOpen(true)} />}
      />
      <FarmerTable />
      <div className="my-2 border-t border-line" />
      <AdvanceLedger />
      <Drawer open={drawerOpen} title={t("addFarmerTitle")} onClose={() => setDrawerOpen(false)}>
        <FarmerEntryDesk onSaved={() => setDrawerOpen(false)} />
      </Drawer>
    </div>
  );
}

function FarmerEntryDesk({ onSaved }: { onSaved: () => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: "", mobile: "", village: "", address: "", bankName: "", accountNumber: "", upiId: "" });
  const create = useMutation({
    mutationFn: () => apiPost("/farmers", form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["farmers"] });
      setForm({ name: "", mobile: "", village: "", address: "", bankName: "", accountNumber: "", upiId: "" });
      onSaved();
    }
  });
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); create.mutate(); }}>
      <VoiceFillButton label="Voice Farmer" onTranscript={(text) => {
        const mobile = mobileFromText(text);
        const words = normalizeText(text).split(" ").filter((word) => !/^\d+$/.test(word) && !["farmer", "khedut", "gam", "village", "mobile", "number"].includes(word));
        setForm((current) => ({
          ...current,
          mobile: mobile || current.mobile,
          name: words.slice(0, 2).join(" ") || current.name,
          village: words[2] ?? current.village
        }));
      }} />
      <FieldLabel label="Name"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></FieldLabel>
      <FieldLabel label="Mobile"><Input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} /></FieldLabel>
      <FieldLabel label="Village"><Input required value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} /></FieldLabel>
      <FieldLabel label="UPI"><Input value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} /></FieldLabel>
      <FieldLabel label="Address"><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></FieldLabel>
      <FieldLabel label="Bank"><Input value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} /></FieldLabel>
      <FieldLabel label="Account"><Input value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} /></FieldLabel>
      <div className="flex items-end justify-between gap-3 sm:col-span-2">
        <FormMessage error={create.error} />
        <Button className="h-10" disabled={create.isPending}>{create.isPending ? t("saving") : t("save")}</Button>
      </div>
    </form>
  );
}

/* -------------------------------- Arrivals -------------------------------- */

function ArrivalsPage() {
  const t = useT();
  const [drawerOpen, setDrawerOpen] = useState(false);
  return (
    <div className="space-y-5">
      <PageHeader
        title={t("pageArrivalsTitle")}
        subtitle={t("pageArrivalsSubtitle")}
        actions={<AddButton label={t("addArrivalTitle")} onClick={() => setDrawerOpen(true)} />}
      />
      <ArrivalBoard />
      <Drawer open={drawerOpen} title={t("addArrivalTitle")} onClose={() => setDrawerOpen(false)}>
        <ArrivalEntryDesk onSaved={() => setDrawerOpen(false)} />
      </Drawer>
    </div>
  );
}

function ArrivalEntryDesk({ onSaved }: { onSaved: () => void }) {
  const t = useT();
  const { farmers, products, arrivals } = useDalalOptions();
  const queryClient = useQueryClient();
  const [quickLine, setQuickLine] = useState("");
  const [form, setForm] = useState({
    farmerId: "",
    productId: "",
    quantity: "",
    unit: "KG",
    quality: "GRADE_A",
    arrivalTime: new Date().toISOString().slice(0, 16),
    vehicleNumber: "",
    expectedPrice: "",
    photoUrl: "",
    notes: ""
  });
  const scale = useWeighingScale({ mock: import.meta.env.VITE_MOCK_SCALE === "true" });
  useEffect(() => {
    if (scale.reading?.stable) {
      setForm((current) => ({ ...current, quantity: scale.reading!.weight.toFixed(1) }));
    }
  }, [scale.reading]);

  const recentFarmerIds = Array.from(new Set((arrivals.data ?? []).map((arrival) => arrival.farmerId))).slice(0, 6);
  const recentFarmers = recentFarmerIds.map((id) => (farmers.data ?? []).find((farmer) => farmer.id === id)).filter(Boolean) as FarmerOption[];
  const recentProductNames = Array.from(new Set((arrivals.data ?? []).map((arrival) => arrival.product.name))).slice(0, 6);
  const recentProducts = recentProductNames.map((name) => (products.data ?? []).find((product) => product.name === name)).filter(Boolean) as ProductOption[];
  const selectedProduct = (products.data ?? []).find((product) => product.id === form.productId);
  const create = useMutation({
    mutationFn: () => apiPost("/arrivals", {
      farmerId: form.farmerId,
      productId: form.productId,
      quantity: Number(form.quantity),
      unit: form.unit,
      quality: form.quality,
      arrivalTime: new Date(form.arrivalTime).toISOString(),
      vehicleNumber: form.vehicleNumber || undefined,
      expectedPrice: form.expectedPrice ? Number(form.expectedPrice) : undefined,
      photoUrl: form.photoUrl || undefined,
      notes: form.notes || undefined
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["arrivals"] });
      setForm((current) => ({ ...current, quantity: "", vehicleNumber: "", expectedPrice: "", photoUrl: "", notes: "", arrivalTime: new Date().toISOString().slice(0, 16) }));
      setQuickLine("");
      onSaved();
    }
  });

  function applyQuickText(text: string) {
    const farmer = matchByText(farmers.data ?? [], text, (row) => `${row.user.name} ${row.village}`);
    const product = matchProduct(products.data ?? [], text);
    const numbers = normalizeText(text).match(/\d+(\.\d+)?/g) ?? [];
    setForm((current) => ({
      ...current,
      farmerId: farmer?.id ?? current.farmerId,
      productId: product?.id ?? current.productId,
      quantity: numbers[0] ?? current.quantity,
      expectedPrice: numbers[1] ?? current.expectedPrice,
      unit: unitFromText(text, product?.unit ?? current.unit),
      quality: normalizeText(text).includes("medium") || normalizeText(text).includes("vachlo") ? "GRADE_B" : normalizeText(text).includes("low") || normalizeText(text).includes("nanu") ? "GRADE_C" : current.quality,
      vehicleNumber: vehicleFromText(text) || current.vehicleNumber,
      notes: current.notes || text
    }));
  }

  return (
    <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); create.mutate(); }}>
      <div className="rounded-md border border-leaf/20 bg-leaf/5 p-3">
        <div className="flex items-center gap-2 text-sm font-bold text-ink">
          <Sparkles className="h-4 w-4 text-leaf" />
          5 second maal entry
        </div>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Input
            className="h-12 text-base"
            placeholder="Example: Ahmed 30 katta dungri GJ10AB1234 900"
            value={quickLine}
            onChange={(e) => {
              setQuickLine(e.target.value);
              applyQuickText(e.target.value);
            }}
          />
          <Button type="button" className="h-12 shrink-0 bg-white px-4 text-ink ring-1 ring-line hover:bg-field" onClick={() => applyQuickText(quickLine)}>
            Fill
          </Button>
        </div>
      </div>
      <VoiceFillButton label="Voice Arrival" onTranscript={(text) => {
        setQuickLine(text);
        applyQuickText(text);
      }} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <FieldLabel label="ખેડૂત / Farmer"><SelectField required value={form.farmerId} onChange={(e) => setForm({ ...form, farmerId: e.target.value })}><option value="">{t("selectOption")}</option>{(farmers.data ?? []).map((farmer) => <option key={farmer.id} value={farmer.id}>{farmer.user.name} · {farmer.village}</option>)}</SelectField></FieldLabel>
          {recentFarmers.length > 0 ? <div className="flex flex-wrap gap-2">{recentFarmers.map((farmer) => <Button key={farmer.id} type="button" className="h-8 bg-white px-2.5 text-xs text-ink ring-1 ring-line hover:bg-field" onClick={() => setForm({ ...form, farmerId: farmer.id })}>{farmer.user.name}</Button>)}</div> : null}
        </div>
        <div className="space-y-2">
          <FieldLabel label="માલ / Product"><SelectField required value={form.productId} onChange={(e) => {
            const product = (products.data ?? []).find((row) => row.id === e.target.value);
            setForm({ ...form, productId: e.target.value, unit: product?.unit ?? form.unit });
          }}><option value="">{t("selectOption")}</option>{(products.data ?? []).map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</SelectField></FieldLabel>
          {recentProducts.length > 0 ? <div className="flex flex-wrap gap-2">{recentProducts.map((product) => <Button key={product.id} type="button" className="h-8 bg-white px-2.5 text-xs text-ink ring-1 ring-line hover:bg-field" onClick={() => setForm({ ...form, productId: product.id, unit: product.unit })}>{product.name}</Button>)}</div> : null}
        </div>
        <div className="space-y-2">
          <FieldLabel label="જથ્થો / Quantity"><Input required className="h-12 text-lg font-bold" type="number" inputMode="decimal" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></FieldLabel>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              className={cn(
                "h-8 px-2.5 text-xs ring-1",
                scale.status === "connected" || scale.status === "reading" || scale.status === "stableWeight"
                  ? "bg-leaf/10 text-leaf ring-leaf/20 hover:bg-leaf/15"
                  : "bg-white text-ink ring-line hover:bg-field"
              )}
              onClick={() => (scale.status === "disconnected" || scale.status === "error" ? scale.connect() : scale.disconnect())}
            >
              <Scale className="mr-1 h-3.5 w-3.5" />
              {scale.status === "disconnected" || scale.status === "error" ? "Connect Scale" : "Disconnect Scale"}
            </Button>
            {scale.status === "connecting" ? <span className="text-xs font-semibold text-soil">Connecting...</span> : null}
            {scale.status === "reading" ? <span className="text-xs font-semibold text-spice">Reading {scale.reading?.weight.toFixed(1)} {scale.reading?.unit}...</span> : null}
            {scale.status === "stableWeight" ? <span className="text-xs font-bold text-leaf">Stable: {scale.reading?.weight.toFixed(1)} {scale.reading?.unit}</span> : null}
            {scale.status === "error" ? <span className="text-xs font-semibold text-rose-600">{scale.error}</span> : null}
          </div>
        </div>
        <FieldLabel label="Unit"><SelectField value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>{["KG", "BAG", "CRATE", "PIECE", "MANN"].map((unit) => <option key={unit}>{unit}</option>)}</SelectField></FieldLabel>
        <FieldLabel label="Quality"><SelectField value={form.quality} onChange={(e) => setForm({ ...form, quality: e.target.value })}>{["GRADE_A", "GRADE_B", "GRADE_C"].map((quality) => <option key={quality}>{quality}</option>)}</SelectField></FieldLabel>
        <FieldLabel label="Expected price"><Input type="number" inputMode="decimal" placeholder={selectedProduct ? `₹ / ${selectedProduct.unit}` : "₹"} value={form.expectedPrice} onChange={(e) => setForm({ ...form, expectedPrice: e.target.value })} /></FieldLabel>
        <FieldLabel label="Vehicle"><Input value={form.vehicleNumber} placeholder="GJ10AB1234" onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value.toUpperCase() })} /></FieldLabel>
        <FieldLabel label="Time"><Input required type="datetime-local" value={form.arrivalTime} onChange={(e) => setForm({ ...form, arrivalTime: e.target.value })} /></FieldLabel>
        <FieldLabel label="Photo URL"><div className="relative"><Camera className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><Input className="pl-9" value={form.photoUrl} placeholder="https://..." onChange={(e) => setForm({ ...form, photoUrl: e.target.value })} /></div></FieldLabel>
        <FieldLabel label="Notes"><Input value={form.notes} placeholder="Special quality, unloading note..." onChange={(e) => setForm({ ...form, notes: e.target.value })} /></FieldLabel>
      </div>
      <div className="flex items-end justify-between gap-3">
        <FormMessage error={create.error} />
        <Button className="h-12 min-w-36 bg-leaf text-base hover:bg-leaf/90" disabled={create.isPending}>{create.isPending ? t("saving") : "Save maal"}</Button>
      </div>
    </form>
  );
}

/* -------------------------------- Buyers -------------------------------- */

function BuyersPage() {
  const t = useT();
  const [buyerDrawerOpen, setBuyerDrawerOpen] = useState(false);
  const [orderDrawerOpen, setOrderDrawerOpen] = useState(false);
  return (
    <div className="space-y-5">
      <PageHeader
        title={t("pageBuyersTitle")}
        subtitle={t("pageBuyersSubtitle")}
        actions={
          <>
            <AddButton label={t("addBuyerTitle")} onClick={() => setBuyerDrawerOpen(true)} />
            <AddButton label={t("addOrderTitle")} onClick={() => setOrderDrawerOpen(true)} secondary />
          </>
        }
      />
      <BuyerDemand />
      <Drawer open={buyerDrawerOpen} title={t("addBuyerTitle")} onClose={() => setBuyerDrawerOpen(false)}>
        <BuyerEntryDesk onSaved={() => setBuyerDrawerOpen(false)} />
      </Drawer>
      <Drawer open={orderDrawerOpen} title={t("addOrderTitle")} onClose={() => setOrderDrawerOpen(false)}>
        <OrderEntryDesk onSaved={() => setOrderDrawerOpen(false)} />
      </Drawer>
    </div>
  );
}

function BuyerEntryDesk({ onSaved }: { onSaved: () => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: "", mobile: "", businessName: "", businessType: "TRADER", GSTNumber: "", address: "" });
  const create = useMutation({
    mutationFn: () => apiPost("/buyers", form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["buyers"] });
      setForm({ name: "", mobile: "", businessName: "", businessType: "TRADER", GSTNumber: "", address: "" });
      onSaved();
    }
  });
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); create.mutate(); }}>
      <VoiceFillButton label="Voice Buyer" onTranscript={(text) => {
        const normalized = normalizeText(text);
        const mobile = mobileFromText(text);
        const businessType = normalized.includes("hotel") ? "HOTEL" : normalized.includes("restaurant") ? "RESTAURANT" : normalized.includes("retail") ? "RETAIL_SHOP" : normalized.includes("wholesale") ? "WHOLESALER" : normalized.includes("trader") ? "TRADER" : form.businessType;
        const words = normalized.split(" ").filter((word) => !/^\d+$/.test(word) && !["buyer", "customer", "mobile", "hotel", "restaurant", "retail", "wholesale", "trader"].includes(word));
        setForm((current) => ({
          ...current,
          mobile: mobile || current.mobile,
          businessType,
          businessName: words.slice(0, 3).join(" ") || current.businessName,
          name: words.slice(0, 2).join(" ") || current.name
        }));
      }} />
      <FieldLabel label="Contact Name"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></FieldLabel>
      <FieldLabel label="Mobile"><Input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} /></FieldLabel>
      <FieldLabel label="Business"><Input required value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} /></FieldLabel>
      <FieldLabel label="Type"><SelectField value={form.businessType} onChange={(e) => setForm({ ...form, businessType: e.target.value })}>{["HOTEL", "RESTAURANT", "RETAIL_SHOP", "WHOLESALER", "TRADER"].map((type) => <option key={type}>{type}</option>)}</SelectField></FieldLabel>
      <FieldLabel label="GST"><Input value={form.GSTNumber} onChange={(e) => setForm({ ...form, GSTNumber: e.target.value })} /></FieldLabel>
      <FieldLabel label="Address"><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></FieldLabel>
      <div className="flex items-end justify-between gap-3 sm:col-span-2">
        <FormMessage error={create.error} />
        <Button className="h-10" disabled={create.isPending}>{create.isPending ? t("saving") : t("save")}</Button>
      </div>
    </form>
  );
}

function OrderEntryDesk({ onSaved }: { onSaved: () => void }) {
  const t = useT();
  const { buyers, products } = useDalalOptions();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ buyerId: "", productId: "", quantity: "", expectedRate: "", deliverySlot: "", deliveryAddress: "" });
  const create = useMutation({
    mutationFn: () => apiPost("/orders", {
      buyerId: form.buyerId,
      deliverySlot: form.deliverySlot,
      deliveryAddress: form.deliveryAddress,
      items: [{ productId: form.productId, quantity: Number(form.quantity), expectedRate: Number(form.expectedRate) }]
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      setForm((current) => ({ ...current, productId: "", quantity: "", expectedRate: "" }));
      onSaved();
    }
  });
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); create.mutate(); }}>
      <VoiceFillButton label="Voice Order" onTranscript={(text) => {
        const buyer = matchByText(buyers.data ?? [], text, (row) => row.businessName);
        const product = matchByText(products.data ?? [], text, (row) => row.name);
        const nums = normalizeText(text).match(/\d+(\.\d+)?/g) ?? [];
        setForm((current) => ({
          ...current,
          buyerId: buyer?.id ?? current.buyerId,
          productId: product?.id ?? current.productId,
          quantity: nums[0] ?? current.quantity,
          expectedRate: nums[1] ?? current.expectedRate
        }));
      }} />
      <FieldLabel label="Buyer"><SelectField required value={form.buyerId} onChange={(e) => setForm({ ...form, buyerId: e.target.value })}><option value="">{t("selectOption")}</option>{(buyers.data ?? []).map((buyer) => <option key={buyer.id} value={buyer.id}>{buyer.businessName}</option>)}</SelectField></FieldLabel>
      <FieldLabel label="Product"><SelectField required value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}><option value="">{t("selectOption")}</option>{(products.data ?? []).map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</SelectField></FieldLabel>
      <FieldLabel label="Qty"><Input required type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></FieldLabel>
      <FieldLabel label="Rate"><Input required type="number" value={form.expectedRate} onChange={(e) => setForm({ ...form, expectedRate: e.target.value })} /></FieldLabel>
      <FieldLabel label="Slot"><Input value={form.deliverySlot} onChange={(e) => setForm({ ...form, deliverySlot: e.target.value })} /></FieldLabel>
      <FieldLabel label="Address"><Input value={form.deliveryAddress} onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })} /></FieldLabel>
      <div className="flex items-end justify-between gap-3 sm:col-span-2">
        <FormMessage error={create.error} />
        <Button className="h-10" disabled={create.isPending}>{create.isPending ? t("saving") : t("save")}</Button>
      </div>
    </form>
  );
}

/* -------------------------------- Sales -------------------------------- */

export function useBillComputation(form: { quantity: string; containerCount: string; tareWeightPerContainerKg: string; wastagePercent: string; rateUnit: "KG" | "MANN"; sellingRate: string; commissionRate: string; expenseAmount: string }) {
  return useMemo(() => {
    const gross = Number(form.quantity) || 0;
    const tare = Number(form.containerCount) * Number(form.tareWeightPerContainerKg);
    const afterTare = Math.max(0, gross - tare);
    const wastagePercent = Number(form.wastagePercent) || 0;
    const wastageKg = afterTare * (wastagePercent / 100);
    const netKg = afterTare * (1 - wastagePercent / 100);
    const effectiveRate = form.rateUnit === "MANN" ? Number(form.sellingRate) / 20 : Number(form.sellingRate) || 0;
    const grossAmount = netKg * effectiveRate;
    const commissionRate = Number(form.commissionRate) || 0;
    const commission = grossAmount * (commissionRate / 100);
    const expenses = Number(form.expenseAmount) || 0;
    const payable = grossAmount - commission - expenses;
    return { gross, tare, wastageKg, netKg, effectiveRate, grossAmount, commissionRate, commission, expenses, payable };
  }, [form.quantity, form.containerCount, form.tareWeightPerContainerKg, form.wastagePercent, form.rateUnit, form.sellingRate, form.commissionRate, form.expenseAmount]);
}

function SaleWizard({ onSaved }: { onSaved: () => void }) {
  const t = useT();
  const { arrivals, buyers } = useDalalOptions();
  const queryClient = useQueryClient();
  const readyArrivals = (arrivals.data ?? []).filter((arrival) => arrival.status !== "SOLD" && arrival.status !== "CANCELLED");
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    arrivalId: "",
    buyerId: "",
    quantity: "",
    sellingRate: "",
    rateUnit: "KG" as "KG" | "MANN",
    containerCount: "0",
    tareWeightPerContainerKg: "0",
    wastagePercent: "0",
    commissionRate: "6",
    expenseLabel: "Labour/Market",
    expenseAmount: "0"
  });
  const selectedArrival = readyArrivals.find((row) => row.id === form.arrivalId);
  const showTareFields = selectedArrival?.unit === "BAG" || selectedArrival?.unit === "CRATE";
  const advances = useQuery({ queryKey: ["advances", selectedArrival?.farmerId], queryFn: () => apiGet<{ amount: string }[]>(`/advances?farmerId=${selectedArrival?.farmerId}`), enabled: Boolean(selectedArrival?.farmerId) });
  const totalAdvance = (advances.data ?? []).reduce((sum, adv) => sum + Number(adv.amount), 0);
  const bill = useBillComputation(form);

  // Suggest a commission rate from the dalal's saved rules (farmer+product beats farmer-only
  // beats product-only) once an arrival is picked — the dalal can still edit it before confirming.
  const commissionResolve = useQuery({
    queryKey: ["commission-rule-resolve", selectedArrival?.farmerId, selectedArrival?.product.id],
    queryFn: () => apiGet<{ commissionType: "PERCENTAGE" | "FIXED"; percentage: string | null } | null>(
      `/commission-rules/resolve?farmerId=${selectedArrival?.farmerId}&productId=${selectedArrival?.product.id}`
    ),
    enabled: Boolean(selectedArrival?.farmerId && selectedArrival?.product.id)
  });
  useEffect(() => {
    if (commissionResolve.data?.commissionType === "PERCENTAGE" && commissionResolve.data.percentage) {
      setForm((current) => ({ ...current, commissionRate: String(commissionResolve.data!.percentage) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedArrival?.id, commissionResolve.data]);
  const create = useMutation({
    mutationFn: () => apiPost("/sales", {
      arrivalId: form.arrivalId,
      buyerId: form.buyerId,
      quantity: Number(form.quantity),
      sellingRate: Number(form.sellingRate),
      rateUnit: form.rateUnit,
      containerCount: Number(form.containerCount),
      tareWeightPerContainerKg: Number(form.tareWeightPerContainerKg),
      wastagePercent: Number(form.wastagePercent),
      commissionRate: Number(form.commissionRate),
      expenses: Number(form.expenseAmount) > 0 ? [{ label: form.expenseLabel, amount: Number(form.expenseAmount) }] : []
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dalal-sales"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["arrivals"] });
      setForm((current) => ({ ...current, arrivalId: "", quantity: "", sellingRate: "", containerCount: "0", tareWeightPerContainerKg: "0", wastagePercent: "0", expenseAmount: "0" }));
      setStep(1);
      onSaved();
    }
  });

  const canGoToStep2 = Boolean(form.arrivalId && form.buyerId);
  const canGoToStep3 = Boolean(form.quantity && form.sellingRate && form.commissionRate);

  return (
    <div className="space-y-5">
      <StepIndicator step={step} labels={[t("saleStep1"), t("saleStep2"), t("saleStep3")]} />

      {step === 1 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <VoiceFillButton label="Voice Sale" onTranscript={(text) => {
            const arrival = matchByText(readyArrivals, text, (row) => `${row.arrivalNumber} ${row.farmer.user.name} ${row.product.name}`);
            const buyer = matchByText(buyers.data ?? [], text, (row) => row.businessName);
            const nums = normalizeText(text).match(/\d+(\.\d+)?/g) ?? [];
            setForm((current) => ({
              ...current,
              arrivalId: arrival?.id ?? current.arrivalId,
              buyerId: buyer?.id ?? current.buyerId,
              quantity: nums[0] ?? arrival?.quantity ?? current.quantity,
              sellingRate: nums[1] ?? current.sellingRate
            }));
          }} />
          <FieldLabel label="Arrival">
            <SelectField required value={form.arrivalId} onChange={(e) => {
              const arrival = readyArrivals.find((row) => row.id === e.target.value);
              setForm({ ...form, arrivalId: e.target.value, quantity: arrival?.quantity ?? form.quantity });
            }}>
              <option value="">{t("selectOption")}</option>
              {readyArrivals.map((arrival) => <option key={arrival.id} value={arrival.id}>{arrival.arrivalNumber} · {arrival.farmer.user.name} · {arrival.product.name} ({arrival.status === "PARTIALLY_SOLD" ? "partially sold" : arrival.status})</option>)}
            </SelectField>
          </FieldLabel>
          <FieldLabel label="Buyer">
            <SelectField required value={form.buyerId} onChange={(e) => setForm({ ...form, buyerId: e.target.value })}>
              <option value="">{t("selectOption")}</option>
              {(buyers.data ?? []).map((buyer) => <option key={buyer.id} value={buyer.id}>{buyer.businessName}</option>)}
            </SelectField>
          </FieldLabel>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <FieldLabel label="Qty (Gross KG)"><Input required type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></FieldLabel>
          <FieldLabel label="Rate Unit">
            <SelectField value={form.rateUnit} onChange={(e) => setForm({ ...form, rateUnit: e.target.value as "KG" | "MANN" })}>
              <option value="KG">₹/KG</option>
              <option value="MANN">₹/Mann (20kg)</option>
            </SelectField>
          </FieldLabel>
          <FieldLabel label="Rate">
            <div>
              <Input required type="number" value={form.sellingRate} onChange={(e) => setForm({ ...form, sellingRate: e.target.value })} />
              {form.rateUnit === "MANN" && Number(form.sellingRate) > 0 && <p className="mt-1 text-xs text-slate-500">~ ₹{Number(form.sellingRate) / 20}/KG</p>}
            </div>
          </FieldLabel>
          <FieldLabel label="Commission %"><Input required type="number" value={form.commissionRate} onChange={(e) => setForm({ ...form, commissionRate: e.target.value })} /></FieldLabel>
          {showTareFields ? (
            <>
              <FieldLabel label="Containers"><Input type="number" value={form.containerCount} onChange={(e) => setForm({ ...form, containerCount: e.target.value })} /></FieldLabel>
              <FieldLabel label="Tare per Cont. (kg)"><Input type="number" value={form.tareWeightPerContainerKg} onChange={(e) => setForm({ ...form, tareWeightPerContainerKg: e.target.value })} /></FieldLabel>
            </>
          ) : null}
          <FieldLabel label="Wastage %"><Input type="number" value={form.wastagePercent} onChange={(e) => setForm({ ...form, wastagePercent: e.target.value })} /></FieldLabel>
          <FieldLabel label="Custom Expense"><Input type="number" value={form.expenseAmount} onChange={(e) => setForm({ ...form, expenseAmount: e.target.value })} /></FieldLabel>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">{t("saleReviewCopy")}</p>
          <div className="rounded-md border border-line bg-sheet p-5 text-sm">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex justify-between"><span className="text-slate-600">Gross Weight</span><span className="font-bold text-ink">{bill.gross} KG</span></div>
                <div className="flex justify-between"><span className="text-slate-600">Tara Deduct</span><span className="font-bold text-red-600">-{bill.tare} KG</span></div>
                <div className="flex justify-between"><span className="text-slate-600">Wastage ({bill.gross ? ((bill.wastageKg / (bill.netKg + bill.wastageKg || 1)) * 100).toFixed(1) : "0.0"}%)</span><span className="font-bold text-red-600">-{bill.wastageKg.toFixed(2)} KG</span></div>
                <div className="flex justify-between border-t border-line pt-2 text-base font-black"><span className="text-ink">Billable Net KG</span><span>{bill.netKg.toFixed(2)} KG</span></div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between"><span className="text-slate-600">Gross Amount</span><span className="font-bold text-ink">{currency(bill.grossAmount)}</span></div>
                <div className="flex justify-between"><span className="text-slate-600">Commission ({bill.commissionRate}%)</span><span className="font-bold text-red-600">-{currency(bill.commission)}</span></div>
                <div className="flex justify-between"><span className="text-slate-600">Expenses</span><span className="font-bold text-red-600">-{currency(bill.expenses)}</span></div>
                <div className="flex justify-between border-t border-line pt-2 text-lg font-black text-leaf"><span>Farmer Payable</span><span>{currency(bill.payable)}</span></div>
              </div>
            </div>
            {totalAdvance > 0 ? (
              <div className="mt-4 rounded-md bg-amber-50 p-3 text-xs font-semibold text-amber-700">
                <AlertTriangle className="mr-1 inline-block h-4 w-4 -translate-y-px" />
                Pending Advance: {currency(totalAdvance)}. This will be auto-deducted from settlement payload.
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
        <div>{step > 1 ? <Button className="h-10 bg-white px-4 text-ink ring-1 ring-line hover:bg-field" onClick={() => setStep(step - 1)}>{t("back")}</Button> : null}</div>
        <div className="flex items-center gap-3">
          <FormMessage error={create.error} />
          {step < 3 ? (
            <Button
              className="h-10 bg-leaf px-5 hover:bg-leaf/90"
              disabled={step === 1 ? !canGoToStep2 : !canGoToStep3}
              onClick={() => setStep(step + 1)}
            >
              {t("next")}
            </Button>
          ) : (
            <Button className="h-10 bg-leaf px-5 hover:bg-leaf/90" disabled={create.isPending} onClick={() => create.mutate()}>
              {create.isPending ? t("saving") : t("confirmAndSave")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function SalesPage() {
  const t = useT();
  const token = useAuthStore((state) => state.token);
  const queryClient = useQueryClient();
  const sales = useQuery({ queryKey: ["dalal-sales"], queryFn: () => apiGet<Sale[]>("/sales"), enabled: Boolean(token) });
  const sentInvoices = useQuery({ queryKey: ["invoice-messages"], queryFn: () => apiGet<WhatsAppMessage[]>("/whatsapp/messages"), enabled: Boolean(token) });
  const [invoiceDraft, setInvoiceDraft] = useState<InvoiceDraft | null>(null);
  const [saleDrawerOpen, setSaleDrawerOpen] = useState(false);
  const sendInvoice = useMutation({
    mutationFn: (draft: InvoiceDraft) =>
      apiPost<SendInvoiceResult>("/whatsapp/send-sale-invoice", {
        saleId: draft.sale.id,
        recipient: draft.recipient,
        language: "gu",
        farmerMessage: draft.farmerMessage,
        buyerMessage: draft.buyerMessage
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoice-messages"] });
      setInvoiceDraft(null);
    }
  });
  const totals = useMemo(() => summarizeSales(sales.data ?? []), [sales.data]);
  const riskSummary = useMemo(() => summarizeRisk(sales.data ?? []), [sales.data]);
  const sentCount = sendInvoice.data?.sent.length ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("pageSalesTitle")}
        subtitle={t("pageSalesSubtitle")}
        actions={<AddButton label={t("addSaleTitle")} onClick={() => setSaleDrawerOpen(true)} />}
      />
      <QueryState loading={sales.isLoading} error={sales.error} />
      {sendInvoice.isSuccess ? (
        <Card className="border-leaf/30 bg-leaf/5 p-4 text-sm font-semibold text-leaf">
          WhatsApp invoice sent to {sentCount} recipient{sentCount === 1 ? "" : "s"}.
        </Card>
      ) : null}
      {sendInvoice.isError ? <Card className="p-4 text-sm font-semibold text-red-600">{sendInvoice.error.message}</Card> : null}
      <InvoicePreviewDesk draft={invoiceDraft} onChange={setInvoiceDraft} onSend={(draft) => sendInvoice.mutate(draft)} isSending={sendInvoice.isPending} />
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Sale Value" value={currency(totals.saleValue)} helper={`${sales.data?.length ?? 0} sale records`} icon={ReceiptText} />
        <StatCard label="Commission" value={currency(totals.commission)} helper="Dalal earning" icon={IndianRupee} />
        <StatCard label="Expenses" value={currency(totals.expenses)} helper="Labour, transport, market fee" icon={ClipboardList} />
        <StatCard label="Farmer Payable" value={currency(totals.farmerPayable)} helper="Settlement amount" icon={WalletCards} emphasis />
      </section>
      <MandiControlStrip sold={riskSummary.sold} pending={riskSummary.pending} paid={riskSummary.paid} overdue={riskSummary.overdue} />
      <DataTable title={t("saleRegisterTitle")} description={t("saleRegisterCopy")} rows={sales.data ?? []} getKey={(row) => row.id} columns={[
        { key: "date", header: "Date", render: (row) => date(row.createdAt) },
        { key: "farmer", header: "Farmer", render: (row) => <span className="font-semibold text-ink">{row.farmer.user.name}</span> },
        { key: "buyer", header: "Buyer", render: (row) => row.buyer.businessName },
        { key: "product", header: "Product", render: (row) => row.arrival.product.name },
        { key: "qty", header: "Quantity", render: (row) => `${number(row.arrival.quantity)} ${row.arrival.unit}` },
        { key: "rate", header: "Rate", render: (row) => currency(Number(row.sellingRate)) },
        { key: "gross", header: "Gross", render: (row) => currency(Number(row.totalAmount)) },
        { key: "final", header: "Farmer Gets", render: (row) => <span className="font-bold text-leaf">{currency(Number(row.farmerPayableAmount))}</span> },
        { key: "risk", header: "Risk", render: (row) => <RiskBadge sale={row} /> },
        { key: "status", header: "Payment", render: (row) => row.paymentStatus },
        { key: "docs", header: "Docs", render: (row) => <DocumentActions sale={row} /> },
        { key: "actions", header: "Invoice", render: (row) => <InvoiceActions sale={row} onPreview={(recipient) => setInvoiceDraft(makeInvoiceDraft(row, recipient))} /> }
      ]} />
      <SentInvoiceList messages={(sentInvoices.data ?? []).filter((message) => message.metadata?.type === "FARMER_RECEIPT" || message.metadata?.type === "BUYER_INVOICE")} />
      <Drawer open={saleDrawerOpen} title={t("addSaleTitle")} onClose={() => setSaleDrawerOpen(false)}>
        <SaleWizard onSaved={() => setSaleDrawerOpen(false)} />
      </Drawer>
    </div>
  );
}

type InvoiceDraft = {
  sale: Sale;
  recipient: InvoiceRecipient;
  farmerMessage: string;
  buyerMessage: string;
};

function makeInvoiceDraft(sale: Sale, recipient: InvoiceRecipient): InvoiceDraft {
  return {
    sale,
    recipient,
    farmerMessage: buildFarmerInvoiceMessage(sale),
    buyerMessage: buildBuyerInvoiceMessage(sale)
  };
}

function InvoicePreviewDesk({
  draft,
  onChange,
  onSend,
  isSending
}: {
  draft: InvoiceDraft | null;
  onChange: (draft: InvoiceDraft | null) => void;
  onSend: (draft: InvoiceDraft) => void;
  isSending: boolean;
}) {
  if (!draft) return null;
  const showFarmer = draft.recipient === "farmer" || draft.recipient === "both";
  const showBuyer = draft.recipient === "buyer" || draft.recipient === "both";
  return (
    <Card className="overflow-hidden border-leaf/30">
      <div className="border-b border-line bg-field p-4">
        <p className="text-xs font-bold uppercase text-leaf">Invoice Preview & Edit</p>
        <h3 className="mt-1 text-lg font-bold text-ink">{draft.sale.arrival.product.name} · {draft.sale.farmer.user.name} · {draft.sale.buyer.businessName}</h3>
        <p className="mt-1 text-sm text-slate-600">Aa message edit kari ne pachi WhatsApp par send karo. Same edited text outbox history ma store thase.</p>
      </div>
      <div className="grid gap-4 p-4 lg:grid-cols-2">
        {showFarmer ? (
          <InvoiceTextEditor
            title="Farmer Receipt"
            receiver={draft.sale.farmer.user.mobile ?? "-"}
            value={draft.farmerMessage}
            onChange={(value) => onChange({ ...draft, farmerMessage: value })}
          />
        ) : null}
        {showBuyer ? (
          <InvoiceTextEditor
            title="Buyer Invoice"
            receiver={draft.sale.buyer.user?.mobile ?? draft.sale.buyer.businessName}
            value={draft.buyerMessage}
            onChange={(value) => onChange({ ...draft, buyerMessage: value })}
          />
        ) : null}
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-line p-4">
        <Button className="bg-white text-ink ring-1 ring-line hover:bg-field" onClick={() => onChange(null)}>Cancel</Button>
        <Button className="bg-leaf hover:bg-leaf/90" disabled={isSending} onClick={() => onSend(draft)}>
          <Send className="h-4 w-4" />
          {isSending ? "Sending" : "Send WhatsApp"}
        </Button>
      </div>
    </Card>
  );
}

function InvoiceTextEditor({ title, receiver, value, onChange }: { title: string; receiver: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="rounded-md border border-line bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-bold text-ink">{title}</p>
          <p className="text-xs font-semibold text-slate-500">To: {receiver}</p>
        </div>
        <span className="rounded-md bg-field px-2 py-1 text-xs font-bold text-soil">WhatsApp Text</span>
      </div>
      <textarea
        className="min-h-72 w-full resize-y rounded-md border border-line bg-field p-3 font-mono text-sm leading-6 text-ink outline-none focus:border-leaf focus:ring-2 focus:ring-leaf/15"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

/* -------------------------------- Payments -------------------------------- */

function PaymentEntryDesk({ onSaved }: { onSaved: () => void }) {
  const t = useT();
  const token = useAuthStore((state) => state.token);
  const queryClient = useQueryClient();
  const sales = useQuery({ queryKey: ["dalal-sales"], queryFn: () => apiGet<Sale[]>("/sales"), enabled: Boolean(token) });
  const [form, setForm] = useState({ saleId: "", party: "BUYER", amount: "", paymentType: "CASH", paidAt: new Date().toISOString().slice(0, 16) });
  const record = useMutation({
    mutationFn: () => apiPost("/payments", { ...form, amount: Number(form.amount), paidAt: new Date(form.paidAt).toISOString() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dalal-payments"] });
      queryClient.invalidateQueries({ queryKey: ["dalal-sales"] });
      setForm((current) => ({ ...current, amount: "" }));
      onSaved();
    }
  });
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); record.mutate(); }}>
      <VoiceFillButton label="Voice Payment" onTranscript={(text) => {
        const sale = matchByText(sales.data ?? [], text, (row) => `${row.farmer.user.name} ${row.buyer.businessName} ${row.arrival.product.name}`);
        const normalized = normalizeText(text);
        const paymentType = normalized.includes("upi") ? "UPI" : normalized.includes("bank") ? "BANK_TRANSFER" : normalized.includes("cheque") || normalized.includes("check") ? "CHEQUE" : normalized.includes("adjust") ? "ADJUSTMENT" : "CASH";
        setForm((current) => ({
          ...current,
          saleId: sale?.id ?? current.saleId,
          amount: firstNumber(text) || current.amount,
          party: normalized.includes("farmer") || normalized.includes("khedut") ? "FARMER" : normalized.includes("buyer") || normalized.includes("customer") ? "BUYER" : current.party,
          paymentType
        }));
      }} />
      <FieldLabel label="Sale"><SelectField required value={form.saleId} onChange={(e) => setForm({ ...form, saleId: e.target.value })}><option value="">{t("selectOption")}</option>{(sales.data ?? []).map((sale) => <option key={sale.id} value={sale.id}>{sale.arrival.product.name} · {sale.farmer.user.name} · {sale.buyer.businessName}</option>)}</SelectField></FieldLabel>
      <FieldLabel label="Party"><SelectField value={form.party} onChange={(e) => setForm({ ...form, party: e.target.value })}><option>BUYER</option><option>FARMER</option></SelectField></FieldLabel>
      <FieldLabel label="Amount"><Input required type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></FieldLabel>
      <FieldLabel label="Mode"><SelectField value={form.paymentType} onChange={(e) => setForm({ ...form, paymentType: e.target.value })}>{["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "ADJUSTMENT"].map((mode) => <option key={mode}>{mode}</option>)}</SelectField></FieldLabel>
      <FieldLabel label="Paid At"><Input type="datetime-local" value={form.paidAt} onChange={(e) => setForm({ ...form, paidAt: e.target.value })} /></FieldLabel>
      <div className="flex items-end justify-between gap-3 sm:col-span-2">
        <FormMessage error={record.error} />
        <Button className="h-10" disabled={record.isPending}>{record.isPending ? t("saving") : t("save")}</Button>
      </div>
    </form>
  );
}

function PaymentsPage() {
  const t = useT();
  const token = useAuthStore((state) => state.token);
  const payments = useQuery({ queryKey: ["dalal-payments"], queryFn: () => apiGet<Payment[]>("/payments"), enabled: Boolean(token) });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const totals = useMemo(() => {
    const rows = payments.data ?? [];
    const paid = rows.filter((row) => row.status === "PAID").reduce((sum, row) => sum + Number(row.amount), 0);
    const pending = rows.filter((row) => row.status !== "PAID").reduce((sum, row) => sum + Number(row.amount), 0);
    return { paid, pending, count: rows.length };
  }, [payments.data]);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("pagePaymentsTitle")}
        subtitle={t("pagePaymentsSubtitle")}
        actions={<AddButton label={t("addPaymentTitle")} onClick={() => setDrawerOpen(true)} />}
      />
      <QueryState loading={payments.isLoading} error={payments.error} />
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard label="Paid" value={currency(totals.paid)} helper="Recorded payments" icon={IndianRupee} />
        <StatCard label="Pending" value={currency(totals.pending)} helper="Open ledger entries" icon={WalletCards} emphasis />
        <StatCard label="Entries" value={String(totals.count)} helper="Farmer and buyer records" icon={FileText} />
      </section>
      <OverduePaymentPanel rows={payments.data ?? []} />
      <DataTable title={t("paymentLedgerTitle")} rows={payments.data ?? []} getKey={(row) => row.id} columns={[
        { key: "date", header: "Date", render: (row) => date(row.paidAt ?? row.createdAt) },
        { key: "party", header: "Party", render: (row) => row.farmer?.user.name ?? row.buyer?.businessName ?? "-" },
        { key: "product", header: "Product", render: (row) => row.sale.arrival.product.name },
        { key: "amount", header: "Amount", render: (row) => <span className="font-bold text-ink">{currency(Number(row.amount))}</span> },
        { key: "mode", header: "Mode", render: (row) => row.paymentType },
        { key: "status", header: "Status", render: (row) => row.status }
      ]} />
      <Drawer open={drawerOpen} title={t("addPaymentTitle")} onClose={() => setDrawerOpen(false)}>
        <PaymentEntryDesk onSaved={() => setDrawerOpen(false)} />
      </Drawer>
    </div>
  );
}

function OverduePaymentPanel({ rows }: { rows: Payment[] }) {
  const t = useT();
  const queryClient = useQueryClient();
  const overdue = rows.filter((row) => row.status !== "PAID" && daysSince(row.createdAt) >= 3).slice(0, 8);
  const sendReminder = useMutation({
    mutationFn: (paymentId: string) => apiPost("/whatsapp/send-payment-reminder", { paymentId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["invoice-messages"] })
  });

  if (overdue.length === 0) {
    return (
      <Card className="border-leaf/20 bg-leaf/5 p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-leaf">
          <ShieldCheck className="h-4 w-4" />
          No overdue payment entries older than 3 days.
        </div>
      </Card>
    );
  }
  return (
    <Card className="overflow-hidden border-red-200">
      <div className="border-b border-red-100 bg-red-50 p-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-red-600" />
          <h3 className="font-bold text-red-700">Payment SLA Escalation</h3>
        </div>
        <p className="mt-1 text-sm text-red-700">Aa entries 3+ days thi pending che. Farmer/customer ne call or WhatsApp follow-up karo.</p>
      </div>
      <div className="divide-y divide-line bg-white">
        {overdue.map((row) => {
          const isSent = sendReminder.isSuccess && sendReminder.variables === row.id;
          const isSending = sendReminder.isPending && sendReminder.variables === row.id;
          return (
            <div key={row.id} className="grid gap-2 p-4 md:grid-cols-[1fr_auto]">
              <div>
                <p className="font-bold text-ink">{row.farmer?.user.name ?? row.buyer?.businessName ?? "Ledger party"} · {row.sale.arrival.product.name}</p>
                <p className="text-sm text-slate-600">{currency(Number(row.amount))} pending for {daysSince(row.createdAt)} days · {row.paymentType}</p>
              </div>
              <Button
                className="h-8 bg-red-50 px-2.5 text-xs font-bold text-red-600 shadow-none ring-0 hover:bg-red-100 disabled:opacity-70"
                disabled={isSending || isSent}
                onClick={() => sendReminder.mutate(row.id)}
              >
                {isSent ? t("reminderSent") : isSending ? t("saving") : t("sendReminder")}
              </Button>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/* -------------------------------- Crates -------------------------------- */

type CrateTransaction = {
  id: string;
  direction: "ISSUED_TO_FARMER" | "RETURNED_BY_FARMER" | "ISSUED_TO_BUYER" | "RETURNED_BY_BUYER";
  quantity: number;
  note?: string;
  createdAt: string;
  farmer?: { user: { name: string } };
  buyer?: { businessName: string };
};
type CrateBalances = {
  farmers: { farmerId: string; farmer: { user: { name: string } }; balance: number }[];
  buyers: { buyerId: string; buyer: { businessName: string }; balance: number }[];
};

function CrateEntryDesk({ onSaved }: { onSaved: () => void }) {
  const t = useT();
  const { farmers, buyers } = useDalalOptions();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ party: "FARMER" as "FARMER" | "BUYER", partyId: "", direction: "ISSUED_TO_FARMER" as CrateTransaction["direction"], quantity: "", note: "" });
  const record = useMutation({
    mutationFn: () =>
      apiPost("/crates", {
        farmerId: form.party === "FARMER" ? form.partyId : undefined,
        buyerId: form.party === "BUYER" ? form.partyId : undefined,
        direction: form.direction,
        quantity: Number(form.quantity),
        note: form.note || undefined
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crate-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["crate-balances"] });
      setForm((current) => ({ ...current, quantity: "", note: "" }));
      onSaved();
    }
  });
  const directionsForParty = form.party === "FARMER" ? (["ISSUED_TO_FARMER", "RETURNED_BY_FARMER"] as const) : (["ISSUED_TO_BUYER", "RETURNED_BY_BUYER"] as const);
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); record.mutate(); }}>
      <FieldLabel label="Party">
        <SelectField
          value={form.party}
          onChange={(e) => {
            const party = e.target.value as "FARMER" | "BUYER";
            setForm({ ...form, party, partyId: "", direction: party === "FARMER" ? "ISSUED_TO_FARMER" : "ISSUED_TO_BUYER" });
          }}
        >
          <option value="FARMER">Farmer</option>
          <option value="BUYER">Buyer</option>
        </SelectField>
      </FieldLabel>
      <FieldLabel label={form.party === "FARMER" ? "Farmer" : "Buyer"}>
        <SelectField required value={form.partyId} onChange={(e) => setForm({ ...form, partyId: e.target.value })}>
          <option value="">{t("selectOption")}</option>
          {form.party === "FARMER"
            ? (farmers.data ?? []).map((farmer) => <option key={farmer.id} value={farmer.id}>{farmer.user.name}</option>)
            : (buyers.data ?? []).map((buyer) => <option key={buyer.id} value={buyer.id}>{buyer.businessName}</option>)}
        </SelectField>
      </FieldLabel>
      <FieldLabel label="Direction">
        <SelectField value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value as CrateTransaction["direction"] })}>
          {directionsForParty.map((direction) => <option key={direction} value={direction}>{direction.startsWith("ISSUED") ? "Issued" : "Returned"}</option>)}
        </SelectField>
      </FieldLabel>
      <FieldLabel label="Quantity"><Input required type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></FieldLabel>
      <FieldLabel label="Note"><Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></FieldLabel>
      <div className="flex items-end justify-between gap-3 sm:col-span-2">
        <FormMessage error={record.error} />
        <Button className="h-10" disabled={record.isPending}>{record.isPending ? t("saving") : t("save")}</Button>
      </div>
    </form>
  );
}

function CrateLedgerPage() {
  const t = useT();
  const token = useAuthStore((state) => state.token);
  const transactions = useQuery({ queryKey: ["crate-transactions"], queryFn: () => apiGet<CrateTransaction[]>("/crates"), enabled: Boolean(token) });
  const balances = useQuery({ queryKey: ["crate-balances"], queryFn: () => apiGet<CrateBalances>("/crates/balances"), enabled: Boolean(token) });
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("pageCratesTitle")}
        subtitle={t("pageCratesSubtitle")}
        actions={<AddButton label={t("addCrateTitle")} onClick={() => setDrawerOpen(true)} />}
      />
      <QueryState loading={transactions.isLoading || balances.isLoading} error={transactions.error ?? balances.error} />
      <section className="grid gap-3 sm:grid-cols-2">
        <Card className="p-4">
          <h3 className="mb-3 text-sm font-bold text-ink">Farmer Balances</h3>
          <div className="space-y-2">
            {(balances.data?.farmers ?? []).length === 0 && <p className="text-sm text-slate-500">No outstanding crates with farmers.</p>}
            {(balances.data?.farmers ?? []).map((entry) => (
              <div key={entry.farmerId} className="flex items-center justify-between rounded-md bg-field px-3 py-2 text-sm">
                <span className="font-semibold text-ink">{entry.farmer.user.name}</span>
                <span className="font-bold text-leaf">{entry.balance}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <h3 className="mb-3 text-sm font-bold text-ink">Buyer Balances</h3>
          <div className="space-y-2">
            {(balances.data?.buyers ?? []).length === 0 && <p className="text-sm text-slate-500">No outstanding crates with buyers.</p>}
            {(balances.data?.buyers ?? []).map((entry) => (
              <div key={entry.buyerId} className="flex items-center justify-between rounded-md bg-field px-3 py-2 text-sm">
                <span className="font-semibold text-ink">{entry.buyer.businessName}</span>
                <span className="font-bold text-leaf">{entry.balance}</span>
              </div>
            ))}
          </div>
        </Card>
      </section>
      <DataTable
        title={t("crateHistoryTitle")}
        rows={transactions.data ?? []}
        getKey={(row) => row.id}
        columns={[
          { key: "date", header: "Date", render: (row) => date(row.createdAt) },
          { key: "party", header: "Party", render: (row) => row.farmer?.user.name ?? row.buyer?.businessName ?? "-" },
          { key: "direction", header: "Direction", render: (row) => row.direction.replace(/_/g, " ") },
          { key: "quantity", header: "Quantity", render: (row) => <span className="font-bold text-ink">{row.quantity}</span> },
          { key: "note", header: "Note", render: (row) => row.note ?? "-" }
        ]}
      />
      <Drawer open={drawerOpen} title={t("addCrateTitle")} onClose={() => setDrawerOpen(false)}>
        <CrateEntryDesk onSaved={() => setDrawerOpen(false)} />
      </Drawer>
    </div>
  );
}

/* -------------------------------- Shared bits -------------------------------- */

function InvoiceActions({
  sale,
  onPreview
}: {
  sale: Sale;
  onPreview: (recipient: InvoiceRecipient) => void;
}) {
  return (
    <div className="flex min-w-[260px] flex-wrap gap-2">
      <Button className="h-8 bg-white px-2.5 text-xs text-ink ring-1 ring-line hover:bg-field" onClick={() => onPreview("farmer")}>
        <Send className="h-3.5 w-3.5" />
        Farmer
      </Button>
      <Button className="h-8 bg-white px-2.5 text-xs text-ink ring-1 ring-line hover:bg-field" onClick={() => onPreview("buyer")}>
        <Send className="h-3.5 w-3.5" />
        Buyer
      </Button>
      <Button className="h-8 bg-leaf px-2.5 text-xs text-white hover:bg-leaf/90" onClick={() => onPreview("both")}>
        <Send className="h-3.5 w-3.5" />
        Both
      </Button>
    </div>
  );
}

function MandiControlStrip({ sold, pending, paid, overdue }: { sold: number; pending: number; paid: number; overdue: number }) {
  return (
    <Card className="p-4">
      <div className="grid gap-3 md:grid-cols-4">
        <ControlMetric label="Risk transferred" value={String(sold)} helper="Sale receipt created" icon={ShieldCheck} tone="leaf" />
        <ControlMetric label="Farmer pending" value={String(pending)} helper="Needs settlement follow-up" icon={WalletCards} tone="spice" />
        <ControlMetric label="Paid sales" value={String(paid)} helper="Closed ledger" icon={ReceiptText} tone="leaf" />
        <ControlMetric label="Overdue 3d+" value={String(overdue)} helper="Escalate today" icon={AlertTriangle} tone="red" />
      </div>
    </Card>
  );
}

function ControlMetric({ label, value, helper, icon: Icon, tone }: { label: string; value: string; helper: string; icon: typeof ShieldCheck; tone: "leaf" | "spice" | "red" }) {
  const color = tone === "leaf" ? "text-leaf" : tone === "spice" ? "text-spice" : "text-red-600";
  return (
    <div className="flex items-center gap-3 rounded-md bg-field p-3">
      <span className={`flex h-9 w-9 items-center justify-center rounded-md bg-white ${color}`}>
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <p className="text-xs font-bold uppercase text-slate-500">{label}</p>
        <p className="text-lg font-black text-ink">{value}</p>
        <p className="text-xs font-semibold text-slate-500">{helper}</p>
      </div>
    </div>
  );
}

function RiskBadge({ sale }: { sale: Sale }) {
  const age = daysSince(sale.createdAt);
  if (sale.paymentStatus === "PAID") {
    return <span className="inline-flex items-center gap-1 rounded-md bg-leaf/10 px-2 py-1 text-xs font-bold text-leaf"><ShieldCheck className="h-3.5 w-3.5" /> Closed</span>;
  }
  if (age >= 3) {
    return <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-xs font-bold text-red-600"><AlertTriangle className="h-3.5 w-3.5" /> Overdue {age}d</span>;
  }
  return <span className="inline-flex items-center gap-1 rounded-md bg-field px-2 py-1 text-xs font-bold text-soil"><ShieldCheck className="h-3.5 w-3.5" /> Buyer risk</span>;
}

function DocumentActions({ sale }: { sale: Sale }) {
  const [error, setError] = useState("");
  async function handleDownload(type: "farmer" | "buyer") {
    try {
      setError("");
      const slug = type === "farmer" ? "farmer-receipt" : "buyer-invoice";
      await downloadPdf(`/documents/sales/${sale.id}/${slug}.pdf`, `${slug}-${sale.billNumber}.pdf`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed");
    }
  }
  return (
    <div className="min-w-[180px]">
      <p className="mb-1.5 text-[11px] font-bold text-slate-500">{sale.billNumber}</p>
      <div className="flex flex-wrap gap-2">
        <Button className="h-8 bg-white px-2.5 text-xs text-ink ring-1 ring-line hover:bg-field" type="button" onClick={() => handleDownload("farmer")}>
          <Download className="h-3.5 w-3.5" />
          Parchi
        </Button>
        <Button className="h-8 bg-white px-2.5 text-xs text-ink ring-1 ring-line hover:bg-field" type="button" onClick={() => handleDownload("buyer")}>
          <Download className="h-3.5 w-3.5" />
          Bill
        </Button>
      </div>
      {error ? <p className="mt-1 text-xs font-semibold text-red-600">{error}</p> : null}
    </div>
  );
}

function SentInvoiceList({ messages }: { messages: WhatsAppMessage[] }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-line p-5">
        <h3 className="text-lg font-bold text-ink">Sent Invoice History</h3>
        <p className="mt-1 text-sm text-slate-500">Farmer receipt ane buyer invoice WhatsApp outbox list.</p>
      </div>
      <div className="divide-y divide-line bg-white">
        {messages.length === 0 ? <p className="p-5 text-sm text-slate-500">No invoice messages sent yet.</p> : null}
        {messages.slice(0, 12).map((message) => (
          <div key={message.id} className="grid gap-3 p-4 lg:grid-cols-[1fr_0.55fr]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-field px-2 py-1 text-xs font-bold text-soil">{message.metadata?.type === "FARMER_RECEIPT" ? "Farmer Receipt" : "Buyer Invoice"}</span>
                <span className="text-xs font-semibold text-slate-500">{new Date(message.createdAt).toLocaleString("en-IN")}</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-ink">{message.message}</p>
            </div>
            <div className="rounded-md bg-field p-3 text-sm">
              <p className="font-bold text-ink">To: {message.receiver}</p>
              <p className="mt-1 text-slate-600">Status: {message.status}</p>
              <p className="mt-1 break-all text-xs text-slate-500">Sale: {message.metadata?.saleId ?? "-"}</p>
              <p className="mt-1 break-all text-xs text-slate-500">PDF: {message.metadata?.documentPath ?? "-"}</p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function buildFarmerInvoiceMessage(sale: Sale) {
  return [
    `Namaste ${sale.farmer.user.name},`,
    "",
    "Tamari sale receipt:",
    `Maal: ${sale.arrival.product.name}`,
    `Quantity: ${sale.arrival.quantity} ${sale.arrival.unit}`,
    `Rate: Rs ${sale.sellingRate}/${sale.arrival.unit}`,
    `Gross: Rs ${sale.totalAmount}`,
    `Commission: Rs ${sale.commissionAmount}`,
    `Expenses: Rs ${sale.expenseAmount}`,
    `Tamne payable: Rs ${sale.farmerPayableAmount}`,
    `Payment status: ${sale.paymentStatus}`,
    "",
    `Receipt No: ${sale.billNumber}`
  ].join("\n");
}

function buildBuyerInvoiceMessage(sale: Sale) {
  return [
    `Hello ${sale.buyer.businessName},`,
    "",
    "Invoice details:",
    `Product: ${sale.arrival.product.name}`,
    `Quantity: ${sale.arrival.quantity} ${sale.arrival.unit}`,
    `Rate: Rs ${sale.sellingRate}/${sale.arrival.unit}`,
    `Invoice total: Rs ${sale.totalAmount}`,
    `Payment status: ${sale.paymentStatus}`,
    "",
    `Invoice No: ${sale.billNumber}`
  ].join("\n");
}

/* -------------------------------- Reports -------------------------------- */

function ReportsPage() {
  const t = useT();
  const token = useAuthStore((state) => state.token);
  const summary = useQuery({ queryKey: ["dalal-report-summary"], queryFn: () => apiGet<Summary>("/dashboard/summary"), enabled: Boolean(token) });
  const report = useQuery({ queryKey: ["dalal-daily-sales-report"], queryFn: () => apiGet<Sale[]>("/reports/daily-sales"), enabled: Boolean(token) });
  const totals = useMemo(() => summarizeSales(report.data ?? []), [report.data]);

  return (
    <div className="space-y-5">
      <PageHeader title={t("pageReportsTitle")} subtitle={t("pageReportsSubtitle")} />
      <QueryState loading={summary.isLoading || report.isLoading} error={summary.error ?? report.error} />
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        <StatCard label="Today's Arrival" value={`${summary.data?.todaysArrivalKg ?? 0} KG`} helper={`${summary.data?.todaysArrivalLots ?? 0} lots`} icon={PackageCheck} />
        <StatCard label="Today's Sales" value={currency(summary.data?.todaysSales ?? 0)} helper={`${summary.data?.todaysSaleCount ?? 0} completed`} icon={ReceiptText} emphasis />
        <StatCard label="Pending" value={currency(summary.data?.pendingPayments ?? 0)} helper="Ledger balance" icon={WalletCards} />
        <StatCard label="Active Farmers" value={String(summary.data?.activeFarmers ?? 0)} helper="Farmer base" icon={Users} />
        <StatCard label="Active Buyers" value={String(summary.data?.activeBuyers ?? 0)} helper="Buyer base" icon={Store} />
      </section>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard label="Report Sale Value" value={currency(totals.saleValue)} helper="Filtered report total" icon={ReceiptText} />
        <StatCard label="Report Commission" value={currency(totals.commission)} helper="Commission report" icon={IndianRupee} />
        <StatCard label="Farmer Settlement" value={currency(totals.farmerPayable)} helper="Payable report" icon={WalletCards} />
      </section>
      <DataTable title={t("dailySalesReportTitle")} description="Use CSV endpoint `/api/v1/reports/daily-sales.csv` for export." rows={report.data ?? []} getKey={(row) => row.id} columns={[
        { key: "date", header: "Date", render: (row) => date(row.createdAt) },
        { key: "farmer", header: "Farmer", render: (row) => row.farmer.user.name },
        { key: "buyer", header: "Buyer", render: (row) => row.buyer.businessName },
        { key: "product", header: "Product", render: (row) => row.arrival.product.name },
        { key: "gross", header: "Gross", render: (row) => currency(Number(row.totalAmount)) },
        { key: "commission", header: "Commission", render: (row) => currency(Number(row.commissionAmount)) },
        { key: "expenses", header: "Expenses", render: (row) => currency(Number(row.expenseAmount)) },
        { key: "payable", header: "Farmer Payable", render: (row) => currency(Number(row.farmerPayableAmount)) }
      ]} />
      <CommissionRulesPanel />
    </div>
  );
}

type CommissionRule = {
  id: string;
  commissionType: "PERCENTAGE" | "FIXED";
  percentage: string | null;
  fixedAmount: string | null;
  farmer: { user: { name: string } } | null;
  product: { name: string } | null;
};

function CommissionRulesPanel() {
  const t = useT();
  const token = useAuthStore((state) => state.token);
  const queryClient = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const rules = useQuery({ queryKey: ["commission-rules"], queryFn: () => apiGet<CommissionRule[]>("/commission-rules"), enabled: Boolean(token) });
  const remove = useMutation({
    mutationFn: (id: string) => apiDelete(`/commission-rules/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["commission-rules"] })
  });

  return (
    <>
      <DataTable
        title={t("commissionRulesTitle")}
        description={t("commissionRulesCopy")}
        rows={rules.data ?? []}
        getKey={(row) => row.id}
        columns={[
          { key: "farmer", header: "Farmer", render: (row) => row.farmer?.user.name ?? "-" },
          { key: "product", header: "Product", render: (row) => row.product?.name ?? "-" },
          { key: "type", header: "Type", render: (row) => row.commissionType },
          { key: "value", header: "Value", render: (row) => row.commissionType === "PERCENTAGE" ? `${row.percentage}%` : currency(Number(row.fixedAmount)) },
          {
            key: "action", header: "", render: (row) => (
              <Button className="h-8 bg-white px-2.5 text-xs text-red-600 ring-1 ring-line hover:bg-field" onClick={() => remove.mutate(row.id)} disabled={remove.isPending}>
                {t("remove")}
              </Button>
            )
          }
        ]}
      />
      <div className="flex justify-end">
        <AddButton label={t("addCommissionRule")} onClick={() => setDrawerOpen(true)} secondary />
      </div>
      <Drawer open={drawerOpen} title={t("addCommissionRule")} onClose={() => setDrawerOpen(false)}>
        <CommissionRuleEntryDesk onSaved={() => setDrawerOpen(false)} />
      </Drawer>
    </>
  );
}

function CommissionRuleEntryDesk({ onSaved }: { onSaved: () => void }) {
  const t = useT();
  const { farmers, products } = useDalalOptions();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ farmerId: "", productId: "", commissionType: "PERCENTAGE" as "PERCENTAGE" | "FIXED", percentage: "6", fixedAmount: "0" });
  const create = useMutation({
    mutationFn: () => apiPost("/commission-rules", {
      farmerId: form.farmerId || undefined,
      productId: form.productId || undefined,
      commissionType: form.commissionType,
      percentage: form.commissionType === "PERCENTAGE" ? Number(form.percentage) : undefined,
      fixedAmount: form.commissionType === "FIXED" ? Number(form.fixedAmount) : undefined
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commission-rules"] });
      onSaved();
    }
  });
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); create.mutate(); }}>
      <FieldLabel label="Farmer (optional)">
        <SelectField value={form.farmerId} onChange={(e) => setForm({ ...form, farmerId: e.target.value })}>
          <option value="">{t("selectOption")}</option>
          {(farmers.data ?? []).map((farmer) => <option key={farmer.id} value={farmer.id}>{farmer.user.name}</option>)}
        </SelectField>
      </FieldLabel>
      <FieldLabel label="Product (optional)">
        <SelectField value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}>
          <option value="">{t("selectOption")}</option>
          {(products.data ?? []).map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
        </SelectField>
      </FieldLabel>
      <FieldLabel label="Type">
        <SelectField value={form.commissionType} onChange={(e) => setForm({ ...form, commissionType: e.target.value as "PERCENTAGE" | "FIXED" })}>
          <option value="PERCENTAGE">Percentage</option>
          <option value="FIXED">Fixed Amount</option>
        </SelectField>
      </FieldLabel>
      {form.commissionType === "PERCENTAGE" ? (
        <FieldLabel label="Percentage %"><Input required type="number" value={form.percentage} onChange={(e) => setForm({ ...form, percentage: e.target.value })} /></FieldLabel>
      ) : (
        <FieldLabel label="Fixed Amount (₹)"><Input required type="number" value={form.fixedAmount} onChange={(e) => setForm({ ...form, fixedAmount: e.target.value })} /></FieldLabel>
      )}
      <div className="flex items-end justify-between gap-3 sm:col-span-2">
        <FormMessage error={create.error} />
        <Button className="h-10" disabled={create.isPending || (!form.farmerId && !form.productId)}>{create.isPending ? t("saving") : t("save")}</Button>
      </div>
    </form>
  );
}

function summarizeSales(rows: Sale[]) {
  return rows.reduce(
    (sum, row) => ({
      saleValue: sum.saleValue + Number(row.totalAmount),
      commission: sum.commission + Number(row.commissionAmount),
      expenses: sum.expenses + Number(row.expenseAmount),
      farmerPayable: sum.farmerPayable + Number(row.farmerPayableAmount)
    }),
    { saleValue: 0, commission: 0, expenses: 0, farmerPayable: 0 }
  );
}

function summarizeRisk(rows: Sale[]) {
  return rows.reduce(
    (sum, row) => ({
      sold: sum.sold + 1,
      pending: sum.pending + (row.paymentStatus === "PAID" ? 0 : 1),
      paid: sum.paid + (row.paymentStatus === "PAID" ? 1 : 0),
      overdue: sum.overdue + (row.paymentStatus !== "PAID" && daysSince(row.createdAt) >= 3 ? 1 : 0)
    }),
    { sold: 0, pending: 0, paid: 0, overdue: 0 }
  );
}

function date(value: string) {
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

function number(value: string) {
  return Number(value).toLocaleString("en-IN");
}
