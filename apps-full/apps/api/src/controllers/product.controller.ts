import type { Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import { ok } from "../utils/response.js";

export const productController = {
  async list(_req: Request, res: Response) {
    const products = await prisma.product.findMany({
      where: { deletedAt: null, status: "ACTIVE" },
      orderBy: { name: "asc" }
    });
    return ok(res, products, "Products fetched");
  }
};
