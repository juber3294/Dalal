import { safeUserSelect } from "../utils/safe-select.js";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
import { gujaratiParserService } from "./gujarati-parser.service.js";
import { arrivalService } from "./arrival.service.js";

export const voiceCommandService = {
  async parse(userId: string | undefined, dalalId: string | undefined, data: { rawText: string; audioUrl?: string; clientMutationId?: string }) {
    // Offline-sync replay guard: a mutation retried after a dropped response (not an actual
    // duplicate submission) must resolve to the same row instead of double-processing the text.
    if (data.clientMutationId) {
      const existing = await prisma.voiceCommand.findUnique({ where: { clientMutationId: data.clientMutationId } });
      if (existing) return { command: existing, parsed: existing.parsedData, assistant: (existing.parsedData as { assistant?: unknown })?.assistant };
    }

    const parsed = gujaratiParserService.parse(data.rawText);
    const assistant = await assistantResponse(dalalId, parsed);
    const command = await prisma.voiceCommand.create({
      data: {
        userId,
        rawText: data.rawText,
        audioUrl: data.audioUrl,
        detectedIntent: parsed.intent,
        parsedData: { ...parsed, assistant },
        clientMutationId: data.clientMutationId
      }
    });
    return { command, parsed, assistant };
  },

  async confirmArrival(commandId: string, dalalId: string | undefined, userId: string | undefined, data: { farmerId?: string; productId?: string; quality: "GRADE_A" | "GRADE_B" | "GRADE_C"; arrivalTime?: Date }) {
    if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
    const command = await prisma.voiceCommand.findFirst({ where: { id: commandId, userId, deletedAt: null } });
    if (!command) throw new ApiError(404, "Voice command not found", "VOICE_COMMAND_NOT_FOUND");
    if (command.detectedIntent !== "ARRIVAL_CREATE") throw new ApiError(422, "Voice command is not an arrival entry", "INVALID_VOICE_INTENT");

    const parsed = command.parsedData as { farmer?: string; farmerName?: string; village?: string; product?: string; quantity?: number; unit?: string };
    const farmerId = data.farmerId ?? (await findFarmerId(dalalId, parsed.farmer, parsed.village));
    const productId = data.productId ?? (await findProductId(parsed.product));
    if (!farmerId || !productId || !parsed.quantity) {
      throw new ApiError(422, "Farmer, product, and quantity are required before saving", "VOICE_CONFIRMATION_REQUIRED", { parsed });
    }

    const arrival = await arrivalService.create(
      dalalId,
      {
        farmerId,
        productId,
        quantity: parsed.quantity,
        unit: parsed.unit ?? "BAG",
        quality: data.quality,
        arrivalTime: data.arrivalTime ?? new Date(),
        notes: `Created from voice command: ${command.rawText}`
      },
      userId
    );

    await prisma.voiceCommand.update({ where: { id: commandId }, data: { status: "CONFIRMED" } });
    return arrival;
  },

  history(userId: string | undefined) {
    return prisma.voiceCommand.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 100
    });
  },

  farmerSuggestions(dalalId: string | undefined, name?: string, village?: string) {
    if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
    return prisma.farmerProfile.findMany({
      where: {
        dalalId,
        deletedAt: null,
        village: village ? { contains: village } : undefined,
        user: name ? { name: { contains: name } } : undefined
      },
      include: { user: { select: safeUserSelect } },
      take: 8
    });
  }
};

async function assistantResponse(dalalId: string | undefined, parsed: { intent: string; farmer?: string; farmerName?: string; village?: string; product?: string }) {
  if (parsed.intent === "ARRIVAL_CREATE") {
    const [farmers, product] = await Promise.all([voiceCommandService.farmerSuggestions(dalalId, parsed.farmerName ?? parsed.farmer, parsed.village), findProduct(parsed.product)]);
    return {
      type: "ARRIVAL_CONFIRMATION",
      farmerMatches: farmers.map((farmer) => ({
        id: farmer.id,
        name: farmer.user.name,
        village: farmer.village,
        label: `${farmer.user.name} ${farmer.village}`
      })),
      product
    };
  }

  if (parsed.intent === "PAYMENT_QUERY") return paymentQuery(dalalId, parsed.farmerName ?? parsed.farmer, parsed.village);
  if (parsed.intent === "ADVANCE_QUERY") return advanceQuery(dalalId, parsed.farmerName ?? parsed.farmer, parsed.village);
  if (parsed.intent === "PRICE_QUERY") return priceQuery(parsed.product);
  if (parsed.intent === "SALE_QUERY") return saleQuery(dalalId, parsed.product, parsed.farmerName ?? parsed.farmer);
  if (parsed.intent === "FARMER_SEARCH") {
    const farmers = await voiceCommandService.farmerSuggestions(dalalId, parsed.farmerName ?? parsed.farmer, parsed.village);
    return { type: "FARMER_MATCHES", farmerMatches: farmers.map((farmer) => ({ id: farmer.id, name: farmer.user.name, village: farmer.village, label: `${farmer.user.name} ${farmer.village}` })) };
  }
  return { type: "UNKNOWN", message: "Command could not be understood with enough confidence." };
}

