import {
  getConversationsService,
  getMessagesBetweenUsersService,
  markMessageReadService,
  sendMessageService,
} from "../services/messageService.js";

const sendMessageError = (res, error, operation) => {
  console.error(`${operation}:`, error);
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : `${operation} failed.`,
  });
};


export const getConversationsController = async (req, res) => {
  try {
    const currentUserId = Number(req.user?.id);
    if (!currentUserId) {
      return res
        .status(401)
        .json({ success: false, message: "Authentication required." });
    }

    const conversations = await getConversationsService(currentUserId);
    return res.status(200).json({ success: true, data: conversations });
  } catch (error) {
    return sendMessageError(res, error, "Loading conversations");
  }
};

export const getMessagesController = async (req, res) => {
  try {
    const currentUserId = Number(req.user?.id);
    const otherUserId = Number(req.params.receiverId);

    if (!currentUserId || !Number.isInteger(otherUserId) || otherUserId <= 0) {
      return res
        .status(400)
        .json({
          success: false,
          message: "A valid conversation user is required.",
        });
    }

    const messages = await getMessagesBetweenUsersService(
      currentUserId,
      otherUserId,
    );
    return res.status(200).json({ success: true, data: messages });
  } catch (error) {
    return sendMessageError(res, error, "Loading messages");
  }
};

export const sendMessageController = async (req, res) => {
  try {
    const senderId = Number(req.user?.id);
    const receiverId = Number(req.body?.receiverId);
    const message =
      typeof req.body?.message === "string" ? req.body.message.trim() : "";

    if (
      !senderId ||
      !Number.isInteger(receiverId) ||
      receiverId <= 0 ||
      !message
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message: "A recipient and non-empty message are required.",
        });
    }
    if (message.length > 5000) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Messages must be 5,000 characters or fewer.",
        });
    }

    const newMessage = await sendMessageService(senderId, receiverId, message);
    return res.status(201).json({ success: true, data: newMessage });
  } catch (error) {
    return sendMessageError(res, error, "Sending message");
  }
};

export const markMessageReadController = async (req, res) => {
  try {
    const currentUserId = Number(req.user?.id);
    const messageId = Number(req.params.id);
    if (!currentUserId || !Number.isInteger(messageId) || messageId <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "A valid message ID is required." });
    }
    const result = await markMessageReadService(messageId, currentUserId);
    return res.status(200).json(result);
  } catch (error) {
    return sendMessageError(res, error, "Marking message read");
  }
};
