import { Response, NextFunction } from "express";
import { AuthRequest } from "./authMiddleware";

export const requireRole = (role: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: "No autorizado" });
    }

    if (req.user.role !== role) {
      return res.status(403).json({ message: "Acceso denegado" });
    }

    next();
  };
};

/*
401 → no logueado
403 → logueado pero sin permisos
*/
