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
  deleteRefreshToken(token: string): Promise<boolean>;
  deleteRefreshTokensByUserId(userId: string): Promise<boolean>;

  // Password operations
  verifyPassword(plaintext: string, hash: string): Promise<boolean>;
  hashPassword(password: string): Promise<string>;
}

export class SqlJsStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = db.get("SELECT * FROM users WHERE id = ?", [id]);
    return result ? (result as User) : undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = db.get("SELECT * FROM users WHERE email = ?", [email]);
    return result ? (result as User) : undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    return db.tx(async () => {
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

      db.exec(
        `INSERT INTO users (id, name, email, phone, password_hash, role, created_at, updated_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [user.id, user.name, user.email, user.phone, user.passwordHash, user.role, user.createdAt, user.updatedAt]
      );

      return user;
    });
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
    return db.all("SELECT * FROM users ORDER BY created_at DESC") as User[];
  }

  async createRefreshToken(token: RefreshToken): Promise<RefreshToken> {
    return db.tx(async () => {
      db.exec(
        `INSERT INTO refresh_tokens (id, user_id, token, created_at, expires_at) 
         VALUES (?, ?, ?, ?, ?)`,
        [token.id, token.userId, token.token, token.createdAt, token.expiresAt]
      );
      return token;
    });
  }

  async getRefreshToken(token: string): Promise<RefreshToken | undefined> {
    const result = db.get("SELECT * FROM refresh_tokens WHERE token = ?", [token]);
    return result ? (result as RefreshToken) : undefined;
  }

  async deleteRefreshToken(token: string): Promise<boolean> {
    return db.tx(async () => {
      const result = db.exec("DELETE FROM refresh_tokens WHERE token = ?", [token]);
      return result.changes > 0;
    });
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
