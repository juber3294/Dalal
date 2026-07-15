import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DataTable } from "../../components/ui/table";
import { SearchFilter } from "../../components/ui/search-filter";
import { apiGet } from "../../lib/api";
import { currency } from "../../lib/utils";
import { useAuthStore } from "../../store/auth-store";
import { useT } from "../../lib/i18n";

type Farmer = {
  id: string;
  village: string;
  totalBusiness: string;
  pendingAmount: string;
  updatedAt: string;
  user: { name: string; mobile: string };
};

export function FarmerTable() {
  const t = useT();
  const token = useAuthStore((state) => state.token);
  const [search, setSearch] = useState("");
  const farmers = useQuery({
    queryKey: ["farmers", search],
    queryFn: () => apiGet<Farmer[]>(`/farmers?search=${encodeURIComponent(search)}`),
    enabled: Boolean(token)
  });

  const rows = useMemo(() => farmers.data ?? [], [farmers.data]);

  return (
    <div className="space-y-3">
      <SearchFilter value={search} onChange={setSearch} placeholder="Search farmer or mobile" />
      {farmers.isLoading ? <p className="text-sm text-soil">Loading farmers...</p> : null}
      {farmers.isError ? <p className="text-sm font-medium text-rose-600">{farmers.error.message}</p> : null}
      <DataTable
        title={t("farmerLedgerTitle")}
        description={t("farmerLedgerCopy")}
        rows={rows}
        getKey={(row) => row.id}
        columns={[
          { key: "farmer", header: "Farmer", render: (row) => <span className="font-semibold text-ink">{row.user.name}</span> },
          { key: "mobile", header: "Mobile", render: (row) => row.user.mobile },
          { key: "village", header: "Village", render: (row) => row.village },
          { key: "business", header: "Business", render: (row) => currency(Number(row.totalBusiness)) },
          { key: "pending", header: "Pending", render: (row) => <span className="font-semibold text-spice">{currency(Number(row.pendingAmount))}</span> },
          { key: "last", header: "Last Txn", render: (row) => new Date(row.updatedAt).toLocaleDateString("en-IN") }
        ]}
      />
    </div>
  );
}
