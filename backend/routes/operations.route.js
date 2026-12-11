import express from "express";
import {
  authenticatedUser,
  authorizeRoles,
  verifyAdmin,
} from "../middleware/authentication.js";
import {
  deleteInventoryController,
  dashboardAnalyticsController,
  listHousekeepingController,
  listInventoryController,
  reorderController,
  saveInventoryController,
  updateHousekeepingController,
} from "../controllers/operationsController.js";

const router = express.Router();
router.get(
  "/dashboard/analytics",
  authenticatedUser,
  authorizeRoles("admin", "receptionist"),
  dashboardAnalyticsController,
);
router.get(
  "/inventory",
  authenticatedUser,
  authorizeRoles("admin", "receptionist"),
  listInventoryController,
);
router.post(
  "/inventory",
  authenticatedUser,
  verifyAdmin,
  saveInventoryController,
);
router.put(
  "/inventory/:itemId",
  authenticatedUser,
  verifyAdmin,
  saveInventoryController,
);
router.delete(
  "/inventory/:itemId",
  authenticatedUser,
  verifyAdmin,
  deleteInventoryController,
);
router.post(
  "/inventory/:itemId/reorders",
  authenticatedUser,
  verifyAdmin,
  reorderController,
);
router.get(
  "/housekeeping",
  authenticatedUser,
  authorizeRoles("admin", "receptionist", "housekeeper"),
  listHousekeepingController,
);
router.patch(
  "/housekeeping/:roomId",
  authenticatedUser,
  authorizeRoles("admin", "housekeeper"),
  updateHousekeepingController,
);

export default router;
