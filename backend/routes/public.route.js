import express from "express";
import {
  authenticatedUser,
  authorizeRoles,
  verifyAdmin,
} from "../middleware/authentication.js";
import {
  createBookingSelfCheckInLinkController,
  createPublicReservationController,
  confirmSelfCheckInController,
  getSelfCheckInController,
} from "../controllers/reservationController.js";
import { getRoomsType } from "../services/roomService.js";
import { idPhotoUpload } from "../middleware/uploadMiddleware.js";
import {
  approvedTestimonialsController,
  createTestimonialController,
  moderateTestimonialController,
  pendingTestimonialsController,
} from "../controllers/testimonialController.js";

const publicRouter = express.Router();
publicRouter.get("/self-check-in/:token", getSelfCheckInController);
publicRouter.post(
  "/self-check-in/:token/confirm",
  idPhotoUpload.single("idPhoto"),
  confirmSelfCheckInController,
);
publicRouter.post(
  "/admin/reservation/:bookingId/self-check-in-link",
  authenticatedUser,
  authorizeRoles("admin", "receptionist"),
  createBookingSelfCheckInLinkController,
);
publicRouter.get("/rooms", async (_req, res) => {
  const result = await getRoomsType();
  return res.status(result.status).json(result);
});
publicRouter.post(
  "/reservations",
  authenticatedUser,
  authorizeRoles("guest"),
  createPublicReservationController,
);
publicRouter.get("/testimonials/approved", approvedTestimonialsController);
publicRouter.post("/testimonials", createTestimonialController);
publicRouter.get(
  "/admin/testimonials/pending",
  authenticatedUser,
  verifyAdmin,
  pendingTestimonialsController,
);
publicRouter.patch(
  "/admin/testimonials/:id/status",
  authenticatedUser,
  verifyAdmin,
  moderateTestimonialController,
);

export default publicRouter;
