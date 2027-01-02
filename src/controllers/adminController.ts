import { Request, Response } from "express";
import { Resend } from "resend";
import clientPromise from "../lib/mongodb";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";

export const addUserAdmin = async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const { username, fullName, email, phoneNumber, role, password } = body;

    // Cek Inputan User
    if (
      !fullName ||
      !username ||
      !email ||
      !phoneNumber ||
      !role ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Username, Nama Lengkap, Email, No Whatsapp, Role, dan Password wajib di isi.",
      });
    }

    const db = await clientPromise;
    const dbName = process.env.DB_DASHBOARD_ADMIN;
    const messageCollection = db.db(dbName).collection("vendor_admin");

    const passwordHash = await bcrypt.hash(password, 10);

    const newMessage = {
      fullName,
      username,
      email,
      phoneNumber,
      role,
      passwordHash,
      status: "active",
      time: {
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    };

    await messageCollection.insertOne(newMessage);

    res.status(201).json({
      success: true,
      success_tittle: "Tambah admin succes",
      message: "Terima kasih. Tim kami akan segera menghubungi Anda.",
      data: newMessage,
    });
  } catch (error) {
    console.error("addMessage failed:", error);

    const errorDetails =
      error instanceof Error
        ? { name: error.name, message: error.message }
        : { name: "UnknownError", message: String(error) };

    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
      error: errorDetails,
    });
  }
};

export const getUserAdmin = async (req: Request, res: Response) => {
  try {
    const db = await clientPromise;
    const dbName = process.env.DB_DASHBOARD_ADMIN;
    const messageCollection = db.db(dbName).collection("vendor_admin");

    // Ambil semua pesan dari database
    const message = await messageCollection.find({}).toArray();

    res
      .status(200)
      .json({
        success: true,
        msg_tittle: "Get data Succes",
        data: { message },
      });
  } catch (error) {
    res.status(500).json({ message: "Terjadi kesalahan server", error });
  }
};

export const getUserAdminByid = async (req: Request, res: Response) => {
  try {
    const _id = req.params._id;
    if (typeof _id !== "string" || !ObjectId.isValid(_id)) {
      return res.status(400).json({
        success: false,
        message: "ID user tidak valid.",
      });
    }

    const db = await clientPromise;
    const dbName = process.env.DB_DASHBOARD_ADMIN;
    const user = await db
      .db(dbName)
      .collection("vendor_admin")
      .findOne({ _id: new ObjectId(_id) }, { projection: { passwordHash: 0 } });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User tidak ditemukan.",
      });
    }

    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error("getUserAdminByid failed:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
    });
  }
};

export const updateUserAdmin = async (req: Request, res: Response) => {
  try {
    const _id = req.params._id;
    if (typeof _id !== "string" || !ObjectId.isValid(_id)) {
      return res.status(400).json({
        success: false,
        message: "ID user tidak valid.",
      });
    }

    const body = req.body;
    const db = await clientPromise;
    const dbName = process.env.DB_DASHBOARD_ADMIN;
    const userAdminCollection = db.db(dbName).collection("vendor_admin");

    const userAdmin = await userAdminCollection.updateOne(
      { _id: new ObjectId(_id) },
      { $set: { ...body, "time.updatedAt": new Date() } },
    );

    if (userAdmin.matchedCount === 0) {
      return res
        .status(404)
        .json({ success: false, message: "User tidak ditemukan" });
    }

    res.status(200).json({ success: true, data: userAdmin });
  } catch (error) {
    res.status(500).json({ message: "Terjadi kesalahan server", error });
  }
};

export const deleteUserAdmin = async (req: Request, res: Response) => {
  try {
    const _id = req.params._id;
    if (typeof _id !== "string" || !ObjectId.isValid(_id)) {
      return res.status(400).json({
        success: false,
        message: "ID user tidak valid.",
      });
    }

    const db = await clientPromise;
    const dbName = process.env.DB_DASHBOARD_ADMIN;
    const userAdminCollection = db.db(dbName).collection("vendor_admin");

    const userAdmin = await userAdminCollection.deleteOne({
      _id: new ObjectId(_id),
    });

    if (userAdmin.deletedCount === 0) {
      return res
        .status(404)
        .json({ success: false, message: "User tidak ditemukan" });
    }

    res.status(200).json({ success: true, data: userAdmin });
  } catch (error) {
    res.status(500).json({ message: "Terjadi kesalahan server", error });
  }
};
