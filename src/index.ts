import express, { Request, Response } from "express";
import cors from "cors";
import prisma from "./lib/prisma";
import authRoutes from "./routes/authRoutes";
import userRoutes from "./routes/userRoutes";
import adminRoutes from "./routes/adminRoutes";
import "./lib/mailer";
import "dotenv/config";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Healthcheck
app.get("/api/health", (req: Request, res: Response) => {
  res.json({
    status: "ok",
    message: "Auth System API running 🚀",
  });
});

// Ruta de prueba con DB
app.get("/api/users/count", async (req: Request, res: Response) => {
  try {
    const count = await prisma.user.count();
    res.json({ count });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error counting users" });
  }
});

// Rutas
app.use("/api/auth", authRoutes);
app.use("/api", userRoutes);
app.use("/api/admin", adminRoutes);

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
