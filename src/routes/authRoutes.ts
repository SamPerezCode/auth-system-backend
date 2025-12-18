import { Router } from "express";
import {
  register,
  login,
  getMe,
  forgotPassword,
  resetPassword,
} from "../controllers/authController";
import { getProfile } from "../controllers/userController";
import { authMiddleware } from "../middlewares/authMiddleware";

const router = Router();

// POST /api/auth/register
router.post("/register", register);
// POST /api/auth/login
router.post("/login", login);
// Ruta protegida (requiere token) (Para Probar)
router.get("/me", authMiddleware, getMe);
// GET /api/profile (ruta protegida)
router.get("/profile", authMiddleware, getProfile);
// Recuperación de contraseña
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

export default router;
