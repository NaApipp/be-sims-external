import { Router } from "express";
import { addMessage, getMessage } from "../controllers/messageControllers";

import { consultationSchema } from "../schema/message.schema";
import { validate } from "../lib/middleware/validate";
import { authMiddleware } from "../lib/middleware/authMiddleware";

const router = Router();

router.post("/", validate(consultationSchema), addMessage); // public - form kontak
router.get("/", authMiddleware, getMessage);

export default router;
