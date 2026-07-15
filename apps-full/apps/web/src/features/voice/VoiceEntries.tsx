import { useQuery } from "@tanstack/react-query";
import { Card } from "../../components/ui/card";
import { DataTable } from "../../components/ui/table";
import { apiGet } from "../../lib/api";
import { getOfflineEntries } from "../../lib/offline-queue";
import { useAuthStore } from "../../store/auth-store";
import { FastEntryPanel } from "./FastEntryPanel";

type VoiceCommand = {
  id: string;
  rawText: string;
  detectedIntent: string;
  status: string;
  createdAt: string;
  parsedData?: {
    assistant?: { type?: string; found?: boolean };
  };
};

export function VoiceEntries() {
  const token = useAuthStore((state) => state.token);
  const history = useQuery({ queryKey: ["voice-history"], queryFn: () => apiGet<VoiceCommand[]>("/voice-commands"), enabled: Boolean(token) });
  const offlineEntries = getOfflineEntries();

  return (
    <div className="space-y-5">
      <FastEntryPanel />
      {history.isLoading ? <Card className="p-5 text-sm text-slate-600">Loading voice entries...</Card> : null}
      {history.isError ? <Card className="p-5 text-sm font-semibold text-red-600">{history.error.message}</Card> : null}
      <DataTable title="Voice Entries" description="Every command is stored for learning, support, and audit." rows={history.data ?? []} getKey={(row) => row.id} columns={[
        { key: "command", header: "Command", render: (row) => row.rawText },
        { key: "result", header: "Result", render: (row) => resultLabel(row) },
        { key: "status", header: "Status", render: (row) => row.status },
        { key: "date", header: "Date", render: (row) => new Date(row.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) }
      ]} />
      {offlineEntries.length ? (
        <DataTable title="Offline Queue" description="Commands saved locally while connectivity is weak." rows={offlineEntries} getKey={(row) => row.id} columns={[
          { key: "command", header: "Command", render: (row) => row.rawText },
          { key: "result", header: "Result", render: () => "Pending sync" },
          { key: "status", header: "Status", render: (row) => row.status },
          { key: "date", header: "Date", render: (row) => new Date(row.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) }
        ]} />
      ) : null}
    </div>
  );
}

function resultLabel(row: VoiceCommand) {
  if (row.status === "CONFIRMED") return "Created Arrival";
  if (row.detectedIntent === "PAYMENT_QUERY") return "Farmer Hisab";
  if (row.detectedIntent === "PRICE_QUERY") return "Market Rate";
  if (row.detectedIntent === "SALE_QUERY") return "Sale Search";
  if (row.detectedIntent === "ARRIVAL_CREATE") return "Awaiting Confirmation";
  return row.parsedData?.assistant?.type ?? row.detectedIntent;
}
