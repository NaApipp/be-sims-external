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
// import { authMiddleware } from "../middleware/authMiddleware";

const router = Router();
// message routes
router.post("/vendor_admin", validate(addUserAdminSchema), addUserAdmin);
router.get("/vendor_admin", getUserAdmin);
router.get("/vendor_admin/:_id", getUserAdminByid);
router.patch(
  "/vendor_admin/:_id",
  validate(updateUserAdminSchema),
  updateUserAdmin,
); // public - form kontak
router.delete("/vendor_admin/:_id", deleteUserAdmin);

export default router;
