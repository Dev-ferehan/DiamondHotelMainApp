import apiClient from "./apiClient.js";

export const registerCustomer = async (formData) => {
  console.log("Registering customer with data:", formData); // Debugging line
  const response = await apiClient.post("/api/register", formData);
  return response.data;
};
