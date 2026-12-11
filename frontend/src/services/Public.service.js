import apiClient from "./apiClient.js";

export const getPublicRooms = async () => {
  const response = await apiClient.get("/api/rooms");
  return response.data;
};

export const createReservation = async ({
  roomId,
  checkIn,
  checkOut,
  guestsCount,
  notes,
}) => {
  const response = await apiClient.post("/api/reservations", {
    roomId,
    checkIn,
    checkOut,
    guestsCount,
    notes,
  });
  return response.data;
};

export const getSelfCheckInBooking = async (token) => {
  const response = await apiClient.get(
    `/api/self-check-in/${encodeURIComponent(token)}`,
  );
  return response.data;
};

export const confirmSelfCheckIn = async (token, formData) => {
  const response = await apiClient.post(
    `/api/self-check-in/${encodeURIComponent(token)}/confirm`,
    formData,
  );
  return response.data;
};

export const createBookingCheckInLink = async (bookingId) => {
  const response = await apiClient.post(
    `/api/admin/reservation/${bookingId}/self-check-in-link`,
  );
  return response.data;
};

export const submitTestimonial = async (testimonial) => {
  const response = await apiClient.post("/api/testimonials", testimonial);
  return response.data;
};

export const getApprovedTestimonials = async () => {
  const response = await apiClient.get("/api/testimonials/approved");
  return response.data;
};

export const getPendingTestimonials = async () => {
  const response = await apiClient.get("/api/admin/testimonials/pending");
  return response.data;
};

export const moderateTestimonial = async (testimonialId, status) => {
  const response = await apiClient.patch(
    `/api/admin/testimonials/${testimonialId}/status`,
    { status },
  );
  return response.data;
};
