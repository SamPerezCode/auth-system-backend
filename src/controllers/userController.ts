import { Response } from "express";
import prisma from "../lib/prisma";
import { AuthRequest } from "../middlewares/authMiddleware";

const sanitizeUser = (user: any) => {
  const { passwordHash, resetToken, resetTokenExpiresAt, ...rest } = user;
  return rest;
};

export const getProfile = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "No autorizado" });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    return res.json({
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Error al obtener perfil",
    });
  }
};
