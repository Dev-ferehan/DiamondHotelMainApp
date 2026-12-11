import express from "express";
import {
  addGuestController,
  getGuestController,
  updateBookingController,
  updateBookingStatusController,
  cancelBookingController,
} from "../controllers/reservationController.js";
import {
  authenticatedUser,
  authorizeRoles,
  verifyAdmin,
} from "../middleware/authentication.js";
const ReservationRouter = express.Router();
const reservationStaff = authorizeRoles("admin", "receptionist");
ReservationRouter.post(
  "/reservation/add-guest",
  authenticatedUser,
  reservationStaff,
  addGuestController,
);
ReservationRouter.get(
  "/reservation/get-guest-info",
  authenticatedUser,
  reservationStaff,
  getGuestController,
);
ReservationRouter.put(
  "/reservation/:bookingId",
  authenticatedUser,
  verifyAdmin,
  updateBookingController,
);
ReservationRouter.patch(
  "/reservation/:bookingId/status",
  authenticatedUser,
  reservationStaff,
  updateBookingStatusController,
);
ReservationRouter.put(
  "/reservation/:bookingId/cancel",
  authenticatedUser,
  verifyAdmin,
  cancelBookingController,
);

export default ReservationRouter;