async function paymentQuery(dalalId: string | undefined, farmer?: string, village?: string) {
  if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
  const farmerProfile = await prisma.farmerProfile.findFirst({
    where: { dalalId, deletedAt: null, village: village ? { contains: village } : undefined, user: farmer ? { name: { contains: farmer } } : undefined },
    include: { user: { select: safeUserSelect } }
  });
  if (!farmerProfile) return { type: "PAYMENT_QUERY", farmerName: farmer, found: false };
  const [sales, paid] = await Promise.all([
    prisma.sale.aggregate({ where: { farmerId: farmerProfile.id, deletedAt: null }, _sum: { farmerPayableAmount: true } }),
    prisma.payment.aggregate({ where: { farmerId: farmerProfile.id, status: "PAID", deletedAt: null }, _sum: { amount: true } })
  ]);
  const totalSale = Number(sales._sum.farmerPayableAmount ?? 0);
  const paidAmount = Number(paid._sum.amount ?? 0);
  return { type: "PAYMENT_QUERY", found: true, farmer: { id: farmerProfile.id, name: farmerProfile.user.name, village: farmerProfile.village }, totalSale, paid: paidAmount, remaining: Math.max(totalSale - paidAmount, 0) };
}

async function advanceQuery(dalalId: string | undefined, farmer?: string, village?: string) {
  if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
  const farmerProfile = await prisma.farmerProfile.findFirst({
    where: { dalalId, deletedAt: null, village: village ? { contains: village } : undefined, user: farmer ? { name: { contains: farmer } } : undefined },
    include: { user: { select: safeUserSelect } }
  });
  if (!farmerProfile) return { type: "ADVANCE_QUERY", farmerName: farmer, found: false };
  const advances = await prisma.farmerAdvance.findMany({
    where: { farmerId: farmerProfile.id, dalalId, settledAt: null, deletedAt: null }
  });
  const totalAdvance = advances.reduce((sum: number, adv: { amount: any }) => sum + Number(adv.amount), 0);
  return { type: "ADVANCE_QUERY", found: true, farmer: { id: farmerProfile.id, name: farmerProfile.user.name, village: farmerProfile.village }, amount: totalAdvance };
}

async function priceQuery(product?: string) {
  const rate = await prisma.marketRate.findFirst({
    where: { deletedAt: null, product: product ? { name: { contains: product } } : undefined },
    include: { product: true },
    orderBy: { date: "desc" }
  });
  if (!rate) return { type: "PRICE_QUERY", product, found: false };
  return {
    type: "PRICE_QUERY",
    found: true,
    product: rate.product.name,
    low: Number(rate.minPrice),
    high: Number(rate.maxPrice),
    average: Number(rate.averagePrice),
    demand: rate.demandLevel
  };
}

async function saleQuery(dalalId: string | undefined, product?: string, farmer?: string) {
  if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(0, 0, 0, 0);
  const today = new Date(yesterday);
  today.setDate(today.getDate() + 1);
  const sales = await prisma.sale.findMany({
    where: {
      dalalId,
      deletedAt: null,
      createdAt: { gte: yesterday, lt: today },
      farmer: farmer ? { user: { name: { contains: farmer } } } : undefined,
      arrival: product ? { product: { name: { contains: product } } } : undefined
    },
    include: { arrival: { include: { product: true } }, farmer: { include: { user: { select: safeUserSelect } } }, buyer: true },
    orderBy: { createdAt: "desc" },
    take: 25
  });
  return {
    type: "SALE_QUERY",
    found: sales.length > 0,
    sales: sales.map((sale) => ({
      id: sale.id,
      product: sale.arrival.product.name,
      farmer: sale.farmer.user.name,
      buyer: sale.buyer.businessName,
      quantity: Number(sale.arrival.quantity),
      rate: Number(sale.sellingRate),
      amount: Number(sale.totalAmount)
    }))
  };
}

async function findFarmerId(dalalId: string, farmer?: string, village?: string) {
  if (!farmer) return undefined;
  const found = await prisma.farmerProfile.findFirst({
    where: {
      dalalId,
      deletedAt: null,
      village: village ? { contains: village } : undefined,
      user: { name: { contains: farmer } }
    }
  });
  return found?.id;
}

async function findProductId(product?: string) {
  if (!product) return undefined;
  const found = await prisma.product.findFirst({ where: { name: { contains: product }, deletedAt: null } });
  return found?.id;
}

async function findProduct(product?: string) {
  if (!product) return undefined;
  const found = await prisma.product.findFirst({ where: { name: { contains: product }, deletedAt: null } });
  return found ? { id: found.id, name: found.name, unit: found.unit } : undefined;
}
