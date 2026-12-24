import { Request, Response } from "express";
import { getPublicModules } from "../utils/pricing";

export const getModule = async (req: Request, res: Response) => {
  try {
    return res.status(200).json({
      success: true,
      data: getPublicModules(),
    });
  } catch (error) {
    console.error("getModule failed:", error);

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
