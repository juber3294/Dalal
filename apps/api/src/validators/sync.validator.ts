import { z } from "zod";

export const syncBatchSchema = z.object({
  mutations: z
    .array(
      z.object({
        entity: z.enum(["arrival", "sale", "advance", "voiceCommand"]),
        clientMutationId: z.string().min(1),
        payload: z.record(z.unknown())
      })
    )
    // Caps a single batch upload so a huge offline backlog (1000+ queued entries) is sent as
    // several batches rather than one enormous request — the client engine is responsible for
    // chunking its outbox to this size.
    .max(200)
});
