import { useQuery } from "@tanstack/react-query";
import { TrendingUp } from "lucide-react";
import { Card } from "../../components/ui/card";
import { apiGet } from "../../lib/api";
import { useAuthStore } from "../../store/auth-store";
import { useT } from "../../lib/i18n";

type Rate = {
  id: string;
  date: string;
  minPrice: string;
  maxPrice: string;
  demandLevel: string;
  arrivalQuantity: string;
  product: { name: string };
};

export function MarketRates() {
  const t = useT();
  const token = useAuthStore((state) => state.token);
  const rates = useQuery({ queryKey: ["market-rates"], queryFn: () => apiGet<Rate[]>("/market-rates"), enabled: Boolean(token) });

  return (
    <Card className="p-5 sm:p-6 border border-line shadow-[0_2px_8px_-2px_rgba(0,0,0,0.02)]">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-leaf/10 text-leaf border border-leaf/20">
          <TrendingUp className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-base font-bold text-ink tracking-tight">Market Rates</h3>
          <p className="text-xs font-semibold text-soil mt-0.5">{t("marketRateUpdatedFromSales")}</p>
        </div>
      </div>
      {rates.isLoading ? <p className="text-xs font-semibold text-soil animate-pulse">Loading rates...</p> : null}
      {rates.isError ? <p className="text-xs font-bold text-rose-500">{rates.error.message}</p> : null}
      <div className="space-y-3">
        {(rates.data ?? []).slice(0, 5).map((rate) => (
          <div key={rate.id} className="flex items-center justify-between gap-3 rounded-xl border border-line hover:border-soil/40 bg-field/40 hover:bg-field p-3.5 transition-all duration-300">
            <div>
              <p className="font-bold text-ink text-sm">{rate.product.name}</p>
              <p className="text-[10px] font-bold text-soil mt-1">Arrival: {rate.arrivalQuantity} · {new Date(rate.date).toLocaleDateString("en-IN")}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="font-extrabold text-sm text-ink">Rs {rate.minPrice}-{rate.maxPrice}</p>
              <span className={`inline-flex items-center text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border mt-1.5 ${rate.demandLevel === "HIGH" ? "bg-leaf/10 text-leaf border-leaf/20" : rate.demandLevel === "MEDIUM" ? "bg-spice/10 text-spice border-spice/20" : "bg-rose-50 text-rose-600 border-rose-200"}`}>
                {rate.demandLevel} Demand
              </span>
            </div>
          </div>
        ))}
        {!rates.isLoading && (rates.data ?? []).length === 0 ? <p className="text-xs font-semibold text-soil">No market rates yet.</p> : null}
      </div>
    </Card>
  );
}
