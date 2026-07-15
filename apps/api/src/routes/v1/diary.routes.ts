import { Router } from "express";
import { diaryController } from "../../controllers/diary.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { Roles } from "../../types/domain.js";
import { asyncHandler } from "../../utils/async-handler.js";

export const diaryRoutes = Router();

diaryRoutes.use(requireAuth, allowRoles(Roles.DALAL, Roles.STAFF));
diaryRoutes.get("/today", asyncHandler(diaryController.today));
diaryRoutes.get("/hisab", asyncHandler(diaryController.hisab));
