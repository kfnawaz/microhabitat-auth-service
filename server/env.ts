import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default("3001").transform(Number),
  JWT_ISSUER: z.string().default("auth-service"),
  PRIVATE_KEY_PEM: z.string().min(1, "PRIVATE_KEY_PEM is required"),
  PUBLIC_KEY_PEM: z.string().min(1, "PUBLIC_KEY_PEM is required"),
  DEBUG_TOKEN: z.string().default("debug123"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

export const env = envSchema.parse(process.env);
