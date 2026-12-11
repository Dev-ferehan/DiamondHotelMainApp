import apiClient from "./apiClient.js";

export const getDashboardAnalytics = async () => {
  const response = await apiClient.get("/api/admin/dashboard/analytics");
  return response.data;
};

export const getInventoryItems = async () => {
  const response = await apiClient.get("/api/admin/inventory");
  return response.data;
};

export const saveInventoryItem = async (itemId, itemData) => {
  const response =
    itemId ?
      await apiClient.put(`/api/admin/inventory/${itemId}`, itemData)
    : await apiClient.post("/api/admin/inventory", itemData);
  return response.data;
};

export const deleteInventoryItem = async (itemId) => {
  const response = await apiClient.delete(`/api/admin/inventory/${itemId}`);
  return response.data;
};

export const requestInventoryReorder = async (itemId, requestedQuantity) => {
  const response = await apiClient.post(
    `/api/admin/inventory/${itemId}/reorders`,
    { requestedQuantity },
  );
  return response.data;
};

export const getHousekeepingRooms = async () => {
  const response = await apiClient.get("/api/admin/housekeeping");
  return response.data;
};

export const updateHousekeepingRoom = async (roomId, roomData) => {
  const response = await apiClient.patch(
    `/api/admin/housekeeping/${roomId}`,
    roomData,
  );
  return response.data;
};
