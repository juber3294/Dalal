import type { RoleName } from "./domain.js";

declare global {
  namespace Express {
    interface UserContext {
      id: string;
      role: RoleName;
      dalalId?: string;
      farmerId?: string;
      buyerId?: string;
    }

    interface Request {
      user?: UserContext;
      rawBody?: Buffer;
    }
  }
}

export {};
