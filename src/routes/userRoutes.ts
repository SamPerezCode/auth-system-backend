import { Router } from "express";
import { getProfile } from "../controllers/userController";
import { authMiddleware } from "../middlewares/authMiddleware";

const router = Router();

// GET /api/profile (ruta protegida)
router.get("/profile", authMiddleware, getProfile);

export default router;
