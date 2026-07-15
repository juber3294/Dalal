const KEY = "apmc_offline_entries";

export type OfflineEntry = {
  id: string;
  rawText: string;
  createdAt: string;
  status: "PENDING" | "SYNCED";
};

export function addOfflineEntry(rawText: string) {
  const entries = getOfflineEntries();
  const entry: OfflineEntry = { id: crypto.randomUUID(), rawText, createdAt: new Date().toISOString(), status: "PENDING" };
  localStorage.setItem(KEY, JSON.stringify([entry, ...entries]));
  return entry;
}

export function getOfflineEntries(): OfflineEntry[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as OfflineEntry[];
  } catch {
    return [];
  }
}

export function markOfflineEntrySynced(id: string) {
  const entries = getOfflineEntries().map((entry) => (entry.id === id ? { ...entry, status: "SYNCED" as const } : entry));
  localStorage.setItem(KEY, JSON.stringify(entries));
}
