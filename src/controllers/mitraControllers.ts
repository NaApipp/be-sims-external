import { Request, Response } from "express";
import { Resend } from "resend";
import clientPromise from "../lib/mongodb";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";

export const addMitra = async function (req: Request, res: Response) {
  try {
    const body = req.body ?? {};
    const {
      schoolName,
      npsn,
      educationLevel,
      billingCycle,
      pic,
      modules,
    } = body;

    const picName = pic?.name ?? body.picName;
    const email = pic?.email ?? body.email;
    const whatsapp = pic?.whatsapp ?? body.whatsapp;

    // Cek Inputan User
    if (
      !schoolName ||
      !npsn ||
      !educationLevel ||
      !billingCycle ||
      !picName ||
      !email ||
      !whatsapp ||
      !Array.isArray(modules) ||
      modules.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Nama Sekolah, NPSN, Jenjang Pendidikan, Siklus Tagihan, Nama PIC, Email, No Whatsapp, dan Modul wajib diisi.",
      });
    }

    const db = await clientPromise;
    const dbName = process.env.DB_DASHBOARD_ADMIN;
    if (!dbName) {
      throw new Error("DB_DASHBOARD_ADMIN is not configured");
    }
    const mitraCollection = db.db(dbName).collection("mitra");

    const existingMitra = await mitraCollection.findOne({ npsn });
    if (existingMitra) {
      return res.status(409).json({
        success: false,
        message: "NPSN sudah terdaftar.",
      });
    }

    const newMitra = {
      schoolName,
      npsn,
      educationLevel,
      billingCycle,
      pic: {
        name: picName,
        email,
        whatsapp,
      },
      modules,
      status: "trial",
      time: {
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    };

    await mitraCollection.insertOne(newMitra);

    return res.status(201).json({
      success: true,
      message_tittle: "Tambah mitra succes",
      message: "Mitra sekolah berhasil ditambahkan.",
      data: newMitra,
    });
  } catch (error) {
    console.error("addMitra failed:", error);

    const errorDetails =
      error instanceof Error
        ? { name: error.name, message: error.message }
        : { name: "UnknownError", message: String(error) };

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
      error: errorDetails,
    });
  }
};
export const getAllMitra = async function (req:Request, res: Response) {
  try {
    const db = await clientPromise;
    const dbName = process.env.DB_DASHBOARD_ADMIN;
    const messageCollection = db.db(dbName).collection("mitra");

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
}