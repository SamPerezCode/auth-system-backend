import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import prisma from "../lib/prisma";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { sendResetPasswordEmail } from "../lib/mailer";
import { AuthRequest } from "../middlewares/authMiddleware";
import { JWT_SECRET, JWT_EXPIRES_IN } from "../config/jwt";

// helper para limpiar lo que devolvemos al cliente
const sanitizeUser = (user: any) => {
  const { passwordHash, resetToken, resetTokenExpiresAt, ...rest } = user;
  return rest;
};

export const register = async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;

    // 1) Validar datos básicos
    if (!name || !email || !password) {
      return res.status(400).json({
        message: "name, email y password son obligatorios",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "El password debe tener al menos 6 caracteres",
      });
    }

    // Podríamos validar formato de email más a fondo, por ahora simple:
    const emailLower = String(email).toLowerCase().trim();

    // 2) Verificar si el email ya está registrado
    const existingUser = await prisma.user.findUnique({
      where: { email: emailLower },
    });

    if (existingUser) {
      return res.status(400).json({
        message: "Ya existe un usuario con ese email",
      });
    }

    // 3) Hashear contraseña
    const passwordHash = await bcrypt.hash(password, 10);

    // 4) Guardar usuario en la DB
    const newUser = await prisma.user.create({
      data: {
        name,
        email: emailLower,
        passwordHash,
        // role: "USER" // opcional, ya tiene default en el schema
      },
    });

    // 5) Devolver respuesta limpia (sin passwordHash)
    return res.status(201).json({
      message: "Usuario registrado correctamente",
      user: sanitizeUser(newUser),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Error al registrar usuario",
    });
  }
};

// POST /api/auth/login
export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // 1) Validar input
    if (!email || !password) {
      return res.status(400).json({
        message: "email y password son obligatorios",
      });
    }

    const emailLower = String(email).toLowerCase().trim();

    // 2) Buscar usuario por email
    const user = await prisma.user.findUnique({
      where: { email: emailLower },
    });

    if (!user) {
      return res.status(400).json({
        message: "Credenciales inválidas",
      });
    }

    // 3) Comparar password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);

    if (!isValidPassword) {
      return res.status(400).json({
        message: "Credenciales inválidas",
      });
    }

    // 4) Generar JWT
    const token = (jwt as any).sign(
      {
        userId: user.id,
        role: user.role,
      },
      JWT_SECRET,
      {
        expiresIn: JWT_EXPIRES_IN,
      }
    );

    // 5) Devolver token + user sin password
    return res.json({
      message: "Login exitoso",
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Error al hacer login",
    });
  }
};

// GET /api/auth/me (ruta protegida de prueba)
export const getMe = async (req: AuthRequest, res: Response) => {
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
      message: "Error al obtener el usuario",
    });
  }
};

// POST /api/auth/forgot-password
export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "El email es obligatorio" });
    }

    const genericMsg =
      "Si existe una cuenta con ese email, te enviaremos un enlace para restablecer tu contraseña. Revisa tu bandeja de entrada y spam.";

    const emailLower = String(email).toLowerCase().trim();

    const user = await prisma.user.findUnique({
      where: { email: emailLower },
    });

    // ✅ responder igual si existe o no
    if (!user) {
      return res.json({ message: genericMsg });
    }

    const resetToken = crypto.randomUUID();
    const expires = new Date(Date.now() + 1000 * 60 * 15);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken,
        resetTokenExpiresAt: expires,
      },
    });

    // enviar email
    const front = process.env.FRONTEND_URL || "http://localhost:5173";
    const resetLink = `${front}/reset-password?token=${encodeURIComponent(resetToken)}`;

    try {
      await sendResetPasswordEmail(user.email, resetLink);
    } catch (e) {
      console.error("Error enviando email reset:", e);
      // no cambies respuesta
    }

    const isDev = process.env.NODE_ENV !== "production";

    return res.json({
      message: genericMsg,
      ...(isDev ? { token: resetToken } : {}),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error al procesar solicitud" });
  }
};

// POST /api/auth/reset-password
export const resetPassword = async (req: Request, res: Response) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        message: "token y newPassword son obligatorios",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        message: "La nueva contraseña debe tener al menos 6 caracteres",
      });
    }

    const now = new Date();

    // Buscar usuario con ese token y no expirado
    const user = await prisma.user.findFirst({
      where: {
        resetToken: token,
        resetTokenExpiresAt: {
          gt: now, // greater than now → no expirado
        },
      },
    });

    if (!user) {
      return res.status(400).json({
        message: "Token inválido o expirado",
      });
    }

    // Hashear nueva contraseña
    const passwordHash = await bcrypt.hash(newPassword, 10);

    // Actualizar contraseña y limpiar token
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetToken: null,
        resetTokenExpiresAt: null,
      },
    });

    return res.json({
      message: "Contraseña actualizada correctamente",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Error al restablecer contraseña",
    });
  }
};
