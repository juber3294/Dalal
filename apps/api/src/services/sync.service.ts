import { z } from "zod";
import { arrivalService } from "./arrival.service.js";
import { saleService } from "./sale.service.js";
import { advanceService } from "./advance.service.js";
import { voiceCommandService } from "./voice-command.service.js";
import { createArrivalSchema } from "../validators/arrival.validator.js";
import { createSaleSchema } from "../validators/sale.validator.js";
import { parseVoiceCommandSchema } from "../validators/voice.validator.js";

const advanceCreateSchema = z.object({
  farmerId: z.string(),
  amount: z.number().positive(),
  note: z.string().optional(),
  interestRatePa: z.number().min(0).max(100).optional(),
  interestType: z.enum(["FLAT", "COMPOUND_DAILY", "COMPOUND_MONTHLY"]).optional(),
  clientMutationId: z.string().optional()
});

export type SyncEntity = "arrival" | "sale" | "advance" | "voiceCommand";
export type SyncMutation = { entity: SyncEntity; clientMutationId: string; payload: Record<string, unknown> };
export type SyncMutationResult = { clientMutationId: string; entity: SyncEntity; status: "success" | "error"; data?: unknown; error?: string };

export const syncService = {
  /**
   * Replays a batch of offline-queued mutations (see apps/web/src/lib/offline-sync-engine.ts).
   * Processed sequentially and independently — one bad mutation (stale reference, validation
   * failure) must not roll back or block the rest of the batch, so the client can mark exactly
   * the failed rows for retry and leave everything else synced.
   */
  async processBatch(dalalId: string | undefined, actorUserId: string | undefined, mutations: SyncMutation[]): Promise<SyncMutationResult[]> {
    const results: SyncMutationResult[] = [];
    for (const mutation of mutations) {
      try {
        const data = await dispatch(dalalId, actorUserId, mutation);
        results.push({ clientMutationId: mutation.clientMutationId, entity: mutation.entity, status: "success", data });
      } catch (err) {
        results.push({
          clientMutationId: mutation.clientMutationId,
          entity: mutation.entity,
          status: "error",
          error: err instanceof Error ? err.message : "Unknown error"
        });
      }
    }
    return results;
  }
};

async function dispatch(dalalId: string | undefined, actorUserId: string | undefined, mutation: SyncMutation) {
  const withId = { ...mutation.payload, clientMutationId: mutation.clientMutationId };
  switch (mutation.entity) {
    case "arrival":
      return arrivalService.create(dalalId, createArrivalSchema.parse(withId), actorUserId);
    case "sale":
      return saleService.create(dalalId, createSaleSchema.parse(withId), actorUserId);
    case "advance":
      return advanceService.create(dalalId, advanceCreateSchema.parse(withId));
    case "voiceCommand":
      return voiceCommandService.parse(actorUserId, dalalId, parseVoiceCommandSchema.parse(withId));
  }
}
