import { Request, Response } from "express";
import prisma from "../lib/prisma";
import { AuthRequest } from "../middlewares/authMiddleware";

export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return res.json({ users });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Error al obtener usuarios",
    });
  }
};

export const updateUserRole = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { role } = req.body as { role?: "ADMIN" | "USER" };

    if (!id || Number.isNaN(id)) {
      return res.status(400).json({ message: "ID inválido" });
    }

    if (role !== "ADMIN" && role !== "USER") {
      return res.status(400).json({ message: "Rol inválido" });
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return res.json({
      message: "Rol actualizado correctamente",
      user: updated,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error al actualizar rol" });
  }
};

export const deleteUser = async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);

    if (!id) {
      return res.status(400).json({ message: "ID inválido" });
    }

    // evitar que el admin se elimine a sí mismo
    if (req.user?.id === id) {
      return res.status(400).json({ message: "No puedes eliminar tu propio usuario" });
    }

    // opcional: valida que exista
    const exists = await prisma.user.findUnique({ where: { id } });
    if (!exists) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    await prisma.user.delete({ where: { id } });

    return res.json({ message: "Usuario eliminado correctamente" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error al eliminar usuario" });
  }
};
