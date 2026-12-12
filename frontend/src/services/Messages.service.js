import apiClient from "./apiClient.js";

const getResponseData = (response) => {
  if (!response?.success) {
    throw new Error(response?.message || "The messages request failed.");
  }
  return response.data;
};

export const messagesService = async () => {
  const response = await apiClient.get("/api/messages");
  return getResponseData(response.data);
};

export const getMessagesBetweenUsersService = async (receiverId) => {
  const response = await apiClient.get(`/api/messages/${receiverId}`);
  return getResponseData(response.data);
};

export const sendMessageService = async (receiverId, message) => {
  const response = await apiClient.post("/api/messages", {
    receiverId,
    message,
  });
  return getResponseData(response.data);
};

export const markMessageReadService = async (messageId) => {
  const response = await apiClient.put(`/api/messages/${messageId}/read`);
  return response.data;
};
