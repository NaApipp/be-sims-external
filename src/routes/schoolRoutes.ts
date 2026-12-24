import { Router } from "express";
import { authMiddleware } from "../lib/middleware/authMiddleware";
import { validate } from "../lib/middleware/validate";
import {
  createSchool,
  getSchoolById,
  getSchoolStats,
  getSchools,
  updateSchoolModules,
} from "../controllers/schoolsController";
import {
  createSchoolSchema,
  updateSchoolModulesSchema,
} from "../schema/school.schema";

const router = Router();

router.get("/schools/stats", authMiddleware, getSchoolStats);
router.get("/schools", authMiddleware, getSchools);
router.post("/schools", authMiddleware, validate(createSchoolSchema), createSchool);
router.get("/schools/:id", authMiddleware, getSchoolById);
router.put(
  "/schools/:id/modules",
  authMiddleware,
  validate(updateSchoolModulesSchema),
  updateSchoolModules,
);

export default router;
