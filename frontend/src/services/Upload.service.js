import apiClient from "./apiClient.js";

export const uploadImagesService = async (formData, endpoint) => {
  try {
    const response = await apiClient.post(endpoint, formData);
    if (!response.data?.success) {
      throw new Error(response.data?.message || "Image upload failed");
    }
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message || error.message || "Image upload failed",
    );
  }
};
