import { Router } from "express";
import { authMiddleware } from "../lib/middleware/authMiddleware";
import { getModule } from "../controllers/modulesController";

const router = Router();

router.get("/module", authMiddleware, getModule);

export default router;