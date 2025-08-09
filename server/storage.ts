import { type User, type InsertUser, type RefreshToken } from "@shared/schema";
import { randomUUID } from "crypto";
import bcrypt from "bcrypt";
import { db } from "./db/sqljs.js";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  getAllUsers(): Promise<User[]>;

  // Refresh token operations
  createRefreshToken(token: RefreshToken): Promise<RefreshToken>;
  getRefreshToken(token: string): Promise<RefreshToken | undefined>;
  getRefreshTokensByUserId(userId: string): Promise<RefreshToken[]>;
  rotateRefreshToken(oldToken: string, newToken: RefreshToken): Promise<RefreshToken | null>;
  rotateRefreshTokenAtomic(oldToken: string, newToken: string, userId: string, newExpiresISO: string): Promise<boolean>;
  deleteRefreshToken(token: string): Promise<boolean>;
  deleteRefreshTokensByUserId(userId: string): Promise<boolean>;

  // Password operations
  verifyPassword(plaintext: string, hash: string): Promise<boolean>;
  hashPassword(password: string): Promise<string>;
}

export class SqlJsStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = db.get("SELECT * FROM users WHERE id = ?", [id]);
    if (result) {
      // Map database column names to User interface
      const user: User = {
        id: result.id,
        name: result.name,
        email: result.email,
        phone: result.phone,
        passwordHash: result.password_hash, // Map snake_case to camelCase
        role: result.role,
        createdAt: result.created_at,
        updatedAt: result.updated_at,
      };
      return user;
    }
    return undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = db.get("SELECT * FROM users WHERE email = ?", [email]);
    
    if (result) {
      // Map database column names to User interface
      const user: User = {
        id: result.id,
        name: result.name,
        email: result.email,
        phone: result.phone,
        passwordHash: result.password_hash, // Map snake_case to camelCase
        role: result.role,
        createdAt: result.created_at,
        updatedAt: result.updated_at,
      };
      return user;
    }
    return undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const passwordHash = await this.hashPassword(insertUser.password);
    const now = new Date().toISOString();
    
    const user: User = {
      id,
      name: insertUser.name,
      email: insertUser.email,
      phone: insertUser.phone || null,
      passwordHash,
      role: insertUser.role || "tenant",
      createdAt: now,
      updatedAt: now,
    };

    const result = db.exec(
      `INSERT INTO users (id, name, email, phone, password_hash, role, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [user.id, user.name, user.email, user.phone, user.passwordHash, user.role, user.createdAt, user.updatedAt]
    );
    
    // Persist to disk immediately
    await db.persistToFile();

    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    return db.tx(async () => {
      const existingUser = await this.getUser(id);
      if (!existingUser) return undefined;

      const updatedUser = { ...existingUser, ...updates, updatedAt: new Date().toISOString() };
      
      db.exec(
        `UPDATE users SET name = ?, email = ?, phone = ?, password_hash = ?, role = ?, updated_at = ? 
         WHERE id = ?`,
        [updatedUser.name, updatedUser.email, updatedUser.phone, updatedUser.passwordHash, updatedUser.role, updatedUser.updatedAt, id]
      );

      return updatedUser;
    });
  }

  async deleteUser(id: string): Promise<boolean> {
    return db.tx(async () => {
      const result = db.exec("DELETE FROM users WHERE id = ?", [id]);
      return result.changes > 0;
    });
  }

  async getAllUsers(): Promise<User[]> {
    const results = db.all("SELECT * FROM users ORDER BY created_at DESC");
    return results.map(result => ({
      id: result.id,
      name: result.name,
      email: result.email,
      phone: result.phone,
      passwordHash: result.password_hash, // Map snake_case to camelCase
      role: result.role,
      createdAt: result.created_at,
      updatedAt: result.updated_at,
    }));
  }

  async createRefreshToken(token: RefreshToken): Promise<RefreshToken> {
    return db.tx(async () => {
      db.exec(
        `INSERT INTO refresh_tokens (id, user_id, token, created_at, expires_at, used_at, replaced_by) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [token.id, token.userId, token.token, token.createdAt, token.expiresAt, token.usedAt || null, token.replacedBy || null]
      );
      return token;
    });
  }

  async getRefreshToken(token: string): Promise<RefreshToken | undefined> {
    const result = db.get("SELECT * FROM refresh_tokens WHERE token = ?", [token]);
    if (result) {
      const refreshToken: RefreshToken = {
        id: result.id,
        userId: result.user_id, // Map snake_case to camelCase
        token: result.token,
        createdAt: result.created_at,
        expiresAt: result.expires_at,
        usedAt: result.used_at,
        replacedBy: result.replaced_by,
      };
      return refreshToken;
    }
    return undefined;
  }

  async rotateRefreshToken(oldToken: string, newToken: RefreshToken): Promise<RefreshToken | null> {
    return db.tx(async () => {
      // First, check if the old token exists, is not expired, and hasn't been used
      const oldTokenRecord = await this.getRefreshToken(oldToken);
      
      if (!oldTokenRecord) {
        return null; // Token doesn't exist
      }
      
      if (oldTokenRecord.usedAt) {
        return null; // Token has already been used
      }
      
      const now = new Date();
      const expiresAt = new Date(oldTokenRecord.expiresAt);
      
      if (now > expiresAt) {
        return null; // Token has expired
      }
      
      // Mark old token as used and set replacement
      const nowIsoString = now.toISOString();
      db.exec(
        `UPDATE refresh_tokens SET used_at = ?, replaced_by = ? WHERE token = ?`,
        [nowIsoString, newToken.token, oldToken]
      );
      
      // Insert new token
      db.exec(
        `INSERT INTO refresh_tokens (id, user_id, token, created_at, expires_at, used_at, replaced_by) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [newToken.id, newToken.userId, newToken.token, newToken.createdAt, newToken.expiresAt, null, null]
      );
      
      return newToken;
    });
  }

  async rotateRefreshTokenAtomic(oldToken: string, newToken: string, userId: string, newExpiresISO: string): Promise<boolean> {
    return db.tx(async () => {
      try {
        // Update old token to mark as used
        const updateResult = db.exec(
          `UPDATE refresh_tokens SET used_at = datetime('now'), replaced_by = ? WHERE token = ?`,
          [newToken, oldToken]
        );

        if (updateResult.changes === 0) {
          return false; // No rows updated, token not found
        }

        // Insert new token
        db.exec(
          `INSERT INTO refresh_tokens (id, user_id, token, created_at, expires_at) 
           VALUES (?, ?, ?, datetime('now'), ?)`,
          [randomUUID(), userId, newToken, newExpiresISO]
        );

        return true;
      } catch (error) {
        console.error("Atomic rotation error:", error);
        return false;
      }
    });
  }

  async deleteRefreshToken(token: string): Promise<boolean> {
    return db.tx(async () => {
      const result = db.exec("DELETE FROM refresh_tokens WHERE token = ?", [token]);
      return result.changes > 0;
    });
  }

  async getRefreshTokensByUserId(userId: string): Promise<RefreshToken[]> {
    const results = db.all("SELECT * FROM refresh_tokens WHERE user_id = ? ORDER BY created_at DESC", [userId]);
    return results.map(result => ({
      id: result.id,
      userId: result.user_id,
      token: result.token,
      createdAt: result.created_at,
      expiresAt: result.expires_at,
      usedAt: result.used_at,
      replacedBy: result.replaced_by,
    }));
  }

  async deleteRefreshTokensByUserId(userId: string): Promise<boolean> {
    return db.tx(async () => {
      const result = db.exec("DELETE FROM refresh_tokens WHERE user_id = ?", [userId]);
      return result.changes > 0;
    });
  }

  async verifyPassword(plaintext: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plaintext, hash);
  }

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12);
  }
}

export const storage = new SqlJsStorage();
