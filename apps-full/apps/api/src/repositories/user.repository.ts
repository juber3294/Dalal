import { prisma } from "../config/prisma.js";
import type { RegisterInput } from "../validators/auth.validator.js";

export const userRepository = {
  findById(id: string) {
    return prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: { dalalProfile: true, farmerProfile: true, buyerProfile: true }
    });
  },

  findByMobile(mobile: string) {
    return prisma.user.findFirst({
      where: { mobile, deletedAt: null },
      include: { dalalProfile: true, farmerProfile: true, buyerProfile: true }
    });
  },

  async create(input: RegisterInput & { password: string }) {
    const userId = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: input.name,
          mobile: input.mobile,
          email: input.email,
          password: input.password,
          role: input.role
        }
      });

      if (input.role === "DALAL") {
        await tx.dalalProfile.create({
          data: {
            userId: user.id,
            businessName: input.businessName,
            licenseNumber: input.licenseNumber,
            apmcName: input.apmcName,
            city: input.city,
            commissionPercentage: input.commissionPercentage
          }
        });
      } else if (input.role === "FARMER") {
        await tx.farmerProfile.create({
          data: {
            userId: user.id,
            farmerCode: `FRM-${user.id.slice(-8).toUpperCase()}`,
            village: input.village,
            address: input.address
          }
        });
      } else if (input.role === "BUYER") {
        await tx.buyerProfile.create({
          data: {
            userId: user.id,
            businessName: input.businessName,
            businessType: input.businessType,
            address: input.address
          }
        });
      }

      return user.id;
    });

    return (await this.findById(userId))!;
  },

  updateRefreshToken(userId: string, refreshToken: string | null) {
    return prisma.user.update({
      where: { id: userId },
      data: { refreshToken }
    });
  },

  updateLastLogin(userId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { lastLoginAt: new Date() }
    });
  }
};
