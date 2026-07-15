import { Router } from "express";
import { authController } from "../../controllers/auth.controller.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { authRateLimit } from "../../middlewares/security.middleware.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { forgotPasswordSchema, loginSchema, registerSchema } from "../../validators/auth.validator.js";

export const authRoutes = Router();

authRoutes.post("/register", authRateLimit, validateBody(registerSchema), asyncHandler(authController.register));
authRoutes.post("/login", authRateLimit, validateBody(loginSchema), asyncHandler(authController.login));
authRoutes.post("/logout", requireAuth, asyncHandler(authController.logout));
// Refresh token is read from the httpOnly cookie set on login/register, not the request body.
authRoutes.post("/refresh-token", authRateLimit, asyncHandler(authController.refresh));
authRoutes.post("/forgot-password", authRateLimit, validateBody(forgotPasswordSchema), asyncHandler(authController.forgotPassword));
