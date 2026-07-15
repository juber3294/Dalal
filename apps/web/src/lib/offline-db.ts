import Dexie, { type Table } from "dexie";

export type SyncStatus = "pending" | "synced" | "failed";
export type SyncEntity = "arrival" | "sale" | "advance" | "voiceCommand";

export type QueuedMutation = {
  /** Also the idempotency key the backend dedupes on (see apps/api/src/services/sync.service.ts). */
  clientMutationId: string;
  entity: SyncEntity;
  payload: Record<string, unknown>;
  syncStatus: SyncStatus;
  lastModifiedAt: string;
  attempts: number;
  lastError?: string;
};

class OfflineDatabase extends Dexie {
  mutations!: Table<QueuedMutation, string>;

  constructor() {
    super("apmc_offline_db");
    // A single outbox table rather than one per entity — every queued mutation shares the same
    // envelope (entity/payload/syncStatus/lastModifiedAt/clientMutationId) regardless of which
    // backend resource it targets, so one table indexed by status/entity covers arrivals, sales,
    // advances, and voice commands alike.
    this.version(1).stores({
      mutations: "clientMutationId, entity, syncStatus, lastModifiedAt"
    });
  }
}

export const offlineDb = new OfflineDatabase();

export async function queueMutation(entity: SyncEntity, payload: Record<string, unknown>): Promise<QueuedMutation> {
  const mutation: QueuedMutation = {
    clientMutationId: crypto.randomUUID(),
    entity,
    payload,
    syncStatus: "pending",
    lastModifiedAt: new Date().toISOString(),
    attempts: 0
  };
  await offlineDb.mutations.add(mutation);
  return mutation;
}

export function getPendingMutations(limit: number) {
  return offlineDb.mutations.where("syncStatus").equals("pending").limit(limit).toArray();
}

export function countPendingMutations() {
  return offlineDb.mutations.where("syncStatus").equals("pending").count();
}

export async function markMutationSynced(clientMutationId: string) {
  await offlineDb.mutations.update(clientMutationId, { syncStatus: "synced", lastModifiedAt: new Date().toISOString() });
}

export async function markMutationFailed(clientMutationId: string, error: string) {
  const existing = await offlineDb.mutations.get(clientMutationId);
  await offlineDb.mutations.update(clientMutationId, {
    syncStatus: "failed",
    lastError: error,
    attempts: (existing?.attempts ?? 0) + 1,
    lastModifiedAt: new Date().toISOString()
  });
}

/** Re-queues a failed mutation for another sync attempt (e.g. a manual "retry" action in the UI). */
export async function retryMutation(clientMutationId: string) {
  await offlineDb.mutations.update(clientMutationId, { syncStatus: "pending", lastModifiedAt: new Date().toISOString() });
}
