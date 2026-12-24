import { Request, Response } from "express";
import clientPromise from "../lib/mongodb";

export const addMessage = async (req: Request, res: Response) => {
  try {
    const requestBody =
      req.body && typeof req.body === "object"
        ? (req.body as Record<string, unknown>)
        : {};
    const hasDirectFields = [
      "fullName",
      "notes",
      "schoolName",
      "contact",
      "educationLevel",
    ].some((field) => field in requestBody);
    const body =
      hasDirectFields
        ? requestBody
        : typeof requestBody.body === "object" && requestBody.body !== null
          ? (requestBody.body as Record<string, unknown>)
          : requestBody;
    const { fullName, notes, schoolName, contact, educationLevel } = body;

    // Cek Inputan User
    if (
      typeof fullName !== "string" ||
      typeof notes !== "string" ||
      typeof schoolName !== "string" ||
      typeof contact !== "string" ||
      typeof educationLevel !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message_tittle: "Gagal Mengirim Permintaan",
        message:
          "Nama Lengkap, Jenjang Pendidikan, Nama Institusi, Contact, dan Catatan wajib di isi.",
      });
    }

    // Cek Koneksi Database
    const db = await clientPromise;
    const dbName = process.env.DB_DASHBOARD_ADMIN;
    if (!dbName) {
      throw new Error("DB_DASHBOARD_ADMIN is not configured");
    }
    const messageCollection = db.db(dbName).collection("lp_message");

    // Masukan Data Ke Database
    const newMessage = {
      fullName,
      notes,
      schoolName,
      contact,
      educationLevel,
      date: new Date(),
    };

    await messageCollection.insertOne(newMessage);

    res.status(201).json({
      success: true,
      message_tittle: "Permintaan berhasil dikirim!",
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

export const getMessage = async (req: Request, res: Response) => {
  try {
    // Token sudah diverifikasi oleh authMiddleware
    // req.user sudah tersedia
    const db = await clientPromise;
    const dbName = process.env.DB_DASHBOARD_ADMIN;
    const messageCollection = db.db(dbName).collection("lp_message");

    // Ambil semua pesan dari database
    const message = await messageCollection.find({}).toArray();

    res.status(200).json({ success: true, data: message });
  } catch (error) {
    res.status(500).json({ message: "Terjadi kesalahan server", error });
  }
};
