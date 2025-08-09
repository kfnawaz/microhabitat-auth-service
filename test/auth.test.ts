import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import express from "express";
import { registerRoutes } from "../server/routes.js";
import { db } from "../server/db/sqljs.js";

const app = express();
app.use(express.json());

let server: any;

beforeAll(async () => {
  // Initialize test database
  await db.initialize();
  server = await registerRoutes(app);
});

afterAll(async () => {
  db.close();
});

describe("Auth Service", () => {
  let accessToken: string;
  let refreshToken: string;

  it("should return health status", async () => {
    const response = await request(app)
      .get("/health")
      .expect(200);

    expect(response.body).toEqual({
      status: "ok",
      service: "auth-service",
    });
  });

  it("should return JWKS", async () => {
    const response = await request(app)
      .get("/.well-known/jwks.json")
      .expect(200);

    expect(response.body).toHaveProperty("keys");
    expect(Array.isArray(response.body.keys)).toBe(true);
  });

  it("should register a new user", async () => {
    const userData = {
      name: "Test User",
      email: "test@example.com",
      password: "password123",
      phone: "+1234567890",
    };

    const response = await request(app)
      .post("/auth/register")
      .send(userData)
      .expect(201);

    expect(response.body).toHaveProperty("id");
    expect(response.body.name).toBe(userData.name);
    expect(response.body.email).toBe(userData.email);
    expect(response.body.role).toBe("tenant");
    expect(response.body).not.toHaveProperty("password");
    expect(response.body).not.toHaveProperty("passwordHash");
  });

  it("should not register user with duplicate email", async () => {
    const userData = {
      name: "Another User",
      email: "test@example.com",
      password: "password123",
    };

    await request(app)
      .post("/auth/register")
      .send(userData)
      .expect(409);
  });

  it("should login with valid credentials", async () => {
    const loginData = {
      email: "test@example.com",
      password: "password123",
    };

    const response = await request(app)
      .post("/auth/login")
      .send(loginData)
      .expect(200);

    expect(response.body).toHaveProperty("accessToken");
    expect(response.body).toHaveProperty("refreshToken");
    expect(response.body).toHaveProperty("user");
    expect(response.body.user.email).toBe(loginData.email);

    accessToken = response.body.accessToken;
    refreshToken = response.body.refreshToken;
  });

  it("should not login with invalid credentials", async () => {
    const loginData = {
      email: "test@example.com",
      password: "wrongpassword",
    };

    await request(app)
      .post("/auth/login")
      .send(loginData)
      .expect(401);
  });

  it("should introspect valid access token", async () => {
    const response = await request(app)
      .post("/auth/introspect")
      .send({ token: accessToken })
      .expect(200);

    expect(response.body.active).toBe(true);
    expect(response.body).toHaveProperty("sub");
    expect(response.body).toHaveProperty("role");
    expect(response.body.role).toBe("tenant");
  });

  it("should introspect invalid token", async () => {
    const response = await request(app)
      .post("/auth/introspect")
      .send({ token: "invalid-token" })
      .expect(200);

    expect(response.body.active).toBe(false);
  });

  it("should refresh tokens", async () => {
    const response = await request(app)
      .post("/auth/refresh")
      .send({ refreshToken })
      .expect(200);

    expect(response.body).toHaveProperty("accessToken");
    expect(response.body).toHaveProperty("refreshToken");
    expect(response.body.accessToken).not.toBe(accessToken);
    expect(response.body.refreshToken).not.toBe(refreshToken);
  });
});
