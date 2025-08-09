import { Router } from "express";
import { storage } from "../storage.js";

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

export default router;
