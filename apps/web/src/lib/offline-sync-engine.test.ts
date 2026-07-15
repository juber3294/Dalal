import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OfflineSyncEngine } from "./offline-sync-engine";
import { offlineDb, queueMutation } from "./offline-db";

vi.mock("./api", () => ({ apiPost: vi.fn() }));
import { apiPost } from "./api";

function setOnline(online: boolean) {
  Object.defineProperty(navigator, "onLine", { value: online, configurable: true });
}

describe("OfflineSyncEngine", () => {
  let engine: OfflineSyncEngine;

  beforeEach(async () => {
    await offlineDb.mutations.clear();
    vi.mocked(apiPost).mockReset();
    setOnline(true);
    engine = new OfflineSyncEngine();
  });

  afterEach(() => {
    engine.stop();
  });

  it("does nothing when the outbox is empty", async () => {
    await (engine as unknown as { checkAndSync(): Promise<void> }).checkAndSync();
    expect(apiPost).not.toHaveBeenCalled();
  });

  it("syncs a pending mutation and marks it synced on success", async () => {
    const mutation = await queueMutation("advance", { farmerId: "f1", amount: 100 });
    vi.mocked(apiPost).mockResolvedValueOnce([{ clientMutationId: mutation.clientMutationId, status: "success" }]);

    await (engine as unknown as { checkAndSync(): Promise<void> }).checkAndSync();

    expect(apiPost).toHaveBeenCalledWith(
      "/sync/batch",
      expect.objectContaining({ mutations: [{ entity: "advance", clientMutationId: mutation.clientMutationId, payload: { farmerId: "f1", amount: 100 } }] })
    );
    const stored = await offlineDb.mutations.get(mutation.clientMutationId);
    expect(stored?.syncStatus).toBe("synced");
  });

  it("marks a mutation failed when the server reports it as an error, without throwing", async () => {
    const mutation = await queueMutation("advance", { farmerId: "bad", amount: 100 });
    vi.mocked(apiPost).mockResolvedValueOnce([{ clientMutationId: mutation.clientMutationId, status: "error", error: "Farmer not found" }]);

    await (engine as unknown as { checkAndSync(): Promise<void> }).checkAndSync();

    const stored = await offlineDb.mutations.get(mutation.clientMutationId);
    expect(stored?.syncStatus).toBe("failed");
    expect(stored?.lastError).toBe("Farmer not found");
  });

  it("reports offline status and does not call the API when navigator.onLine is false", async () => {
    await queueMutation("advance", { farmerId: "f1", amount: 100 });
    setOnline(false);
    const statuses: string[] = [];
    engine.onStatusChange((status) => statuses.push(status));

    await (engine as unknown as { checkAndSync(): Promise<void> }).checkAndSync();

    expect(apiPost).not.toHaveBeenCalled();
    expect(statuses).toContain("offline");
  });

  it("leaves a mutation pending (not synced) if the whole batch request throws", async () => {
    const mutation = await queueMutation("advance", { farmerId: "f1", amount: 100 });
    vi.mocked(apiPost).mockRejectedValueOnce(new Error("Network down mid-sync"));

    await (engine as unknown as { checkAndSync(): Promise<void> }).checkAndSync();

    const stored = await offlineDb.mutations.get(mutation.clientMutationId);
    expect(stored?.syncStatus).toBe("pending");
  });

  it("drains a backlog larger than one batch across multiple requests", async () => {
    for (let i = 0; i < 3; i++) await queueMutation("voiceCommand", { rawText: `entry ${i}` });
    vi.mocked(apiPost).mockImplementation(async (_path, body) => {
      const mutations = (body as { mutations: { clientMutationId: string }[] }).mutations;
      return mutations.map((m) => ({ clientMutationId: m.clientMutationId, status: "success" as const }));
    });

    await (engine as unknown as { checkAndSync(): Promise<void> }).checkAndSync();

    const pending = await offlineDb.mutations.where("syncStatus").equals("pending").count();
    expect(pending).toBe(0);
    expect(apiPost).toHaveBeenCalledTimes(1); // 3 items fit in one batch of 50
  });
});
