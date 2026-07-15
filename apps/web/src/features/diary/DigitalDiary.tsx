import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen } from "lucide-react";
import { Card } from "../../components/ui/card";
import { SearchFilter } from "../../components/ui/search-filter";
import { apiGet } from "../../lib/api";
import { useAuthStore } from "../../store/auth-store";

type DiaryRow = {
  id: string;
  arrivalNumber: string;
  quantity: string;
  unit: string;
  status: string;
  farmer: { village: string; user: { name: string } };
  product: { name: string };
};

export function DigitalDiary() {
  const token = useAuthStore((state) => state.token);
  const [search, setSearch] = useState("");
  const diary = useQuery({
    queryKey: ["digital-diary", search],
    queryFn: () => apiGet<DiaryRow[]>(`/diary/today?search=${encodeURIComponent(search)}`),
    enabled: Boolean(token)
  });

  return (
    <Card className="p-5 sm:p-6 border border-line shadow-[0_2px_8px_-2px_rgba(0,0,0,0.02)]">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-leaf/10 text-leaf border border-leaf/20">
          <BookOpen className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-base font-bold text-ink tracking-tight">Dalal Digital Diary</h3>
          <p className="text-xs font-semibold text-soil mt-0.5">Today&apos;s register, searchable by name or village</p>
        </div>
      </div>
      <SearchFilter value={search} onChange={setSearch} placeholder="Search farmer, product, village" />
      <div className="mt-4 space-y-3">
        {diary.isLoading ? <p className="text-xs font-semibold text-soil animate-pulse">Loading diary...</p> : null}
        {diary.isError ? <p className="text-xs font-bold text-rose-500">{diary.error.message}</p> : null}
        {(diary.data ?? []).slice(0, 6).map((row) => (
          <div key={row.id} className="flex items-center justify-between gap-3 rounded-xl border border-line hover:border-soil/40 bg-field/40 hover:bg-field p-3.5 transition-all duration-300">
            <div>
              <p className="font-semibold text-sm text-ink">{row.farmer.user.name} · {row.product.name}</p>
              <p className="text-xs font-medium text-soil mt-1">{row.farmer.village} · {row.quantity} {row.unit}</p>
            </div>
            <span className={`inline-flex items-center text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${row.status === "SOLD" ? "bg-leaf/10 text-leaf border-leaf/20" : "bg-spice/10 text-spice border-spice/20"}`}>
              {row.status}
            </span>
          </div>
        ))}
        {!diary.isLoading && (diary.data ?? []).length === 0 ? <p className="text-xs font-semibold text-soil">No diary entries today.</p> : null}
      </div>
    </Card>
  );
}
