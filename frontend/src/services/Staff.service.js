import apiClient from "./apiClient.js";

export const getStaff = async () => {
  const response = await apiClient.get("/api/admin/staff");
  return response.data;
};

export const createStaff = async (staffData) => {
  const response = await apiClient.post("/api/admin/staff", staffData);
  return response.data;
};

export const updateStaff = async (staffId, staffData) => {
  const response = await apiClient.put(
    `/api/admin/staff/${staffId}`,
    staffData,
  );
  return response.data;
};

export const setStaffActive = async (staffId, isActive) => {
  const response = await apiClient.patch(`/api/admin/staff/${staffId}/status`, {
    isActive,
  });
  return response.data;
};

export const deactivateStaff = async (staffId) => {
  const response = await apiClient.delete(`/api/admin/staff/${staffId}`);
  return response.data;
};
