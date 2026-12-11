import apiClient from "./apiClient.js";

export const addGuest = async (formData) => {
  try {
    const response = await apiClient.post(
      "/api/admin/reservation/add-guest",
      formData,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getGuest = async () => {
  try {
    const response = await apiClient.get(
      "/api/admin/reservation/get-guest-info",
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateBooking = async (bookingId, bookingData) => {
  try {
    const response = await apiClient.put(
      `/api/admin/reservation/${bookingId}`,
      bookingData,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateBookingStatus = async (bookingId, bookingStatus) => {
  try {
    const response = await apiClient.patch(
      `/api/admin/reservation/${bookingId}/status`,
      { bookingStatus },
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const cancelBooking = async (bookingId, cancellationReason) => {
  const response = await apiClient.put(
    `/api/admin/reservation/${bookingId}/cancel`,
    { cancellationReason },
  );
  return response.data;
};
