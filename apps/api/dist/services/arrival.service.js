import { safeUserSelect } from "../utils/safe-select.js";
import { prisma } from "../config/prisma.js";
import { ArrivalStatuses } from "../types/domain.js";
import { ApiError } from "../utils/api-error.js";
export const arrivalService = {
    list(dalalId) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        return prisma.dailyArrival.findMany({
            where: { dalalId, deletedAt: null },
            include: { farmer: { include: { user: { select: safeUserSelect } } }, product: true },
            orderBy: { arrivalTime: "desc" },
            take: 100
        });
    },
    async create(dalalId, data, actorUserId) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        const arrivalNumber = await nextArrivalNumber();
        const notes = arrivalNotes(data.notes, data.expectedPrice, data.photoUrl);
        return prisma.$transaction(async (tx) => {
            const arrival = await tx.dailyArrival.create({
                data: {
                    arrivalNumber,
                    farmerId: data.farmerId,
                    productId: data.productId,
                    quantity: data.quantity,
                    unit: data.unit,
                    qualityGrade: data.quality,
                    vehicleNumber: data.vehicleNumber,
                    driverName: data.driverName,
                    driverMobile: data.driverMobile,
                    notes,
                    arrivalTime: data.arrivalTime,
                    dalalId,
                    status: ArrivalStatuses.PENDING
                },
                include: { farmer: { include: { user: { select: safeUserSelect } } }, product: true }
            });
            await tx.auditLog.create({
                data: { userId: actorUserId, entity: "DailyArrival", entityId: arrival.id, action: "ARRIVAL_CREATED", newValue: arrival }
            });
            await tx.notification.create({
                data: {
                    userId: arrival.farmer.userId,
                    type: "ARRIVAL_CREATED",
                    channel: "WHATSAPP",
                    title: "Arrival created",
                    message: `Hello ${arrival.farmer.user.name}, your ${arrival.product.name} arrival ${arrival.arrivalNumber} is recorded.`,
                    status: "RECEIVED",
                    metadata: { arrivalId: arrival.id }
                }
            });
            return arrival;
        });
    },
    async updateStatus(dalalId, arrivalId, status, actorUserId) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        const current = await prisma.dailyArrival.findFirst({ where: { id: arrivalId, dalalId, deletedAt: null } });
        if (!current)
            throw new ApiError(404, "Arrival not found", "ARRIVAL_NOT_FOUND");
        return prisma.$transaction(async (tx) => {
            const arrival = await tx.dailyArrival.update({ where: { id: arrivalId }, data: { status } });
            await tx.auditLog.create({
                data: {
                    userId: actorUserId,
                    entity: "DailyArrival",
                    entityId: arrivalId,
                    action: "ARRIVAL_STATUS_UPDATED",
                    oldValue: { status: current.status },
                    newValue: { status }
                }
            });
            return arrival;
        });
    }
};
function arrivalNotes(notes, expectedPrice, photoUrl) {
    const parts = [notes?.trim()].filter(Boolean);
    if (expectedPrice)
        parts.push(`Expected price: Rs ${expectedPrice}`);
    if (photoUrl)
        parts.push(`Photo: ${photoUrl}`);
    return parts.length > 0 ? parts.join("\n") : undefined;
}
async function nextArrivalNumber() {
    const year = new Date().getFullYear();
    const prefix = `ARR-${year}-`;
    const latest = await prisma.dailyArrival.findFirst({
        where: { arrivalNumber: { startsWith: prefix } },
        orderBy: { arrivalNumber: "desc" }
    });
    const next = latest ? Number(latest.arrivalNumber.replace(prefix, "")) + 1 : 1;
    return `${prefix}${String(next).padStart(5, "0")}`;
}
