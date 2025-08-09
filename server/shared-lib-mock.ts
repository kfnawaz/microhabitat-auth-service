import { SignJWT, jwtVerify, importPKCS8, importSPKI } from "jose";
import { z } from "zod";

// Mock shared library functions since we don't have access to the actual library
export const RegisterPayload = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().optional(),
  role: z.enum(["tenant", "admin", "manager"]).optional(),
});

export const LoginPayload = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const UserRole = z.enum(["tenant", "admin", "manager"]);

export async function signAccessToken(
  payload: { sub: string; role: string },
  options: { privateKeyPEM: string; issuer: string }
) {
  const privateKey = await importPKCS8(options.privateKeyPEM, "RS256");
  
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "RS256" })
    .setIssuedAt()
    .setIssuer(options.issuer)
    .setSubject(payload.sub)
    .setExpirationTime("15m")
    .sign(privateKey);
}

export async function signRefreshToken(
  payload: { sub: string },
  options: { privateKeyPEM: string; issuer: string }
) {
  const privateKey = await importPKCS8(options.privateKeyPEM, "RS256");
  
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "RS256" })
    .setIssuedAt()
    .setIssuer(options.issuer)
    .setSubject(payload.sub)
    .setExpirationTime("30d")
    .sign(privateKey);
}

export async function verifyAccessToken(
  token: string,
  publicKeyPEM: string,
  issuer: string
) {
  const publicKey = await importSPKI(publicKeyPEM, "RS256");
  
  const { payload } = await jwtVerify(token, publicKey, {
    issuer,
    algorithms: ["RS256"],
  });
  
  return payload;
}

export async function verifyRefreshToken(
  token: string,
  publicKeyPEM: string,
  issuer: string
) {
  const publicKey = await importSPKI(publicKeyPEM, "RS256");
  
  const { payload } = await jwtVerify(token, publicKey, {
    issuer,
    algorithms: ["RS256"],
  });
  
  return payload;
}

export function publicJwkFromPEM(publicKeyPEM: string) {
  // This is a simplified mock - in reality this would convert PEM to JWK format
  return {
    kty: "RSA",
    use: "sig",
    kid: "auth-service-key-1",
    n: "0vx7agoebGcQSuuPiLJXZ...",
    e: "AQAB",
  };
}

export function jwksResponse(jwk: any) {
  return {
    keys: [jwk],
  };
}
