import { Router } from "express";
import { login, logout, me } from "../controllers/authController";
// import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

router.post("/login", login);
router.post("/logout", logout);
router.get("/me", me)

export default router;

