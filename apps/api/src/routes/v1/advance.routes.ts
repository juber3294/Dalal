import { Router } from "express";
import { advanceController } from "../../controllers/advance.controller.js";
import { requireAuth, allowRoles } from "../../middlewares/auth.middleware.js";

const router = Router();

router.use(requireAuth);
router.use(allowRoles("DALAL", "SUPER_ADMIN"));

router.get("/", advanceController.list);
router.post("/", advanceController.create);
router.patch("/:id/settle", advanceController.markSettled);
router.post("/settle", advanceController.settle);

export default router;
