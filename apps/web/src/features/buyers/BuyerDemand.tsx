import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Store } from "lucide-react";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { apiGet, apiPatch } from "../../lib/api";
import { currency } from "../../lib/utils";
import { useAuthStore } from "../../store/auth-store";
import { useT } from "../../lib/i18n";

type Order = {
  id: string;
  status: string;
  totalAmount: string;
  buyer: { businessName: string; businessType: string };
  items: { id: string; quantity: string; expectedRate: string; product: { name: string } }[];
};

export function BuyerDemand() {
  const t = useT();
  const token = useAuthStore((state) => state.token);
  const queryClient = useQueryClient();
  const orders = useQuery({ queryKey: ["orders"], queryFn: () => apiGet<Order[]>("/orders"), enabled: Boolean(token) });
  const status = useMutation({
    mutationFn: ({ id, next }: { id: string; next: string }) => apiPatch(`/orders/${id}/status`, { status: next }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["orders"] })
  });

  const statusColors: Record<string, string> = {
    ACCEPTED: "bg-sky/10 text-sky border-sky/20",
    PROCESSING: "bg-spice/10 text-spice border-spice/20",
    DELIVERED: "bg-leaf/10 text-leaf border-leaf/20",
    CANCELLED: "bg-rose-50 text-rose-600 border-rose-200"
  };

  const actionButtonTones: Record<string, string> = {
    ACCEPTED: "bg-sky/10 hover:bg-sky text-sky hover:text-white border border-sky/20 hover:border-sky",
    PROCESSING: "bg-spice/10 hover:bg-spice text-spice hover:text-white border border-spice/20 hover:border-spice",
    DELIVERED: "bg-leaf/10 hover:bg-leaf text-leaf hover:text-white border border-leaf/20 hover:border-leaf",
    CANCELLED: "bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-100 hover:border-rose-600"
  };

  return (
    <Card className="p-5 sm:p-6 border border-line shadow-[0_2px_8px_-2px_rgba(0,0,0,0.02)]">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky/10 text-sky border border-sky/20">
          <Store className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-base font-bold text-ink tracking-tight">{t("buyerOrdersTitle")}</h3>
          <p className="text-xs font-semibold text-soil mt-0.5">{t("buyerOrdersCopy")}</p>
        </div>
      </div>
      {orders.isLoading ? <p className="text-xs font-semibold text-soil animate-pulse">Loading buyer orders...</p> : null}
      {orders.isError ? <p className="text-xs font-bold text-rose-500">{orders.error.message}</p> : null}
      <div className="space-y-3">
        {(orders.data ?? []).slice(0, 5).map((order) => (
          <div key={order.id} className="group rounded-xl border border-line hover:border-soil/40 bg-paper p-4.5 transition-all duration-300 hover:-translate-y-1 shadow-[0_2px_8px_-2px_rgba(0,0,0,0.02)] hover:shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <p className="font-bold text-ink tracking-tight text-sm">{order.buyer.businessName}</p>
              <span className="inline-flex text-[10px] items-center rounded-full bg-field border border-line px-2 py-0.5 font-bold tracking-tight text-soil">{order.buyer.businessType}</span>
            </div>
            <p className="mt-2 text-xs font-semibold text-soil leading-relaxed">{order.items.map((item) => `${item.product.name} ${item.quantity}`).join(", ")}</p>
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs font-extrabold text-ink">{currency(Number(order.totalAmount))}</span>
              <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border uppercase tracking-wider ${statusColors[order.status] ?? "bg-field text-soil border-line"}`}>
                {order.status}
              </span>
            </div>
            <div className="mt-3.5 pt-3 border-t border-line flex flex-wrap gap-2">
              {["ACCEPTED", "PROCESSING", "DELIVERED", "CANCELLED"].map((next) => (
                <Button key={next} className={`h-7 px-2.5 rounded-lg text-[9px] font-extrabold uppercase tracking-wider transition-all duration-200 ${actionButtonTones[next]}`} disabled={status.isPending} onClick={() => status.mutate({ id: order.id, next })}>{next}</Button>
              ))}
            </div>
          </div>
        ))}
        {!orders.isLoading && (orders.data ?? []).length === 0 ? <p className="text-xs font-semibold text-soil">No buyer orders yet.</p> : null}
      </div>
    </Card>
  );
}
