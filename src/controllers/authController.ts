import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import clientPromise from "../lib/mongodb";
import { generateToken } from "../utils/jwt";

export const login = async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const { username, password } = body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Username dan password wajib diisi.",
      });
    }

    const jwtSecret = process.env.JWT_SECRET;
    const dbName = process.env.DB_DASHBOARD_ADMIN;

    if (!jwtSecret) {
      return res.status(500).json({
        success: false,
        message: "Konfigurasi JWT_SECRET belum diset.",
      });
    }

    if (!dbName) {
      return res.status(500).json({
        success: false,
        message: "Konfigurasi DB_DASHBOARD_ADMIN belum diset.",
      });
    }

    const db = await clientPromise;
    const user = await db
      .db(dbName)
      .collection("vendor_admin")
      .findOne({ username });

    if (!user || typeof user.passwordHash !== "string") {
      return res.status(401).json({
        success: false,
        message: "Username atau password salah.",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Username atau password salah.",
      });
    }

    const token = generateToken({
      _id: user._id.toString(),
      username: user.username,
      role: typeof user.role === "string" ? user.role : undefined,
      fullName: typeof user.fullName === "string" ? user.fullName : undefined,
    });

    return res.json({
      success: true,
      message: "Login berhasil",
      user: {
        _id: user._id.toString(),
        username: user.username,
        fullName: user.fullName,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    console.error("login failed:", error);

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
    });
  }
};


export const logout = (req: Request, res: Response) => {
  res.set("Cache-Control", "no-store");
  res.clearCookie("token", { path: "/" });

  return res.status(200).json({
    success: true,
    message:
      // "Logout berhasil. Hapus token dari penyimpanan client; JWT stateless tidak dapat dicabut oleh server.",
      "Logout berhasil.",
  });
};

// GET PROFILE (protected route)
export const me = (req: Request, res: Response) => {
  res.set("Cache-Control", "no-store");

  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Token tidak ditemukan atau tidak valid.",
    });
  }

  return res.status(200).json({
    success: true,
    user: {
      _id: req.user._id,
      username: req.user.username,
      fullName: req.user.fullName,
      role: req.user.role,
    },
  });
};