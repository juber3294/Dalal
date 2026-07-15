import { apiPost } from "./api";
import { countPendingMutations, getPendingMutations, markMutationFailed, markMutationSynced, type QueuedMutation, type SyncEntity } from "./offline-db";

const BATCH_SIZE = 50;
const HEARTBEAT_INTERVAL_MS = 30_000;
const INITIAL_BACKOFF_MS = 1000;
const MAX_BACKOFF_MS = 60_000;

export type SyncEngineStatus = "idle" | "syncing" | "offline" | "error";

type StatusListener = (status: SyncEngineStatus, pendingCount: number) => void;

type BatchResult = { clientMutationId: string; status: "success" | "error"; error?: string };

/**
 * Drains the IndexedDB-backed mutation outbox (see offline-db.ts) whenever the app is online,
 * in small batches, with exponential backoff on failure. Network state is watched two ways —
 * the `online`/`offline` browser events (instant on a real disconnect) plus a periodic heartbeat
 * (catches the case where `navigator.onLine` lies, e.g. connected to a router with no upstream).
 */
export class OfflineSyncEngine {
  private status: SyncEngineStatus = "idle";
  private listeners = new Set<StatusListener>();
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private backoffMs = INITIAL_BACKOFF_MS;
  private syncing = false;
  private started = false;

  start() {
    if (this.started) return;
    this.started = true;
    window.addEventListener("online", this.handleOnline);
    window.addEventListener("offline", this.handleOffline);
    this.heartbeatTimer = setInterval(() => void this.checkAndSync(), HEARTBEAT_INTERVAL_MS);
    void this.checkAndSync();
  }

  stop() {
    this.started = false;
    window.removeEventListener("online", this.handleOnline);
    window.removeEventListener("offline", this.handleOffline);
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    if (this.retryTimer) clearTimeout(this.retryTimer);
  }

  onStatusChange(listener: StatusListener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Called by queueMutation() callers right after queuing, so a mutation made while online syncs immediately instead of waiting for the next heartbeat. */
  nudge() {
    void this.checkAndSync();
  }

  private handleOnline = () => void this.checkAndSync();
  private handleOffline = () => void this.emitStatus("offline");

  private async emitStatus(status: SyncEngineStatus) {
    this.status = status;
    const pendingCount = await countPendingMutations();
    this.listeners.forEach((listener) => listener(status, pendingCount));
  }

  private async checkAndSync() {
    if (this.syncing) return;
    if (!navigator.onLine) {
      await this.emitStatus("offline");
      return;
    }

    this.syncing = true;
    await this.emitStatus("syncing");
    try {
      await this.drainOutbox();
      this.backoffMs = INITIAL_BACKOFF_MS;
      await this.emitStatus("idle");
    } catch {
      await this.emitStatus("error");
      this.scheduleRetry();
    } finally {
      this.syncing = false;
    }
  }

  private scheduleRetry() {
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => void this.checkAndSync(), this.backoffMs);
    this.backoffMs = Math.min(this.backoffMs * 2, MAX_BACKOFF_MS);
  }

  /** Chunks a potentially large backlog (1000+ queued entries) into bounded batch requests instead of one giant payload. */
  private async drainOutbox() {
    let batch = await getPendingMutations(BATCH_SIZE);
    while (batch.length > 0) {
      await this.syncBatch(batch);
      batch = await getPendingMutations(BATCH_SIZE);
    }
  }

  private async syncBatch(batch: QueuedMutation[]) {
    const results = await apiPost<BatchResult[]>("/sync/batch", {
      mutations: batch.map((mutation) => ({ entity: mutation.entity, clientMutationId: mutation.clientMutationId, payload: mutation.payload }))
    });

    for (const result of results) {
      if (result.status === "success") {
        await markMutationSynced(result.clientMutationId);
      } else {
        await markMutationFailed(result.clientMutationId, result.error ?? "Sync failed");
      }
    }
  }
}

export const offlineSyncEngine = new OfflineSyncEngine();

export type { SyncEntity };
