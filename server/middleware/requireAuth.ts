import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../shared-lib-mock.js";
import { env } from "../env.js";

interface AuthenticatedRequest extends Request {
  user?: {
    sub: string;
    role: string;
    iat?: number;
    exp?: number;
    iss?: string;
  };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authorization header required" });
    }

    const token = authHeader.substring(7);
    
    const payload = await verifyAccessToken(token, env.PUBLIC_KEY_PEM, env.JWT_ISSUER);
    
    req.user = {
      sub: payload.sub as string,
      role: payload.role as string,
      iat: payload.iat,
      exp: payload.exp,
      iss: payload.iss as string,
    };

    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}
