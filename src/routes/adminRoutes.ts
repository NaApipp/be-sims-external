import { Router } from "express";
import {
  addUserAdmin,
  getUserAdmin,
  getUserAdminByid,
  deleteUserAdmin,
  updateUserAdmin,
} from "../controllers/adminController";
import { validate } from "../lib/middleware/validate";
import {
  addUserAdminSchema,
  updateUserAdminSchema,
} from "../schema/admin.schema";
import { authMiddleware } from "../lib/middleware/authMiddleware";

const router = Router();

router.post(
  "/vendor_admin",
  validate(addUserAdminSchema),
  authMiddleware,
  addUserAdmin,
);
router.patch(
  "/vendor_admin/:_id",
  validate(updateUserAdminSchema),
  authMiddleware,
  updateUserAdmin,
);
router.get("/vendor_admin", authMiddleware, getUserAdmin);
router.get("/vendor_admin/:_id", authMiddleware, getUserAdminByid);
router.delete("/vendor_admin/:_id", authMiddleware, deleteUserAdmin);

export default router;
