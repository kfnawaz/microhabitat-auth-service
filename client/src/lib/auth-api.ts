import { apiRequest } from "./queryClient";

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

export interface IntrospectResponse {
  active: boolean;
  sub?: string;
  role?: string;
  iat?: number;
  exp?: number;
  iss?: string;
}

export const authApi = {
  async login(data: LoginRequest): Promise<AuthResponse> {
    const res = await apiRequest("POST", "/auth/login", data);
    return res.json();
  },

  async register(data: RegisterRequest) {
    const res = await apiRequest("POST", "/auth/register", data);
    return res.json();
  },

  async refresh(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    const res = await apiRequest("POST", "/auth/refresh", { refreshToken });
    return res.json();
  },

  async introspect(token: string): Promise<IntrospectResponse> {
    const res = await apiRequest("POST", "/auth/introspect", { token });
    return res.json();
  },

  async getJWKS() {
    const res = await fetch("/.well-known/jwks.json");
    return res.json();
  },

  async health() {
    const res = await fetch("/health");
    return res.json();
  },
};
