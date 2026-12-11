import apiClient from "./apiClient.js";

export const messagesService = async () => {
  const response = await apiClient.get("/api/messages");
  return response.data;
};

export const getMessagesBetweenUsersService = async (receiverId) => {
  const response = await apiClient.get(`/api/messages/${receiverId}`);
  return response.data;
};

export const sendMessageService = async (receiverId, message) => {
  const response = await apiClient.post("/api/messages", {
    receiverId,
    message,
  });
  return response.data;
};

export const markMessageReadService = async (messageId) => {
  const response = await apiClient.put(`/api/messages/${messageId}/read`);
  return response.data;
};
