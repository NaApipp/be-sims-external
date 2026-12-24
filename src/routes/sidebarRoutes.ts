import { Router } from "express";
import { authMiddleware } from "../lib/middleware/authMiddleware";
import { getSidebarCounts } from "../controllers/sidebarController";

const router = Router();

router.get("/sidebar/counts", authMiddleware, getSidebarCounts);

export default router;
