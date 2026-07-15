import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
import { safeUserSelect } from "../utils/safe-select.js";
import { templateService } from "../providers/whatsapp/TemplateService.js";
import { whatsAppMessageService } from "../providers/whatsapp/MessageService.js";
import { gujaratiParserService } from "./gujarati-parser.service.js";
import { arrivalService } from "./arrival.service.js";
import { paymentService } from "./payment.service.js";
/**
 * Meta's Cloud API webhook payload (`entry[].changes[].value.messages[]`) is not the flattened
 * shape the rest of this service works with, and status-callback payloads carry no message at
 * all. This normalizes both Meta's real shape and the flattened shape (used by direct API
 * callers/tests/seed) into a single form, returning null when there's nothing to process.
 */
export function parseInboundWebhookPayload(raw) {
    if (!raw || typeof raw !== "object")
        return null;
    const payload = raw;
    if (Array.isArray(payload.entry)) {
        for (const entry of payload.entry) {
            const changes = entry?.changes ?? [];
            for (const change of changes) {
                const value = change?.value;
                const messages = value?.messages;
                const message = messages?.[0];
                if (!message || typeof message.from !== "string")
                    continue;
                const text = message.text?.body;
                if (typeof text !== "string" || text.length === 0)
                    continue;
                return {
                    mobile: message.from,
                    body: text,
                    waMessageId: typeof message.id === "string" ? message.id : undefined
                };
            }
        }
        return null;
    }
    if (typeof payload.mobile === "string" && typeof payload.body === "string") {
        return {
            mobile: payload.mobile,
            body: payload.body,
            waMessageId: typeof payload.waMessageId === "string" ? payload.waMessageId : undefined
        };
    }
    return null;
}
export const whatsappService = {
    async handleInbound(input) {
        const user = await prisma.user.findFirst({ where: { mobile: input.mobile, deletedAt: null } });
        const dalal = user?.role === "DALAL" ? await prisma.dalalProfile.findUnique({ where: { userId: user.id } }) : null;
        const farmer = user ? await prisma.farmerProfile.findUnique({ where: { userId: user.id } }) : null;
        // A buyer can also message in — only checked when there's no farmer match, since a mobile
        // number belongs to exactly one profile type in this schema.
        const buyer = user && !farmer ? await prisma.buyerProfile.findUnique({ where: { userId: user.id } }) : null;
        const staffDalalId = user?.role === "STAFF" ? user.staffDalalId : undefined;
        const dalalId = dalal?.id ?? staffDalalId ?? farmer?.dalalId ?? buyer?.dalalId ?? undefined;
        const intent = detectIntent(input.body);
        const automation = await runOperatorAutomation({
            body: input.body,
            dalalId,
            userId: user?.id,
            isOperator: user?.role === "DALAL" || user?.role === "STAFF"
        });
        const responseBody = automation?.responseBody ?? await buildResponse(input.body, intent, farmer?.id, user?.name ?? "Khedut");
        const message = await prisma.whatsAppMessage.create({
            data: {
                userId: user?.id,
                dalalId,
                sender: input.mobile,
                receiver: "APMC_BOT",
                mobile: input.mobile,
                message: input.body,
                direction: "INBOUND",
                status: "RECEIVED",
                intent,
                providerMessageId: input.waMessageId,
                metadata: { responseBody, automation }
            }
        });
        return { message, responseBody, intent };
    },
    async sendTemplate(input) {
        const message = await templateService.resolve(input.templateName, input.language ?? "gu", input.variables);
        return whatsAppMessageService.sendFromDalal({ dalalId: input.dalalId, receiver: input.receiver, message });
    },
    async sendSaleInvoice(input) {
        if (!input.dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        const sale = await prisma.sale.findFirst({
            where: { id: input.saleId, dalalId: input.dalalId, deletedAt: null },
            include: {
                dalal: true,
                farmer: { include: { user: { select: safeUserSelect } } },
                buyer: { include: { user: { select: safeUserSelect } } },
                arrival: { include: { product: true } }
            }
        });
        if (!sale)
            throw new ApiError(404, "Sale not found", "SALE_NOT_FOUND");
        const targets = input.recipient === "both" ? ["farmer", "buyer"] : [input.recipient];
        const sent = await Promise.all(targets.map((target) => {
            const receiver = target === "farmer" ? sale.farmer.user.mobile : sale.buyer.user.mobile;
            const userId = target === "farmer" ? sale.farmer.userId : sale.buyer.userId;
            const message = target === "farmer"
                ? input.farmerMessage ?? farmerInvoiceMessage(sale)
                : input.buyerMessage ?? buyerInvoiceMessage(sale);
            return whatsAppMessageService.sendFromDalal({
                dalalId: input.dalalId,
                receiver,
                userId,
                message,
                metadata: {
                    type: target === "farmer" ? "FARMER_RECEIPT" : "BUYER_INVOICE",
                    saleId: sale.id,
                    documentPath: `/api/v1/documents/sales/${sale.id}/${target === "farmer" ? "farmer-receipt" : "buyer-invoice"}.pdf`
                }
            });
        }));
        return {
            saleId: sale.id,
            recipient: input.recipient,
            sent: sent.map((message) => ({ id: message.id, receiver: message.receiver, status: message.status }))
        };
    },
    async sendPaymentReminder(input) {
        if (!input.dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        const payment = await paymentService.getById(input.dalalId, input.paymentId);
        // A payment row is owed by whichever party (farmer or buyer) it's tied to.
        const party = payment.farmer ? "farmer" : "buyer";
        const receiver = party === "farmer" ? payment.farmer.user.mobile : payment.buyer.user.mobile;
        const userId = party === "farmer" ? payment.farmer.userId : payment.buyer.userId;
        const name = party === "farmer" ? payment.farmer.user.name : payment.buyer.businessName;
        const message = paymentReminderMessage(name, payment);
        const sent = await whatsAppMessageService.sendFromDalal({
            dalalId: input.dalalId,
            receiver,
            userId,
            message,
            metadata: { type: "PAYMENT_REMINDER", paymentId: payment.id, saleId: payment.saleId }
        });
        return { paymentId: payment.id, receiver, status: sent.status };
    },
    listMessages(dalalId) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        return prisma.whatsAppMessage.findMany({
            where: { dalalId, deletedAt: null },
            orderBy: { createdAt: "desc" },
            take: 100
        });
    },
    async listConversations(dalalId) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        const messages = await prisma.whatsAppMessage.findMany({
            where: { dalalId, deletedAt: null },
            orderBy: { createdAt: "desc" },
            take: 200
        });
        // Group by contact (mobile is the shared thread key for both directions), keeping only the
        // latest message per contact since messages are already newest-first.
        const latestByMobile = new Map();
        for (const message of messages) {
            if (!latestByMobile.has(message.mobile))
                latestByMobile.set(message.mobile, message);
        }
        const contacts = await Promise.all(Array.from(latestByMobile.values()).map(async (latest) => {
            const name = await resolveContactName(latest.mobile);
            return { mobile: latest.mobile, name, lastMessage: latest };
        }));
        return contacts;
    },
    listThread(dalalId, mobile) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        return prisma.whatsAppMessage.findMany({
            where: { dalalId, mobile, deletedAt: null },
            orderBy: { createdAt: "asc" },
            take: 200
        });
    },
    async sendMessage(input) {
        if (!input.dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        const user = await prisma.user.findFirst({ where: { mobile: input.receiver, deletedAt: null } });
        return whatsAppMessageService.sendFromDalal({
            dalalId: input.dalalId,
            receiver: input.receiver,
            userId: user?.id,
            message: input.message
        });
    }
};
async function runOperatorAutomation(input) {
    if (!input.isOperator || !input.dalalId)
        return null;
    const parsed = gujaratiParserService.parse(input.body);
    if (parsed.intent !== "ARRIVAL_CREATE")
        return null;
    const [farmer, product] = await Promise.all([
        findFarmerForDalal(input.dalalId, parsed.farmerName ?? parsed.farmer),
        findProductForArrival(parsed.product, parsed.productKey)
    ]);
    const missing = [];
    if (!farmer)
        missing.push("farmer");
    if (!product)
        missing.push("product");
    if (!parsed.quantity)
        missing.push("quantity");
    if (missing.length > 0) {
        return {
            type: "ARRIVAL_CREATE",
            status: "NEEDS_CONFIRMATION",
            parsed,
            missing,
            responseBody: [
                "Maal entry samajai che, pan confirmation joiye.",
                `Farmer: ${parsed.farmerName ?? "-"}`,
                `Product: ${parsed.product ?? "-"}`,
                `Qty: ${parsed.quantity ?? "-"} ${parsed.unit ?? "BAG"}`,
                `Missing: ${missing.join(", ")}`
            ].join("\n")
        };
    }
    const arrival = await arrivalService.create(input.dalalId, {
        farmerId: farmer.id,
        productId: product.id,
        quantity: parsed.quantity,
        unit: parsed.unit ?? product.unit ?? "BAG",
        quality: parsed.data.quality ?? "GRADE_A",
        arrivalTime: new Date(),
        notes: `Created from WhatsApp: ${input.body}`
    }, input.userId);
    return {
        type: "ARRIVAL_CREATE",
        status: "CREATED",
        parsed,
        arrivalId: arrival.id,
        arrivalNumber: arrival.arrivalNumber,
        responseBody: [
            "Maal entry thai gai.",
            `No: ${arrival.arrivalNumber}`,
            `Farmer: ${arrival.farmer.user.name}`,
            `Product: ${arrival.product.name}`,
            `Qty: ${arrival.quantity} ${arrival.unit}`
        ].join("\n")
    };
}
async function findFarmerForDalal(dalalId, farmerName) {
    if (!farmerName)
        return null;
    return prisma.farmerProfile.findFirst({
        where: {
            dalalId,
            deletedAt: null,
            user: { name: { contains: farmerName } }
        },
        include: { user: { select: safeUserSelect } }
    });
}
async function findProductForArrival(product, productKey) {
    const candidates = [product, productKey === "ONION" ? "Onion" : undefined, productKey === "TOMATO" ? "Tomato" : undefined, productKey === "POTATO" ? "Potato" : undefined, productKey === "CHILLI" ? "Chilli" : undefined].filter(Boolean);
    for (const name of candidates) {
        const found = await prisma.product.findFirst({ where: { name: { contains: name }, deletedAt: null } });
        if (found)
            return found;
    }
    return null;
}
async function resolveContactName(mobile) {
    const user = await prisma.user.findFirst({ where: { mobile, deletedAt: null } });
    if (!user)
        return mobile;
    const farmer = await prisma.farmerProfile.findUnique({ where: { userId: user.id } });
    if (farmer)
        return user.name;
    const buyer = await prisma.buyerProfile.findUnique({ where: { userId: user.id } });
    if (buyer)
        return buyer.businessName;
    return user.name;
}
function farmerInvoiceMessage(sale) {
    return [
        `Namaste ${sale.farmer.user.name},`,
        "",
        `${sale.dalal.businessName} taraf thi tamari sale receipt:`,
        `Maal: ${sale.arrival.product.name}`,
        `Quantity: ${sale.arrival.quantity} ${sale.arrival.unit}`,
        `Rate: Rs ${sale.sellingRate}/${sale.arrival.unit}`,
        `Gross: Rs ${sale.totalAmount}`,
        `Commission: Rs ${sale.commissionAmount}`,
        `Expenses: Rs ${sale.expenseAmount}`,
        `Tamne payable: Rs ${sale.farmerPayableAmount}`,
        `Payment status: ${sale.paymentStatus}`,
        "",
        `Receipt No: ${sale.id}`,
        sale.dalal.apmcName
    ].join("\n");
}
function buyerInvoiceMessage(sale) {
    return [
        `Hello ${sale.buyer.businessName},`,
        "",
        `${sale.dalal.businessName} invoice details:`,
        `Product: ${sale.arrival.product.name}`,
        `Quantity: ${sale.arrival.quantity} ${sale.arrival.unit}`,
        `Rate: Rs ${sale.sellingRate}/${sale.arrival.unit}`,
        `Invoice total: Rs ${sale.totalAmount}`,
        `Payment status: ${sale.paymentStatus}`,
        "",
        `Invoice No: ${sale.id}`,
        sale.dalal.apmcName
    ].join("\n");
}
function paymentReminderMessage(name, payment) {
    return [
        `Namaste ${name},`,
        "",
        `${payment.sale.arrival.product.name} ni sale ma Rs ${payment.amount} baki che.`,
        `Payment Type: ${payment.paymentType}`,
        "",
        "Jaldi thi chukvi aapva vinanti.",
        `Sale No: ${payment.saleId}`
    ].join("\n");
}
function detectIntent(body) {
    const normalized = body.toLowerCase();
    if (normalized.includes("bhav") || normalized.includes("ભાવ") || normalized.includes("rate") || normalized.includes("ketla"))
        return "MARKET_PRICE_QUERY";
    if (normalized.includes("maal") || normalized.includes("lot") || normalized.includes("vechayo"))
        return "ACTIVE_LOT_QUERY";
    // udhar (ઉધાર) is the farmer-side word for the same outstanding-balance question as "baki".
    if (normalized.includes("payment") || normalized.includes("paisa") || normalized.includes("baki") || normalized.includes("udhar") || normalized.includes("ઉધાર"))
        return "PAYMENT_QUERY";
    return "UNKNOWN";
}
async function buildResponse(body, intent, farmerId, name = "Khedut") {
    if (intent === "MARKET_PRICE_QUERY") {
        const productName = pickProductName(body);
        const rates = await prisma.marketRate.findMany({
            where: productName ? { product: { name: { contains: productName } } } : undefined,
            include: { product: true },
            orderBy: { date: "desc" },
            take: 5
        });
        if (rates.length === 0)
            return `Welcome ${name}\n\nAaje market rate available nathi.`;
        return `Welcome ${name}\n\nToday's APMC Rates:\n\n${rates
            .map((rate) => `${rate.product.name}:\nLow: Rs ${rate.minPrice}/kg\nHigh: Rs ${rate.maxPrice}/kg\nDemand: ${rate.demandLevel}`)
            .join("\n\n")}`;
    }
    if (intent === "ACTIVE_LOT_QUERY" && farmerId) {
        const lots = await prisma.dailyArrival.findMany({
            where: { farmerId, deletedAt: null },
            include: { product: true, sales: { where: { deletedAt: null }, orderBy: { createdAt: "desc" } } },
            orderBy: { arrivalTime: "desc" },
            take: 3
        });
        if (lots.length === 0)
            return "Tamara active lots available nathi.";
        return `Current Active Lots:\n\n${lots
            .map((lot) => {
            // An arrival can now have several split sales; summarize the latest one's rate/status.
            const latestSale = lot.sales[0];
            return `${lot.product.name}\n${lot.quantity} ${lot.unit}\nStatus: ${lot.status}\nRate: ${latestSale ? `Rs ${latestSale.sellingRate}` : "-"}\nPayment: ${latestSale?.paymentStatus ?? "Pending"}`;
        })
            .join("\n\n")}`;
    }
    if (intent === "PAYMENT_QUERY" && farmerId) {
        const farmer = await prisma.farmerProfile.findUnique({ where: { id: farmerId } });
        return `Pending Payment:\n\nRs ${farmer?.pendingAmount ?? 0}\n\nExpected:\nTomorrow`;
    }
    return "Namaste. Tame bhav, maro maal, athva payment vishe puchi shako cho.";
}
function pickProductName(body) {
    const normalized = body.toLowerCase();
    if (normalized.includes("march") || normalized.includes("chilli"))
        return "Chilli";
    if (normalized.includes("onion") || normalized.includes("dungri"))
        return "Onion";
    if (normalized.includes("tomato"))
        return "Tomato";
    if (normalized.includes("potato") || normalized.includes("bataka"))
        return "Potato";
    return undefined;
}
