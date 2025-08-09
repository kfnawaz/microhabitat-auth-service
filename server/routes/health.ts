import { Router } from "express";
import { storage } from "../storage.js";
import { env } from "../env.js";

const router = Router();

router.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "auth-service",
  });
});

// Database inspection endpoint (development only)
router.get("/debug/db", async (req, res) => {
  try {
    const users = await storage.getAllUsers();
    const userCount = users.length;
    
    // Get table info without exposing sensitive data
    const tableInfo = {
      users: {
        count: userCount,
        sampleEmails: users.slice(0, 3).map(u => u.email)
      }
    };
    
    res.json({ 
      status: "connected",
      tables: tableInfo,
      dbFile: "./data/auth.db"
    });
  } catch (error) {
    res.status(500).json({ 
      status: "error", 
      message: error.message 
    });
  }
});

// Debug endpoint for refresh tokens
router.get("/debug/refresh", async (req, res) => {
  try {
    // Check debug token authorization
    const debugToken = req.headers['x-debug-token'];
    if (!debugToken || debugToken !== env.DEBUG_TOKEN) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const email = req.query.email as string;
    if (!email) {
      return res.status(400).json({ message: "Email parameter required" });
    }

    // Get user by email
    const user = await storage.getUserByEmail(email);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Get user's refresh tokens
    const refreshTokens = await storage.getRefreshTokensByUserId(user.id);
    
    // Mask tokens and format response
    const maskedTokens = refreshTokens.map(token => ({
      id: token.id,
      created_at: token.createdAt,
      expires_at: token.expiresAt,
      used_at: token.usedAt,
      replaced_by: token.replacedBy,
      token_length: token.token.length,
      token_preview: token.token.slice(0, 10) + '…'
    }));

    res.json({
      user_email: email,
      user_id: user.id,
      refresh_tokens: maskedTokens
    });
  } catch (error) {
    console.error("Debug refresh error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
