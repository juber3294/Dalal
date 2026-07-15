import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { decryptSecret } from "../../utils/crypto.js";
import { metaWhatsAppProvider, type InteractiveButton } from "./MetaProvider.js";

export const whatsAppMessageService = {
  async sendFromDalal(input: { dalalId: string; receiver: string; message: string; userId?: string; metadata?: Record<string, unknown> }) {
    const account = await prisma.whatsAppAccount.findFirst({
      where: { dalalId: input.dalalId, status: "ACTIVE", deletedAt: null }
    });
    const sender = account?.phoneNumberId ?? "SYSTEM";
    const result = account
      ? await metaWhatsAppProvider.sendText({
          phoneNumberId: account.phoneNumberId,
          accessToken: decryptSecret(account.accessToken),
          to: input.receiver,
          message: input.message
        })
      : { providerMessageId: `queued_${Date.now()}`, status: "SENT" as const, raw: { queued: true } };

    return prisma.whatsAppMessage.create({
      data: {
        userId: input.userId,
        dalalId: input.dalalId,
        sender,
        receiver: input.receiver,
        mobile: input.receiver,
        message: input.message,
        direction: "OUTBOUND",
        status: result.status,
        providerMessageId: result.providerMessageId,
        metadata: { ...(result.raw as object), ...input.metadata } as Prisma.InputJsonValue
      }
    });
  },

  async sendInteractiveButtonsFromDalal(input: {
    dalalId: string;
    receiver: string;
    bodyText: string;
    buttons: InteractiveButton[];
    userId?: string;
    metadata?: Record<string, unknown>;
  }) {
    const account = await prisma.whatsAppAccount.findFirst({
      where: { dalalId: input.dalalId, status: "ACTIVE", deletedAt: null }
    });
    const sender = account?.phoneNumberId ?? "SYSTEM";
    const result = account
      ? await metaWhatsAppProvider.sendInteractiveButtons({
          phoneNumberId: account.phoneNumberId,
          accessToken: decryptSecret(account.accessToken),
          to: input.receiver,
          bodyText: input.bodyText,
          buttons: input.buttons
        })
      : { providerMessageId: `queued_${Date.now()}`, status: "SENT" as const, raw: { queued: true, buttons: input.buttons } };

    return prisma.whatsAppMessage.create({
      data: {
        userId: input.userId,
        dalalId: input.dalalId,
        sender,
        receiver: input.receiver,
        mobile: input.receiver,
        message: input.bodyText,
        direction: "OUTBOUND",
        status: result.status,
        providerMessageId: result.providerMessageId,
        metadata: { ...(result.raw as object), ...input.metadata, buttons: input.buttons } as Prisma.InputJsonValue
      }
    });
  }
};
