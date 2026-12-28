import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import clientPromise from "../lib/mongodb";
import { generateToken } from "../utils/jwt";
import { changePasswordSchema } from "../schema/auth.schema";


export const login = async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const rawUsername =
      typeof body.username === "string" ? body.username.trim() : "";
    const rawEmail = typeof body.email === "string" ? body.email.trim() : "";
    const password = body.password;

    if ((!rawUsername && !rawEmail) || !password) {
      return res.status(400).json({
        success: false,
        message: "Username / Email dan password wajib diisi.",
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

    const escapeRegex = (val: string) =>
      val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const conditions: Record<string, unknown>[] = [];
    if (rawUsername) {
      conditions.push({ username: rawUsername });
      conditions.push({
        email: { $regex: `^${escapeRegex(rawUsername)}$`, $options: "i" },
      });
    }
    if (rawEmail) {
      conditions.push({
        email: { $regex: `^${escapeRegex(rawEmail)}$`, $options: "i" },
      });
    }

    const filter =
      conditions.length === 1 ? conditions[0] : { $or: conditions };

    const db = await clientPromise;
    const user = await db
      .db(dbName)
      .collection("vendor_admin")
      .findOne(filter);

    if (!user || typeof user.passwordHash !== "string") {
      return res.status(401).json({
        success: false,
        message: "Username / Email atau password salah.",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Username / Email atau password salah.",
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




export const changePassword = async (req: Request, res: Response) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Token tidak ditemukan atau tidak valid.",
      });
    }

    if (!ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "ID user tidak valid.",
      });
    }

    const parsed = changePasswordSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validasi gagal",
        errors: parsed.error.issues.map((i) => ({
          field: i.path.join("."),
          message: i.message,
        })),
      });
    }

    const dbName = process.env.DB_DASHBOARD_ADMIN;
    if (!dbName) {
      return res.status(500).json({
        success: false,
        message: "Konfigurasi DB_DASHBOARD_ADMIN belum diset.",
      });
    }

    const { oldPassword, newPassword } = parsed.data;

    const db = await clientPromise;
    const collection = db.db(dbName).collection("vendor_admin");
    const objectId = new ObjectId(userId);

    const user = await collection.findOne({ _id: objectId });
    if (!user || typeof user.passwordHash !== "string") {
      return res.status(404).json({
        success: false,
        message: "User tidak ditemukan.",
      });
    }

    const isMatch = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!isMatch) {
      // 400, bukan 401, supaya frontend tidak menganggap sesinya habis
      return res.status(400).json({
        success: false,
        message: "Password lama salah.",
      });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    const now = new Date();

    await collection.updateOne(
      { _id: objectId },
      {
        $set: {
          passwordHash,
          passwordChangedAt: now,
          "time.updatedAt": now,
        },
      },
    );

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
      success: true,
      message: "Password berhasil diubah, silakan login ulang.",
    });
  } catch (error) {
    console.error("changePassword failed:", error);

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
    });
  }
};