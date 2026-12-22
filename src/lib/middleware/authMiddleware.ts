import { Request, Response, NextFunction } from "express";
import { UserPayload, verifyToken } from "../../utils/jwt";

declare global {
  namespace Express {
    interface Request {
      user?: UserPayload;
    }
  }
}

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Token tidak ditemukan. Gunakan header: Authorization: Bearer <token>",
    });
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    return res.status(401).json({
      message: "Token tidak ditemukan. Gunakan header: Authorization: Bearer <token>",
    });
  }

  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    return next();
  } catch {
    return res.status(401).json({
      message: "Token tidak valid atau kadaluarsa",
    });
  }
};
