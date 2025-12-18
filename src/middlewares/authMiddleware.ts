import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config/jwt";

export interface AuthRequest extends Request {
  user?: {
    id: number;
    role: string;
  };
}

interface JwtPayload {
  userId: number;
  role: string;
  iat?: number;
  exp?: number;
}

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No autorizado: token no proporcionado" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = (jwt as any).verify(token, JWT_SECRET) as JwtPayload;

    (req as AuthRequest).user = {
      id: decoded.userId,
      role: decoded.role,
    };

    next();
  } catch (error) {
    console.error(error);
    return res.status(401).json({ message: "Token inválido o expirado" });
  }
};
