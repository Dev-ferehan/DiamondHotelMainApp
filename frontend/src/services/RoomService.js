import apiClient from "./apiClient.js";

export const addRoomService = async (roomData) => {
  try {
    const response = await apiClient.post("/api/admin/add-room", roomData);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getRoomTypeService = async () => {
  try {
    const response = await apiClient.get("/api/admin/get-rooms-type");
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const editRoomService = async (roomId, roomData) => {
  try {
    const response = await apiClient.put(
      `/api/admin/edit-room/${roomId}`,
      roomData,
    );
    if (response.data?.success === false) {
      throw new Error(response.data.message || "Failed to update room");
    }
    return response.data;
  } catch (error) {
    throw error;
  }
};
