import {
  addGuestService,
  getGuestService,
  updateBookingService,
  updateBookingStatusService,
  cancelBookingService,
  createPublicReservationService,
  createBookingSelfCheckInLink,
  getSelfCheckInBooking,
  completeSelfCheckIn,
} from "../services/reservationService.js";
import { unlink } from "node:fs/promises";

export const createBookingSelfCheckInLinkController = async (req, res) => {
  try {
    return res
      .status(200)
      .json(await createBookingSelfCheckInLink(req.params.bookingId));
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.statusCode ? error.message : "Unable to create check-in QR.",
    });
  }
};

export const getSelfCheckInController = async (req, res) => {
  try {
    return res.status(200).json(await getSelfCheckInBooking(req.params.token));
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.statusCode ? error.message : "Unable to load booking details.",
    });
  }
};

export const confirmSelfCheckInController = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Upload a clear photo of your ID or passport to continue.",
    });
  }
  try {
    return res
      .status(200)
      .json(await completeSelfCheckIn(req.params.token, req.file.path));
  } catch (error) {
    await unlink(req.file.path).catch(() => {});
    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.statusCode ? error.message : "Unable to complete check-in.",
    });
  }
};

export const createPublicReservationController = async (req, res) => {






  try {
    const result = await createPublicReservationService(req.user.id, req.body);
    return res.status(201).json(result);
  } catch (error) {
    console.error("Failed to create reservation:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.statusCode || process.env.NODE_ENV === "development" ?
          error.message
        : "Unable to create reservation.",
    });
  }
};

export const addGuestController = async (req, res) => {
  try {
    const result = await addGuestService(req.body);
    return res.status(201).json(result);
  } catch (error) {
    console.error("Failed to create guest booking:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.statusCode ? error.message : "Unable to create guest booking.",
    });
  }
};

export const getGuestController = async (_req, res) => {
  try {
    const guests = await getGuestService();
    return res.status(200).json(guests);
  } catch (error) {
    console.error("Failed to retrieve guest bookings:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve guest bookings.",
    });
  }
};

export const updateBookingController = async (req, res) => {
  try {
    const result = await updateBookingService(req.params.bookingId, req.body);
    return res.status(200).json(result);
  } catch (error) {
    console.error("Failed to update booking:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Unable to update booking.",
    });
  }
};

export const updateBookingStatusController = async (req, res) => {
  try {
    const requestedStatus = req.body?.bookingStatus;
    if (
      req.user?.role === "receptionist" &&
      !["Checked In", "Checked Out"].includes(requestedStatus)
    ) {
      return res.status(403).json({
        success: false,
        message: "Receptionists may only check guests in or out.",
      });
    }
    const result = await updateBookingStatusService(
      req.params.bookingId,
      requestedStatus,
    );
    return res.status(200).json(result);
  } catch (error) {
    console.error("Failed to update booking status:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.statusCode ? error.message : "Unable to update booking status.",
    });
  }
};

export const cancelBookingController = async (req, res) => {
  try {
    const result = await cancelBookingService(
      req.params.bookingId,
      req.body?.cancellationReason || req.body?.cancellation_reason,
    );
    return res.status(200).json(result);
  } catch (error) {
    console.error("Failed to cancel booking:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Unable to cancel booking.",
    });
  }
};
