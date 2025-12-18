// src/config/jwt.ts

export const JWT_SECRET: string = process.env.JWT_SECRET || "dev_fallback_secret";

export const JWT_EXPIRES_IN: string | number = process.env.JWT_EXPIRES_IN || "1h";
