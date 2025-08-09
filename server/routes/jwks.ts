import { Router } from "express";
import { publicJwkFromPEM, jwksResponse } from "../shared-lib-mock.js";
import { env } from "../env.js";

const router = Router();

router.get("/.well-known/jwks.json", (req, res) => {
  try {
    const jwk = publicJwkFromPEM(env.PUBLIC_KEY_PEM);
    const response = jwksResponse(jwk);
    res.json(response);
  } catch (error) {
    res.status(500).json({ message: "Failed to generate JWKS" });
  }
});

export default router;
