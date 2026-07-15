import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowRight, LogIn, Mic, ShieldCheck, Sparkles, UserPlus, Zap } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { apiPost } from "../../lib/api";
import { useAuthStore } from "../../store/auth-store";

type AuthResponse = {
  user: {
    id: string;
    name: string;
    role: "SUPER_ADMIN" | "DALAL" | "FARMER" | "BUYER" | "STAFF" | "APMC_ADMIN";
  };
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
        return apiPost<AuthResponse>("/auth/login", {
          mobile: form.mobile,
          password: form.password
        });
      }
      const base = {
        name: form.name,
        mobile: form.mobile,
        email: form.email || undefined,
        password: form.password,
        role: form.role
      };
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
            : {
                businessName: form.businessName,
                businessType: form.businessType,
                address: form.address || undefined
              };
      return apiPost<AuthResponse>("/auth/register", { ...base, ...byRole });
    },
    onSuccess: (data) => setSession(data)
  });

  return (
    <main className="min-h-screen bg-field">
      <div className="mx-auto grid min-h-screen w-full max-w-[1400px] items-stretch gap-0 p-4 lg:grid-cols-[1.1fr_0.9fr] lg:gap-6 lg:p-8">
        {/* HERO / DARK PANEL */}
        <section className="relative overflow-hidden rounded-3xl bg-grad-hero p-8 text-white sm:p-12">
          <div className="absolute inset-0 bg-dot-grid opacity-70" aria-hidden />
          <div className="absolute -right-24 top-16 h-72 w-72 rounded-full bg-leaf/30 blur-3xl" aria-hidden />
          <div className="absolute -bottom-16 -left-10 h-64 w-64 rounded-full bg-accent/20 blur-3xl" aria-hidden />
          <div className="bg-noise absolute inset-0" aria-hidden />

          <div className="relative flex h-full flex-col">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-grad-accent text-ink shadow-glow">
                <Sparkles className="h-5 w-5" strokeWidth={2.6} />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent">
                  Digital APMC
                </p>
                <h1 className="font-display text-2xl font-bold tracking-tightest">Mandi OS</h1>
              </div>
            </div>

            <div className="mt-14 max-w-lg">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-white/80">
                <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-glow" />
                Live in 40+ mandis
              </span>
              <h2 className="mt-6 font-display text-4xl font-bold leading-[1.05] tracking-tightest sm:text-[52px]">
                Built for morning{" "}
                <span className="relative inline-block">
                  <span className="relative z-10 text-accent">mandi speed.</span>
                  <span className="absolute inset-x-0 bottom-1 -z-0 h-2 rounded-full bg-accent/25" />
                </span>
              </h2>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/70">
                Voice entry, digital diary, hisab, arrivals, sales, payments, and WhatsApp
                automation — one workspace, zero rush-hour chaos.
              </p>
            </div>

            <div className="mt-10 grid gap-3 sm:grid-cols-2 sm:gap-4">
              {[
                { icon: Mic, title: "Gujarati voice entry", desc: "Speak it, we log it." },
                { icon: ShieldCheck, title: "Tenant-safe ledgers", desc: "Every dalal, separated." },
                { icon: Zap, title: "Rush-mode UI", desc: "10x fewer taps at peak." },
                { icon: Sparkles, title: "WhatsApp bill flow", desc: "Auto-send hisab to buyers." }
              ].map((item) => (
                <div
                  key={item.title}
                  className="group rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm transition hover:border-accent/40 hover:bg-white/[0.07]"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.06] text-accent ring-1 ring-white/10">
                    <item.icon className="h-4 w-4" strokeWidth={2.2} />
                  </span>
                  <p className="mt-3 text-[13.5px] font-semibold text-white">{item.title}</p>
                  <p className="mt-0.5 text-[12px] text-white/60">{item.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-auto pt-10">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] font-semibold uppercase tracking-widest text-white/45">
                <span>APMC-compliant</span>
                <span>·</span>
                <span>Offline-first</span>
                <span>·</span>
                <span>Made in India</span>
              </div>
            </div>
          </div>
        </section>

        {/* FORM PANEL */}
        <section className="relative flex flex-col justify-center rounded-3xl border border-line bg-paper p-6 shadow-panel sm:p-10">
          <div className="mx-auto w-full max-w-sm">
            <div className="mb-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-line bg-field px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.18em] text-soil">
                {mode === "login" ? "Secure login" : "New workspace"}
              </div>
              <h1 className="mt-4 font-display text-3xl font-bold tracking-tightest text-ink">
                {mode === "login" ? "Welcome back" : "Create your account"}
              </h1>
              <p className="mt-2 text-sm text-soil">
                Access for dalals, farmers, and buyers.
              </p>
            </div>

            {/* Mode switcher */}
            <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl border border-line bg-field p-1 text-sm font-semibold">
              {(["login", "register"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={
                    "h-9 rounded-lg transition-all " +
                    (mode === m
                      ? "bg-paper text-ink shadow-sm ring-1 ring-line"
                      : "text-soil hover:text-ink")
                  }
                >
                  {m === "login" ? "Sign in" : "Register"}
                </button>
              ))}
            </div>

            <form
              className="space-y-3.5"
              onSubmit={(event) => {
                event.preventDefault();
                mutation.mutate();
              }}
            >
              {mode === "register" ? (
                <>
                  <Input
                    placeholder="Full name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                  <Input
                    placeholder="Email (optional)"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                  <div className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-field p-1 text-xs font-semibold">
                    {SIGNUP_ROLES.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setForm({ ...form, role })}
                        className={
                          "h-9 rounded-lg transition-all " +
                          (form.role === role
                            ? "bg-paper text-ink shadow-sm ring-1 ring-line"
                            : "text-soil hover:text-ink")
                        }
                      >
                        {role}
                      </button>
                    ))}
                  </div>

                  {form.role === "DALAL" ? (
                    <>
                      <Input
                        placeholder="Business name"
                        value={form.businessName}
                        onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                        required
                      />
                      <Input
                        placeholder="APMC license number"
                        value={form.licenseNumber}
                        onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                        required
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <Input
                          placeholder="APMC name"
                          value={form.apmcName}
                          onChange={(e) => setForm({ ...form, apmcName: e.target.value })}
                          required
                        />
                        <Input
                          placeholder="City"
                          value={form.city}
                          onChange={(e) => setForm({ ...form, city: e.target.value })}
                          required
                        />
                      </div>
                      <Input
                        placeholder="Commission %"
                        type="number"
                        step="0.01"
                        value={form.commissionPercentage}
                        onChange={(e) =>
                          setForm({ ...form, commissionPercentage: e.target.value })
                        }
                        required
                      />
                    </>
                  ) : null}

                  {form.role === "FARMER" ? (
                    <>
                      <Input
                        placeholder="Village"
                        value={form.village}
                        onChange={(e) => setForm({ ...form, village: e.target.value })}
                        required
                      />
                      <Input
                        placeholder="Address (optional)"
                        value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                      />
                    </>
                  ) : null}

                  {form.role === "BUYER" ? (
                    <>
                      <Input
                        placeholder="Business name"
                        value={form.businessName}
                        onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                        required
                      />
                      <select
                        className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm font-medium text-ink outline-none focus:border-leaf focus:ring-4 focus:ring-leaf/12"
                        value={form.businessType}
                        onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                      >
                        {BUSINESS_TYPES.map((type) => (
                          <option key={type}>{type}</option>
                        ))}
                      </select>
                      <Input
                        placeholder="Address (optional)"
                        value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                      />
                    </>
                  ) : null}
                </>
              ) : null}

              <Input
                placeholder="Mobile number"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                required
              />
              <Input
                placeholder="Password"
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />

              {mutation.isError ? (
                <p className="rounded-lg border border-danger/25 bg-danger/8 px-3 py-2 text-sm font-semibold text-danger">
                  {mutation.error.message}
                </p>
              ) : null}

              <Button className="h-12 w-full text-[15px]" disabled={mutation.isPending}>
                {mode === "login" ? (
                  <LogIn className="h-4 w-4" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                {mutation.isPending
                  ? "Please wait..."
                  : mode === "login"
                    ? "Sign in to Mandi OS"
                    : "Create account"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <p className="mt-6 text-center text-[12px] text-soil">
              By continuing, you agree to the APMC data policy & terms.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
