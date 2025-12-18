import { Router } from "express";
import { getAllUsers, updateUserRole, deleteUser } from "../controllers/adminController";
import { authMiddleware } from "../middlewares/authMiddleware";
import { requireRole } from "../middlewares/requireRole";

const router = Router();

// GET /api/admin/users (solo ADMIN)
router.get("/users", authMiddleware, requireRole("ADMIN"), getAllUsers);
// PUT /api/admin/users/:id/role (solo ADMIN)
router.put("/users/:id/role", authMiddleware, requireRole("ADMIN"), updateUserRole);

router.delete("/users/:id", authMiddleware, requireRole("ADMIN"), deleteUser);

export default router;
