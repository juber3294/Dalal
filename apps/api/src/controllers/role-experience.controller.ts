import type { Request, Response } from "express";
import { adminExperienceService, buyerExperienceService, farmerExperienceService } from "../services/role-experience.service.js";
import { ok } from "../utils/response.js";

export const farmerExperienceController = {
  async dashboard(req: Request, res: Response) {
    return ok(res, await farmerExperienceService.dashboard(req.user?.farmerId), "Farmer dashboard fetched");
  },
  async arrivals(req: Request, res: Response) {
    return ok(res, await farmerExperienceService.arrivals(req.user?.farmerId), "Farmer arrivals fetched");
  },
  async sales(req: Request, res: Response) {
    return ok(res, await farmerExperienceService.sales(req.user?.farmerId), "Farmer sales fetched");
  },
  async payments(req: Request, res: Response) {
    return ok(res, await farmerExperienceService.payments(req.user?.farmerId), "Farmer payments fetched");
  },
  async marketRates(_req: Request, res: Response) {
    return ok(res, await farmerExperienceService.marketRates(), "Market rates fetched");
  }
};

export const buyerExperienceController = {
  async dashboard(req: Request, res: Response) {
    return ok(res, await buyerExperienceService.dashboard(req.user?.buyerId), "Buyer dashboard fetched");
  },
  async orders(req: Request, res: Response) {
    return ok(res, await buyerExperienceService.orders(req.user?.buyerId), "Buyer orders fetched");
  },
  async purchases(req: Request, res: Response) {
    return ok(res, await buyerExperienceService.purchases(req.user?.buyerId), "Buyer purchases fetched");
  },
  async payments(req: Request, res: Response) {
    return ok(res, await buyerExperienceService.payments(req.user?.buyerId), "Buyer payments fetched");
  }
};

export const adminExperienceController = {
  async dashboard(_req: Request, res: Response) {
    return ok(res, await adminExperienceService.dashboard(), "Admin dashboard fetched");
  },
  async users(_req: Request, res: Response) {
    return ok(res, await adminExperienceService.users(), "Admin users fetched");
  },
  async reports(_req: Request, res: Response) {
    return ok(res, await adminExperienceService.reports(), "Admin reports fetched");
  }
};
