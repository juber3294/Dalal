import { beforeEach, describe, expect, it } from "vitest";
import { countPendingMutations, getPendingMutations, markMutationFailed, markMutationSynced, offlineDb, queueMutation, retryMutation } from "./offline-db";

beforeEach(async () => {
  await offlineDb.mutations.clear();
});

describe("offline-db outbox", () => {
  it("queues a mutation as pending with a generated clientMutationId", async () => {
    const mutation = await queueMutation("arrival", { farmerId: "f1", quantity: 10 });
    expect(mutation.syncStatus).toBe("pending");
    expect(mutation.clientMutationId).toBeTruthy();
    expect(await countPendingMutations()).toBe(1);
  });

  it("marks a mutation synced and excludes it from the pending count", async () => {
    const mutation = await queueMutation("advance", { farmerId: "f1", amount: 100 });
    await markMutationSynced(mutation.clientMutationId);
    expect(await countPendingMutations()).toBe(0);
    const stored = await offlineDb.mutations.get(mutation.clientMutationId);
    expect(stored?.syncStatus).toBe("synced");
  });

  it("marks a mutation failed, records the error, and increments attempts", async () => {
    const mutation = await queueMutation("sale", { arrivalId: "a1" });
    await markMutationFailed(mutation.clientMutationId, "Buyer not found");
    const stored = await offlineDb.mutations.get(mutation.clientMutationId);
    expect(stored?.syncStatus).toBe("failed");
    expect(stored?.lastError).toBe("Buyer not found");
    expect(stored?.attempts).toBe(1);
  });

  it("re-queues a failed mutation as pending via retryMutation", async () => {
    const mutation = await queueMutation("advance", { farmerId: "f1", amount: 50 });
    await markMutationFailed(mutation.clientMutationId, "Network error");
    await retryMutation(mutation.clientMutationId);
    const stored = await offlineDb.mutations.get(mutation.clientMutationId);
    expect(stored?.syncStatus).toBe("pending");
  });

  it("limits getPendingMutations to the requested batch size", async () => {
    for (let i = 0; i < 5; i++) await queueMutation("voiceCommand", { rawText: `entry ${i}` });
    const batch = await getPendingMutations(2);
    expect(batch).toHaveLength(2);
  });
});
