import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock3, Scale } from "lucide-react";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { apiGet, apiPatch } from "../../lib/api";
import { useAuthStore } from "../../store/auth-store";
import { useT } from "../../lib/i18n";

type Arrival = {
  id: string;
  arrivalNumber: string;
  quantity: string;
  unit: string;
  qualityGrade: string;
  arrivalTime: string;
  status: string;
  farmer: { user: { name: string } };
  product: { name: string };
};

export function ArrivalBoard() {
  const t = useT();
  const token = useAuthStore((state) => state.token);
  const queryClient = useQueryClient();
  const arrivals = useQuery({ queryKey: ["arrivals"], queryFn: () => apiGet<Arrival[]>("/arrivals"), enabled: Boolean(token) });
  const status = useMutation({
    mutationFn: ({ id, next }: { id: string; next: string }) => apiPatch(`/arrivals/${id}/status`, { status: next }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["arrivals"] })
  });

  return (
    <Card className="p-5 sm:p-6 border border-line shadow-[0_2px_8px_-2px_rgba(0,0,0,0.02)]">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-leaf/10 text-leaf border border-leaf/20">
            <Scale className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-bold text-ink tracking-tight">{t("productArrivalsTitle")}</h3>
            <p className="text-xs font-semibold text-soil mt-0.5">{t("productArrivalsCopy")}</p>
          </div>
        </div>
      </div>
      {arrivals.isLoading ? <p className="text-xs font-semibold text-soil animate-pulse">Loading arrivals...</p> : null}
      {arrivals.isError ? <p className="text-xs font-bold text-rose-500">{arrivals.error.message}</p> : null}
      <div className="space-y-3">
        {(arrivals.data ?? []).slice(0, 5).map((arrival) => (
          <div key={arrival.id} className="group rounded-xl border border-line hover:border-soil/40 bg-paper p-4.5 transition-all duration-300 hover:-translate-y-1 shadow-[0_2px_8px_-2px_rgba(0,0,0,0.02)] hover:shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-ink tracking-tight">{arrival.arrivalNumber} · {arrival.farmer.user.name}</p>
                <p className="text-xs font-semibold text-soil mt-1">{arrival.product.name} · {arrival.quantity} {arrival.unit} · {arrival.qualityGrade}</p>
              </div>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${arrival.status === "SOLD" ? "bg-leaf/10 text-leaf border-leaf/20" : "bg-spice/10 text-spice border-spice/20"}`}>
                {arrival.status === "SOLD" ? <CheckCircle2 className="h-3 w-3" /> : <Clock3 className="h-3 w-3" />}
                {arrival.status}
              </span>
            </div>
            <p className="mt-2.5 text-[10px] font-bold text-soil">Arrival Time: {new Date(arrival.arrivalTime).toLocaleString("en-IN")}</p>
            {arrival.status !== "SOLD" ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button className="h-8 bg-leaf/10 hover:bg-leaf text-leaf hover:text-white border border-leaf/20 hover:border-leaf px-3.5 rounded-lg text-xs font-bold transition-all" disabled={status.isPending} onClick={() => status.mutate({ id: arrival.id, next: "READY_FOR_SALE" })}>Ready</Button>
                <Button className="h-8 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-100 hover:border-rose-600 px-3.5 rounded-lg text-xs font-bold transition-all" disabled={status.isPending} onClick={() => status.mutate({ id: arrival.id, next: "CANCELLED" })}>Cancel</Button>
              </div>
            ) : null}
          </div>
        ))}
        {!arrivals.isLoading && (arrivals.data ?? []).length === 0 ? <p className="text-xs font-semibold text-soil">No arrivals recorded yet.</p> : null}
      </div>
    </Card>
  );
}
