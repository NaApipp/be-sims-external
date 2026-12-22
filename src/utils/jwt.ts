import jwt from "jsonwebtoken";

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1d";

export interface UserPayload {
  _id: string;
  username: string;
  role?: string;
  fullName?: string;
  [key: string]: unknown;
}

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("Konfigurasi JWT_SECRET belum diset.");
  }
  return secret;
};

export const generateToken = (payload: UserPayload): string => {
  const options = {
    expiresIn: JWT_EXPIRES_IN,
  } as jwt.SignOptions;

  return jwt.sign(payload, getJwtSecret(), options);
};

export const verifyToken = (token: string): UserPayload => {
  const decoded = jwt.verify(token, getJwtSecret());
  if (typeof decoded === "string") {
    throw new Error("Token payload tidak valid.");
  }

  if (
    typeof decoded._id !== "string" ||
    typeof decoded.username !== "string"
  ) {
    throw new Error("Token payload tidak valid.");
  }

  return decoded as unknown as UserPayload;
};