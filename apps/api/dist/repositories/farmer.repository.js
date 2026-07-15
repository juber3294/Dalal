import { safeUserSelect } from "../utils/safe-select.js";
import { prisma } from "../config/prisma.js";
export const farmerRepository = {
    listByDalal(dalalId, filters) {
        return prisma.farmerProfile.findMany({
            where: {
                dalalId,
                deletedAt: null,
                village: filters?.village ? { contains: filters.village } : undefined,
                user: filters?.search
                    ? {
                        OR: [
                            { name: { contains: filters.search } },
                            { mobile: { contains: filters.search } }
                        ]
                    }
                    : undefined
            },
            include: {
                user: { select: { name: true, mobile: true, email: true, status: true } },
                sales: { orderBy: { createdAt: "desc" }, take: 1 }
            },
            orderBy: { updatedAt: "desc" }
        });
    },
    async create(dalalId, data) {
        return prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: {
                    name: data.name,
                    mobile: data.mobile,
                    password: "",
                    role: "FARMER"
                }
            });
            return tx.farmerProfile.create({
                data: {
                    userId: user.id,
                    dalalId,
                    farmerCode: `FRM-${Date.now()}`,
                    village: data.village,
                    address: data.address,
                    bankName: data.bankName,
                    accountNumber: data.accountNumber,
                    upiId: data.upiId
                },
                include: { user: { select: safeUserSelect } }
            });
        });
    },
    profile(id, dalalId) {
        return prisma.farmerProfile.findFirst({
            where: { id, dalalId, deletedAt: null },
            include: {
                user: { select: { name: true, mobile: true, email: true, status: true } },
                sales: {
                    orderBy: { createdAt: "desc" },
                    take: 20,
                    include: {
                        buyer: { include: { user: { select: safeUserSelect } } },
                        arrival: { include: { product: true } }
                    }
                },
                arrivals: {
                    orderBy: { arrivalTime: "desc" },
                    take: 10,
                    include: { product: true }
                },
                payments: {
                    orderBy: { createdAt: "desc" },
                    take: 20,
                    include: { sale: { include: { arrival: { include: { product: true } } } } }
                }
            }
        });
    }
};
