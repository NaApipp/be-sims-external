import { Router } from "express";
import { login, logout, me, changePassword } from "../controllers/authController";
import { authMiddleware } from "../lib/middleware/authMiddleware";

const router = Router();

router.post("/login", login);
router.post("/logout", logout);
router.get("/me", authMiddleware, me);
router.post("/change_password", authMiddleware, me)

export default router;

