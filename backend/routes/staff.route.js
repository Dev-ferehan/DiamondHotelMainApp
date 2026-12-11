import express from "express";
import {
  authenticatedUser,
  verifyAdmin,
} from "../middleware/authentication.js";
import {
  createStaffController,
  deleteStaffController,
  getStaffController,
  updateStaffController,
  updateStaffStatusController,
} from "../controllers/staffController.js";

const router = express.Router();
router.use(authenticatedUser, verifyAdmin);
router.get("/staff", getStaffController);
router.post("/staff", createStaffController);
router.put("/staff/:staffId", updateStaffController);
router.patch("/staff/:staffId/status", updateStaffStatusController);
router.delete("/staff/:staffId", deleteStaffController);

export default router;
