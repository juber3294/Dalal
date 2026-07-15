import type { Request, Response } from "express";
import { env } from "../config/env.js";
import { authService } from "../services/auth.service.js";
import { expiresInToMs } from "../utils/tokens.js";
import { created, ok } from "../utils/response.js";

const REFRESH_COOKIE_NAME = "apmc_rt";
// Scoped to the auth routes only, so the cookie isn't sent on every unrelated API request.
const REFRESH_COOKIE_PATH = "/api/v1/auth";

function setRefreshCookie(res: Response, refreshToken: string) {
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: REFRESH_COOKIE_PATH,
    maxAge: expiresInToMs(env.JWT_REFRESH_EXPIRES_IN)
  });
}

export const authController = {
  async register(req: Request, res: Response) {
    const { refreshToken, ...result } = await authService.register(req.body);
    setRefreshCookie(res, refreshToken);
    return created(res, result, "Registration successful");
  },

  async login(req: Request, res: Response) {
    const { refreshToken, ...result } = await authService.login(req.body);
    setRefreshCookie(res, refreshToken);
    return ok(res, result, "Login successful");
  },

  async logout(req: Request, res: Response) {
    const result = await authService.logout(req.user!.id);
    res.clearCookie(REFRESH_COOKIE_NAME, { path: REFRESH_COOKIE_PATH });
    return ok(res, result, "Logout successful");
  },

  async refresh(req: Request, res: Response) {
    const { refreshToken, ...result } = await authService.refresh(req.cookies?.[REFRESH_COOKIE_NAME]);
    setRefreshCookie(res, refreshToken);
    return ok(res, result, "Token refreshed");
  },

  async forgotPassword(req: Request, res: Response) {
    const result = await authService.forgotPassword(req.body);
    return ok(res, result, "Password reset flow accepted");
  }
};
