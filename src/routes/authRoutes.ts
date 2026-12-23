import { Router } from "express";
import { login, logout, me } from "../controllers/authController";
import { authMiddleware } from "../lib/middleware/authMiddleware";

const router = Router();

router.post("/login", login);
router.post("/logout", logout);
router.get("/me", authMiddleware, me);

export default router;

