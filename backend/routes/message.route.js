import express from "express";
import {
  authenticatedUser,
  authorizeRoles,
} from "../middleware/authentication.js";
import {
  getConversationsController,
  getMessagesController,
  markMessageReadController,
  sendMessageController,
} from "../controllers/messageController.js";

const messageRouter = express.Router();
const staffOnly = authorizeRoles("admin", "receptionist", "housekeeper");

messageRouter.get(
  "/messages",
  authenticatedUser,
  staffOnly,
  getConversationsController,
);
messageRouter.get(
  "/messages/:receiverId",
  authenticatedUser,
  staffOnly,
  getMessagesController,
);
messageRouter.post(
  "/messages",
  authenticatedUser,
  staffOnly,
  sendMessageController,
);
messageRouter.put(
  "/messages/:id/read",
  authenticatedUser,
  staffOnly,
  markMessageReadController,
);

export default messageRouter;
