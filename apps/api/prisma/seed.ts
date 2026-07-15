import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash("Password@123", 12);

  const superAdmin = await prisma.user.upsert({
    where: { mobile: "9999999999" },
    update: {},
    create: {
      name: "APMC Super Admin",
      email: "admin@digitalapmc.local",
      mobile: "9999999999",
      password,
      role: "SUPER_ADMIN"
    }
  });

  const dalalUser = await prisma.user.upsert({
    where: { mobile: "9876543210" },
    update: {},
    create: {
      name: "Jamnagar Dalal",
      email: "dalal@digitalapmc.local",
      mobile: "9876543210",
      password,
      role: "DALAL"
    }
  });

  const dalal = await prisma.dalalProfile.upsert({
    where: { userId: dalalUser.id },
    update: {},
    create: {
      userId: dalalUser.id,
      businessName: "Patel Commission Agency",
      licenseNumber: "JAM-APMC-001",
      apmcName: "Jamnagar APMC",
      city: "Jamnagar",
      commissionPercentage: 5
    }
  });

  const farmerUser = await prisma.user.upsert({
    where: { mobile: "9825000001" },
    update: {},
    create: {
      name: "Ahmedbhai",
      mobile: "9825000001",
      password,
      role: "FARMER"
    }
  });

  const farmer = await prisma.farmerProfile.upsert({
    where: { userId: farmerUser.id },
    update: {},
    create: {
      userId: farmerUser.id,
      dalalId: dalal.id,
      farmerCode: "FRM-0001",
      village: "Dhrol",
      address: "Dhrol, Jamnagar",
      bankName: "SBI",
      accountNumber: "12345678901",
      upiId: "ahmedbhai@upi"
    }
  });

  const buyerUser = await prisma.user.upsert({
    where: { mobile: "9825000002" },
    update: {},
    create: {
      name: "Hotel Saffron",
      mobile: "9825000002",
      password,
      role: "BUYER"
    }
  });

  const buyer = await prisma.buyerProfile.upsert({
    where: { userId: buyerUser.id },
    update: {},
    create: {
      userId: buyerUser.id,
      dalalId: dalal.id,
      businessName: "Hotel Saffron",
      businessType: "HOTEL",
      GSTNumber: "24ABCDE1234F1Z5",
      address: "Jamnagar"
    }
  });

  const products = await Promise.all(
    [
      ["Onion", "Vegetable", "KG"],
      ["Tomato", "Vegetable", "CRATE"],
      ["Potato", "Vegetable", "KG"],
      ["Green Chilli", "Vegetable", "KG"]
    ].map(([name, category, unit]) =>
      prisma.product.upsert({
        where: { name },
        update: {},
        create: { name, category, unit }
      })
    )
  );

  const onion = products[0];
  const arrivalNumber = `ARR-${new Date().getFullYear()}-00001`;
  const arrival = await prisma.dailyArrival.upsert({
    where: { arrivalNumber },
    update: {},
    create: {
      farmerId: farmer.id,
      dalalId: dalal.id,
      productId: onion.id,
      quantity: 1000,
      unit: "KG",
      qualityGrade: "GRADE_A",
      arrivalTime: new Date(),
      arrivalNumber,
      vehicleNumber: "GJ-10-AB-1234",
      driverName: "Iqbal",
      driverMobile: "9825000100",
      notes: "Seed arrival",
      status: "PENDING"
    }
  });

  await prisma.marketRate.upsert({
    where: { productId_date: { productId: onion.id, date: startOfDay(new Date()) } },
    update: {},
    create: {
      productId: onion.id,
      date: startOfDay(new Date()),
      minPrice: 16,
      maxPrice: 20,
      averagePrice: 18,
      arrivalQuantity: 18000,
      demandLevel: "MEDIUM"
    }
  });

  await prisma.order.create({
    data: {
      buyerId: buyer.id,
      dalalId: dalal.id,
      totalAmount: 1800,
      items: {
        create: {
          productId: onion.id,
          quantity: 100,
          expectedRate: 18
        }
      }
    }
  });

  await prisma.auditLog.create({
    data: {
      userId: superAdmin.id,
      entity: "seed",
      action: "PHASE_2_SEED_CREATED",
      newValue: { dalalId: dalal.id, farmerId: farmer.id, buyerId: buyer.id, arrivalId: arrival.id }
    }
  });
}

function startOfDay(date: Date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
