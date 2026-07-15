import { Router } from "express";
import { voiceCommandController } from "../../controllers/voice-command.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { Roles } from "../../types/domain.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { confirmVoiceCommandSchema, parseVoiceCommandSchema } from "../../validators/voice.validator.js";

export const voiceCommandRoutes = Router();

voiceCommandRoutes.use(requireAuth, allowRoles(Roles.DALAL, Roles.STAFF));
voiceCommandRoutes.get("/", asyncHandler(voiceCommandController.history));
voiceCommandRoutes.post("/parse", validateBody(parseVoiceCommandSchema), asyncHandler(voiceCommandController.parse));
voiceCommandRoutes.post("/:id/confirm-arrival", validateBody(confirmVoiceCommandSchema), asyncHandler(voiceCommandController.confirmArrival));
voiceCommandRoutes.get("/farmer-suggestions", asyncHandler(voiceCommandController.farmerSuggestions));
