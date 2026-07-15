import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Mic, Pencil, Save, Trash2, WifiOff } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { apiPost } from "../../lib/api";
import { countPendingMutations, queueMutation } from "../../lib/offline-db";
import { offlineSyncEngine } from "../../lib/offline-sync-engine";
import { createBrowserVoiceProvider } from "../../lib/voice-provider";
import { useAuthStore } from "../../store/auth-store";

type ParsedResponse = {
  command: { id: string };
  parsed: {
    intent: string;
    farmer?: string;
    village?: string;
    product?: string;
    quantity?: number;
    unit?: string;
    confidence: number;
  };
  assistant?: {
    type: string;
    message?: string;
    farmerMatches?: { id: string; name: string; village: string; label: string }[];
    product?: { id: string; name: string; unit: string };
    totalSale?: number;
    paid?: number;
    remaining?: number;
    low?: number;
    high?: number;
    average?: number;
    demand?: string;
    sales?: { id: string; product: string; farmer: string; buyer: string; quantity: number; rate: number; amount: number }[];
  };
};

export function FastEntryPanel() {
  const token = useAuthStore((state) => state.token);
  const queryClient = useQueryClient();
  const provider = useMemo(() => createBrowserVoiceProvider(), []);
  const [rawText, setRawText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [selectedFarmerId, setSelectedFarmerId] = useState("");
  const [offlineSaved, setOfflineSaved] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    countPendingMutations().then(setPendingCount);
    const unsubscribe = offlineSyncEngine.onStatusChange((_status, count) => setPendingCount(count));
    return () => unsubscribe();
  }, []);

  const parse = useMutation({
    mutationFn: (text: string) => apiPost<ParsedResponse>("/voice-commands/parse", { rawText: text }),
    onError: async () => {
      await queueMutation("voiceCommand", { rawText });
      offlineSyncEngine.nudge();
      setOfflineSaved(true);
    }
  });
  const confirm = useMutation({
    mutationFn: () => apiPost(`/voice-commands/${parse.data?.command.id}/confirm-arrival`, { farmerId: selectedFarmerId || undefined, quality: "GRADE_A" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["voice-history"] });
      queryClient.invalidateQueries({ queryKey: ["arrivals"] });
      setRawText("");
      setSelectedFarmerId("");
    }
  });
  const syncOffline = useMutation({
    mutationFn: async () => {
      offlineSyncEngine.nudge();
    },
    onSuccess: () => {
      setOfflineSaved(false);
      queryClient.invalidateQueries({ queryKey: ["voice-history"] });
    }
  });

  async function listen() {
    try {
      setIsListening(true);
      const result = await provider.listen();
      setRawText(result.transcript);
      parse.mutate(result.transcript);
    } finally {
      setIsListening(false);
    }
  }

  const farmerMatches = parse.data?.assistant?.farmerMatches ?? [];
  const canConfirm = parse.data?.parsed.intent === "ARRIVAL_CREATE" && (farmerMatches.length <= 1 || selectedFarmerId);

  return (
    <Card className="overflow-hidden border border-slate-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] bg-white rounded-2xl">
      <div className="grid gap-0 lg:grid-cols-[0.9fr_1.4fr]">
        <div className="bg-gradient-to-br from-slate-900 via-[#0d1f13] to-slate-950 p-6 sm:p-8 text-white flex flex-col justify-between border-r border-slate-900/10 relative overflow-hidden">
          <div>
            <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-lg border border-emerald-400/20">
              <Mic className="h-6 w-6" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-400">ઝડપી એન્ટ્રી</p>
            <h3 className="mt-2 text-2xl font-black leading-tight text-white tracking-tight">Morning Rush Voice Desk</h3>
            <p className="mt-3.5 text-xs leading-relaxed text-slate-350">Laptop slow lage tyare bolo. System farmer, gaam, product ane quantity samji ne entry ready kare.</p>
          </div>
          <div className="mt-8 rounded-xl border border-white/10 bg-white/[0.04] backdrop-blur-md p-4 text-[11px] font-semibold text-emerald-300 tracking-wide flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-450 bg-emerald-400 animate-ping" />
            “Ahmedbhai Dhrol 50 katta dungri”
          </div>
        </div>
        <div className="p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase text-emerald-600">Voice to Arrival</p>
              <h3 className="text-base font-bold text-slate-800 tracking-tight">Gujarati Voice Entry</h3>
            </div>

          </div>

          <button
            className={`mb-5 flex h-40 w-full flex-col items-center justify-center gap-3 rounded-2xl border transition-all duration-300 ${isListening
              ? "bg-rose-50/30 border-rose-350 ring-4 ring-rose-500/10"
              : parse.isPending
                ? "bg-slate-50 border-slate-200 animate-pulse"
                : "bg-slate-50/30 hover:bg-white border-slate-100 hover:border-emerald-100 hover:shadow-md hover:-translate-y-0.75"
              }`}
            onClick={listen}
            disabled={!provider.isSupported || parse.isPending || isListening}
          >
            <div className={`flex h-16 w-16 items-center justify-center rounded-full text-white shadow-md transition-all duration-300 ${isListening ? "bg-rose-500 animate-pulse ring-4 ring-rose-500/20" : "bg-gradient-to-br from-emerald-500 to-teal-600 group-hover:scale-105"}`}>
              <Mic className="h-7 w-7" />
            </div>
            <div className="text-center">
              <p className="text-sm font-extrabold tracking-tight text-slate-800">
                {isListening ? "Listening Active..." : parse.isPending ? "Parsing Gujarati..." : "Tap & Speak Command"}
              </p>
              <p className="text-[10px] font-bold text-slate-400 mt-1">
                {isListening ? "Google Voice is recording..." : "Click to trigger browser mic"}
              </p>
            </div>
          </button>

          <div className="grid gap-3 grid-cols-[1fr_auto]">
            <Input className="h-12 text-sm border-slate-200 rounded-xl focus:border-emerald-500" value={rawText} onChange={(event) => setRawText(event.target.value)} placeholder="Speak or type Gujarati command" />
            <Button className="h-12 px-4 rounded-xl border border-emerald-100 text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100" onClick={listen} disabled={!provider.isSupported || parse.isPending || isListening}>
              <Mic className="h-4 w-4" />
            </Button>
          </div>
          <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
            <Button className="h-12 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-white font-bold transition-all shadow-sm flex items-center justify-center gap-1.5" onClick={() => parse.mutate(rawText)} disabled={!rawText || parse.isPending}>
              <Save className="h-4 w-4" />
              Parse Entry
            </Button>
            <Button
              className="h-12 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5"
              onClick={async () => {
                await queueMutation("voiceCommand", { rawText });
                offlineSyncEngine.nudge();
                setOfflineSaved(true);
              }}
              disabled={!rawText}
            >
              <WifiOff className="h-4 w-4" />
              Save Offline
            </Button>
          </div>

          {parse.data ? (
            <div className="mt-5 space-y-4 rounded-xl border border-dashed border-emerald-500/20 bg-emerald-50/5 p-5 text-sm">
              <div className="grid gap-3 grid-cols-2 md:grid-cols-5 bg-white border border-slate-100 p-4 rounded-xl shadow-[0_1px_5px_rgba(0,0,0,0.01)]">
                <div className="border-r border-slate-100 last:border-0 pr-1">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Intent</p>
                  <p className="mt-1 font-extrabold text-xs text-slate-800 truncate">{parse.data.parsed.intent}</p>
                </div>
                <div className="border-r border-slate-100 last:border-0 pr-1 md:pl-2">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Farmer</p>
                  <p className="mt-1 font-extrabold text-xs text-slate-800 truncate">{parse.data.parsed.farmer ?? "-"}</p>
                </div>
                <div className="border-r border-slate-100 last:border-0 pr-1 md:pl-2">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Village</p>
                  <p className="mt-1 font-extrabold text-xs text-slate-800 truncate">{parse.data.parsed.village ?? "-"}</p>
                </div>
                <div className="border-r border-slate-100 last:border-0 pr-1 md:pl-2">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Product</p>
                  <p className="mt-1 font-extrabold text-xs text-slate-800 truncate">{parse.data.parsed.product ?? "-"}</p>
                </div>
                <div className="md:pl-2">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Qty</p>
                  <p className="mt-1 font-extrabold text-xs text-slate-800 truncate">{parse.data.parsed.quantity ?? "-"} {parse.data.parsed.unit ?? ""}</p>
                </div>
              </div>



              {farmerMatches.length > 1 ? (
                <select className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 transition-all font-semibold text-slate-700" value={selectedFarmerId} onChange={(event) => setSelectedFarmerId(event.target.value)}>
                  <option value="">Select farmer match</option>
                  {farmerMatches.map((farmer) => <option key={farmer.id} value={farmer.id}>{farmer.label}</option>)}
                </select>
              ) : null}

              <div className="flex flex-wrap gap-2.5 pt-1">
                <Button className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all px-4 py-2 flex items-center gap-1.5" disabled={!canConfirm || confirm.isPending} onClick={() => confirm.mutate()}>
                  <Check className="h-4 w-4" />
                  Confirm Save
                </Button>
                <Button className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-205 rounded-xl text-xs font-bold transition-all px-4 py-2 flex items-center gap-1.5" onClick={() => parse.reset()}>
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
                <Button className="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-100 rounded-xl text-xs font-bold transition-all px-4 py-2 flex items-center gap-1.5 text-rose-600" onClick={() => { setRawText(""); setSelectedFarmerId(""); parse.reset(); }}>
                  <Trash2 className="h-4 w-4" />
                  Cancel
                </Button>
              </div>

              {confirm.isSuccess ? <p className="mt-3 p-3 text-xs font-bold text-emerald-600 bg-emerald-50/80 border border-emerald-100/50 rounded-xl">Arrival saved successfully.</p> : null}
              {confirm.isError ? <p className="mt-3 p-3 text-xs font-bold text-rose-600 bg-rose-50/80 border border-rose-100/50 rounded-xl">{confirm.error.message}</p> : null}
            </div>
          ) : null}

          {parse.isError ? <p className="mt-3 text-xs font-bold text-rose-500">{parse.error.message}. Entry saved offline.</p> : null}
          {offlineSaved ? <p className="mt-3 text-xs font-bold text-amber-600">Saved offline. It can sync when internet/API is available.</p> : null}
          {pendingCount > 0 ? (
            <Button className="mt-3.5 bg-white text-slate-700 border border-slate-205 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5" onClick={() => syncOffline.mutate()} disabled={syncOffline.isPending}>
              <WifiOff className="h-4 w-4" />
              {syncOffline.isPending ? "Syncing..." : `Sync Offline Queue (${pendingCount})`}
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}


