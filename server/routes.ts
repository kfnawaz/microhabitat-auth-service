import type { Express } from "express";
import { createServer, type Server } from "http";
import healthRoutes from "./routes/health.js";
import jwksRoutes from "./routes/jwks.js";
import authRoutes from "./routes/auth.js";

export async function registerRoutes(app: Express): Promise<Server> {
  // Mount routes
  app.use(healthRoutes);
  app.use(jwksRoutes);
  app.use(authRoutes);

  const httpServer = createServer(app);

  return httpServer;
}
