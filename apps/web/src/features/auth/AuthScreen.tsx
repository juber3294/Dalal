import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { LogIn, Mic, ShieldCheck, UserPlus, Zap } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { apiPost } from "../../lib/api";
import { useAuthStore } from "../../store/auth-store";

type AuthResponse = {
  user: { id: string; name: string; role: "SUPER_ADMIN" | "DALAL" | "FARMER" | "BUYER" | "STAFF" | "APMC_ADMIN" };
  accessToken: string;
};

const SIGNUP_ROLES = ["DALAL", "FARMER", "BUYER"] as const;
type SignupRole = (typeof SIGNUP_ROLES)[number];

const BUSINESS_TYPES = ["HOTEL", "RESTAURANT", "RETAIL_SHOP", "WHOLESALER", "TRADER"];

export function AuthScreen() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const setSession = useAuthStore((state) => state.setSession);
  const [form, setForm] = useState({
    name: "",
    mobile: "",
    email: "",
    password: "",
    role: "DALAL" as SignupRole,
    businessName: "",
    licenseNumber: "",
    apmcName: "",
    city: "",
    commissionPercentage: "5",
    village: "",
    address: "",
    businessType: BUSINESS_TYPES[0]
  });

  const mutation = useMutation({
    mutationFn: () => {
      if (mode === "login") {
        return apiPost<AuthResponse>("/auth/login", { mobile: form.mobile, password: form.password });
      }

      const base = { name: form.name, mobile: form.mobile, email: form.email || undefined, password: form.password, role: form.role };
      const byRole =
        form.role === "DALAL"
          ? {
              businessName: form.businessName,
              licenseNumber: form.licenseNumber,
              apmcName: form.apmcName,
              city: form.city,
              commissionPercentage: Number(form.commissionPercentage)
            }
          : form.role === "FARMER"
          ? { village: form.village, address: form.address || undefined }
          : { businessName: form.businessName, businessType: form.businessType, address: form.address || undefined };

      return apiPost<AuthResponse>("/auth/register", { ...base, ...byRole });
    },
    onSuccess: (data) => setSession(data)
  });

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <Card className="grid w-full max-w-5xl overflow-hidden lg:grid-cols-[1.05fr_0.95fr]">
        <section className="bg-ink p-6 text-white sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-md bg-leaf">
              <Zap className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#b9d8b9]">Digital APMC</p>
              <h1 className="text-2xl font-bold">Dalal OS</h1>
            </div>
          </div>
          <div className="mt-10 max-w-md">
            <h2 className="text-3xl font-bold leading-tight sm:text-4xl">Built for morning mandi speed.</h2>
            <p className="mt-4 text-sm leading-6 text-slate-200">Voice entry, diary, hisab, arrivals, sales, and WhatsApp automation in one focused workspace.</p>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {[
              { icon: Mic, title: "Gujarati voice entry" },
              { icon: ShieldCheck, title: "Tenant-safe ledgers" }
            ].map((item) => (
              <div key={item.title} className="rounded-md bg-white/10 p-4">
                <item.icon className="h-5 w-5 text-[#b9d8b9]" />
                <p className="mt-3 text-sm font-bold">{item.title}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="bg-paper p-6 sm:p-8">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase text-leaf">{mode === "login" ? "Secure login" : "New workspace"}</p>
          <h1 className="mt-1 text-2xl font-bold text-ink">{mode === "login" ? "Sign in" : "Create account"}</h1>
          <p className="mt-1 text-sm text-slate-500">Access for dalals, farmers, and buyers.</p>
        </div>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            mutation.mutate();
          }}
        >
          {mode === "register" ? (
            <>
              <Input placeholder="Full name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
              <Input placeholder="Email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
              <select
                className="h-10 w-full rounded-md border border-line bg-white px-3 text-sm outline-none focus:border-leaf focus:ring-2 focus:ring-leaf/15"
                value={form.role}
                onChange={(event) => setForm({ ...form, role: event.target.value as SignupRole })}
              >
                {SIGNUP_ROLES.map((role) => <option key={role}>{role}</option>)}
              </select>

              {form.role === "DALAL" ? (
                <>
                  <Input placeholder="Business name" value={form.businessName} onChange={(event) => setForm({ ...form, businessName: event.target.value })} required />
                  <Input placeholder="APMC license number" value={form.licenseNumber} onChange={(event) => setForm({ ...form, licenseNumber: event.target.value })} required />
                  <Input placeholder="APMC name" value={form.apmcName} onChange={(event) => setForm({ ...form, apmcName: event.target.value })} required />
                  <Input placeholder="City" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} required />
                  <Input
                    placeholder="Commission %"
                    type="number"
                    step="0.01"
                    value={form.commissionPercentage}
                    onChange={(event) => setForm({ ...form, commissionPercentage: event.target.value })}
                    required
                  />
                </>
              ) : null}

              {form.role === "FARMER" ? (
                <>
                  <Input placeholder="Village" value={form.village} onChange={(event) => setForm({ ...form, village: event.target.value })} required />
                  <Input placeholder="Address (optional)" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
                </>
              ) : null}

              {form.role === "BUYER" ? (
                <>
                  <Input placeholder="Business name" value={form.businessName} onChange={(event) => setForm({ ...form, businessName: event.target.value })} required />
                  <select
                    className="h-10 w-full rounded-md border border-line bg-white px-3 text-sm outline-none focus:border-leaf focus:ring-2 focus:ring-leaf/15"
                    value={form.businessType}
                    onChange={(event) => setForm({ ...form, businessType: event.target.value })}
                  >
                    {BUSINESS_TYPES.map((type) => <option key={type}>{type}</option>)}
                  </select>
                  <Input placeholder="Address (optional)" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
                </>
              ) : null}
            </>
          ) : null}
          <Input placeholder="Mobile number" value={form.mobile} onChange={(event) => setForm({ ...form, mobile: event.target.value })} required />
          <Input placeholder="Password" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
          {mutation.isError ? <p className="text-sm font-medium text-red-600">{mutation.error.message}</p> : null}
          <Button className="h-12 w-full text-base" disabled={mutation.isPending}>
            {mode === "login" ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {mutation.isPending ? "Please wait" : mode === "login" ? "Login" : "Register"}
          </Button>
        </form>

        <button className="mt-5 text-sm font-bold text-leaf" onClick={() => setMode(mode === "login" ? "register" : "login")}>
          {mode === "login" ? "Create a new account" : "Already have an account? Login"}
        </button>
        </section>
      </Card>
    </main>
  );
}
