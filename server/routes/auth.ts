import { Router } from "express";
import { randomUUID } from "crypto";
import {
  RegisterPayload,
  LoginPayload,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  verifyAccessToken,
} from "../shared-lib-mock.js";
import { storage } from "../storage.js";
import { env } from "../env.js";
import { z } from "zod";

const router = Router();

// POST /auth/register
router.post("/auth/register", async (req, res) => {
  try {
    const validatedData = RegisterPayload.parse(req.body);
    
    // Check if user already exists
    const existingUser = await storage.getUserByEmail(validatedData.email);
    if (existingUser) {
      return res.status(409).json({ message: "Email already registered" });
    }

    // Create user
    const user = await storage.createUser({
      ...validatedData,
      role: validatedData.role || "tenant",
    });

    // Return user without password hash
    res.status(201).json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Validation error", 
        errors: error.errors 
      });
    }
    
    console.error("Registration error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// POST /auth/login
router.post("/auth/login", async (req, res) => {
  try {
    const validatedData = LoginPayload.parse(req.body);
    
    // Find user
    const user = await storage.getUserByEmail(validatedData.email);
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Verify password
    const isValidPassword = await storage.verifyPassword(
      validatedData.password,
      user.passwordHash
    );
    
    if (!isValidPassword) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Generate tokens
    const accessToken = await signAccessToken(
      { sub: user.id, role: user.role },
      { privateKeyPEM: env.PRIVATE_KEY_PEM, issuer: env.JWT_ISSUER }
    );

    const refreshToken = await signRefreshToken(
      { sub: user.id },
      { privateKeyPEM: env.PRIVATE_KEY_PEM, issuer: env.JWT_ISSUER }
    );

    // Store refresh token
    const refreshTokenRecord = {
      id: randomUUID(),
      userId: user.id,
      token: refreshToken,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
    };

    await storage.createRefreshToken(refreshTokenRecord);

    res.json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Validation error", 
        errors: error.errors 
      });
    }
    
    console.error("Login error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// POST /auth/refresh
router.post("/auth/refresh", async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({ message: "Refresh token required" });
    }

    // Verify refresh token signature
    const payload = await verifyRefreshToken(
      refreshToken,
      env.PUBLIC_KEY_PEM,
      env.JWT_ISSUER
    );

    // Check if token exists in database
    const tokenRecord = await storage.getRefreshToken(refreshToken);
    if (!tokenRecord) {
      return res.status(401).json({ message: "Invalid refresh token" });
    }

    // Check if token is expired
    if (new Date() > new Date(tokenRecord.expiresAt)) {
      await storage.deleteRefreshToken(refreshToken);
      return res.status(401).json({ message: "Refresh token expired" });
    }

    // Get user
    const user = await storage.getUser(tokenRecord.userId);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    // Generate new tokens
    const newAccessToken = await signAccessToken(
      { sub: user.id, role: user.role },
      { privateKeyPEM: env.PRIVATE_KEY_PEM, issuer: env.JWT_ISSUER }
    );

    const newRefreshToken = await signRefreshToken(
      { sub: user.id },
      { privateKeyPEM: env.PRIVATE_KEY_PEM, issuer: env.JWT_ISSUER }
    );

    // Delete old refresh token and create new one
    await storage.deleteRefreshToken(refreshToken);
    
    const newRefreshTokenRecord = {
      id: randomUUID(),
      userId: user.id,
      token: newRefreshToken,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    };

    await storage.createRefreshToken(newRefreshTokenRecord);

    res.json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    console.error("Refresh error:", error);
    res.status(401).json({ message: "Invalid refresh token" });
  }
});

// POST /auth/introspect
router.post("/auth/introspect", async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({ message: "Token required" });
    }

    try {
      const payload = await verifyAccessToken(
        token,
        env.PUBLIC_KEY_PEM,
        env.JWT_ISSUER
      );

      res.json({
        active: true,
        sub: payload.sub,
        role: payload.role,
        iat: payload.iat,
        exp: payload.exp,
        iss: payload.iss,
      });
    } catch (error) {
      res.json({ active: false });
    }
  } catch (error) {
    console.error("Introspect error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
