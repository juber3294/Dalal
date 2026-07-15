import { env } from "../config/env.js";
import { authService } from "../services/auth.service.js";
import { expiresInToMs } from "../utils/tokens.js";
import { created, ok } from "../utils/response.js";
const REFRESH_COOKIE_NAME = "apmc_rt";
// Scoped to the auth routes only, so the cookie isn't sent on every unrelated API request.
const REFRESH_COOKIE_PATH = "/api/v1/auth";
function setRefreshCookie(res, refreshToken) {
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
        httpOnly: true,
        secure: env.NODE_ENV === "production",
        sameSite: "lax",
        path: REFRESH_COOKIE_PATH,
        maxAge: expiresInToMs(env.JWT_REFRESH_EXPIRES_IN)
    });
}
export const authController = {
    async register(req, res) {
        const { refreshToken, ...result } = await authService.register(req.body);
        setRefreshCookie(res, refreshToken);
        return created(res, result, "Registration successful");
    },
    async login(req, res) {
        const { refreshToken, ...result } = await authService.login(req.body);
        setRefreshCookie(res, refreshToken);
        return ok(res, result, "Login successful");
    },
    async logout(req, res) {
        const result = await authService.logout(req.user.id);
        res.clearCookie(REFRESH_COOKIE_NAME, { path: REFRESH_COOKIE_PATH });
        return ok(res, result, "Logout successful");
    },
    async refresh(req, res) {
        const { refreshToken, ...result } = await authService.refresh(req.cookies?.[REFRESH_COOKIE_NAME]);
        setRefreshCookie(res, refreshToken);
        return ok(res, result, "Token refreshed");
    },
    async forgotPassword(req, res) {
        const result = await authService.forgotPassword(req.body);
        return ok(res, result, "Password reset flow accepted");
    }
};
