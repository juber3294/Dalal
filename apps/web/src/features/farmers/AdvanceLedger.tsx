import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { DataTable } from "../../components/ui/table";
import { Drawer } from "../../components/ui/drawer";
import { FieldLabel, SelectField, FormMessage } from "../../components/ui/form";
import { apiGet, apiPost } from "../../lib/api";
import { currency } from "../../lib/utils";
import { useAuthStore } from "../../store/auth-store";
import { useT } from "../../lib/i18n";
import { Plus } from "lucide-react";

type Advance = {
  id: string;
  farmerId: string;
  amount: string;
  note?: string;
  settledAt?: string;
  createdAt: string;
  farmer: { user: { name: string } };
};

type FarmerOption = {
  id: string;
  user: { name: string };
};

export function AdvanceLedger() {
  const t = useT();
  const token = useAuthStore((state) => state.token);
  const queryClient = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const advances = useQuery({
    queryKey: ["advances"],
    queryFn: () => apiGet<Advance[]>("/advances"),
    enabled: Boolean(token)
  });

  const settle = useMutation({
    mutationFn: (id: string) => apiPost(`/advances/${id}/settle`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["advances"] });
    }
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-bold text-ink">{t("advanceLedgerTitle")}</h3>
        <Button className="h-9 bg-leaf px-3 text-xs hover:bg-leaf/90" onClick={() => setDrawerOpen(true)}>
          <Plus className="h-4 w-4" />
          {t("addAdvanceTitle")}
        </Button>
      </div>

      <DataTable
        title={t("advanceLedgerTitle")}
        description={t("advanceLedgerCopy")}
        rows={advances.data ?? []}
        getKey={(row) => row.id}
        columns={[
          { key: "date", header: "Date", render: (row) => new Date(row.createdAt).toLocaleDateString("en-IN") },
          { key: "farmer", header: "Farmer", render: (row) => <span className="font-semibold text-ink">{row.farmer?.user?.name}</span> },
          { key: "amount", header: "Amount", render: (row) => <span className="font-bold text-leaf">{currency(Number(row.amount))}</span> },
          { key: "note", header: "Note", render: (row) => row.note || "-" },
          {
            key: "status", header: "Status", render: (row) => (
              row.settledAt ? (
                <span className="rounded-md bg-field px-2 py-1 text-xs font-bold text-slate-600">SETTLED</span>
              ) : (
                <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700">OUTSTANDING</span>
              )
            )
          },
          {
            key: "action", header: "Action", render: (row) => (
              !row.settledAt ? (
                <Button className="h-8 bg-transparent text-sm font-semibold text-leaf shadow-none hover:bg-leaf/10" onClick={() => settle.mutate(row.id)} disabled={settle.isPending}>
                  Mark Settled
                </Button>
              ) : <span className="text-xs text-slate-400">On {new Date(row.settledAt).toLocaleDateString("en-IN")}</span>
            )
          }
        ]}
      />

      <Drawer open={drawerOpen} title={t("addAdvanceTitle")} onClose={() => setDrawerOpen(false)}>
        <AdvanceEntryDesk onSaved={() => setDrawerOpen(false)} />
      </Drawer>
    </div>
  );
}

function AdvanceEntryDesk({ onSaved }: { onSaved: () => void }) {
  const t = useT();
  const token = useAuthStore((state) => state.token);
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ farmerId: "", amount: "", note: "" });

  const farmers = useQuery({
    queryKey: ["farmers", "options"],
    queryFn: () => apiGet<FarmerOption[]>("/farmers"),
    enabled: Boolean(token)
  });

  const create = useMutation({
    mutationFn: () => apiPost("/advances", {
      farmerId: form.farmerId,
      amount: Number(form.amount),
      note: form.note || undefined
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["advances"] });
      setForm({ farmerId: "", amount: "", note: "" });
      onSaved();
    }
  });

  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); create.mutate(); }}>
      <FieldLabel label="Farmer">
        <SelectField required value={form.farmerId} onChange={(e) => setForm({ ...form, farmerId: e.target.value })}>
          <option value="">{t("selectOption")}</option>
          {(farmers.data ?? []).map((f) => (
            <option key={f.id} value={f.id}>{f.user.name}</option>
          ))}
        </SelectField>
      </FieldLabel>
      <FieldLabel label="Amount (₹)">
        <Input required type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
      </FieldLabel>
      <FieldLabel label="Note">
        <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
      </FieldLabel>
      <div className="flex items-end justify-between gap-3 sm:col-span-2">
        <FormMessage success={create.isSuccess ? t("advanceSaved") : undefined} error={create.error} />
        <Button className="h-10" disabled={create.isPending}>{create.isPending ? t("saving") : t("save")}</Button>
      </div>
    </form>
  );
}
