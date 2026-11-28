const { Message, Conversation, Notification } = require("../models");
const {
  validateMessage,
  validateConversationIdParam,
} = require("../validation/postValidation");
const { validateIdParam } = require("../validation/userValidation");
const { AUTHOR_SELECT, sendSafeError } = require("../utils/controllerHelpers");

exports.sendMessage = async (req, res) => {
  const { error } = validateMessage(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const conversationId = req.body.conversationId;
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found." });
    }

    const isParticipant = conversation.participants.some(
      (p) => p.toString() === req.user._id.toString()
    );
    if (!isParticipant) {
      return res.status(403).json({
        message: "Only conversation participants can send messages.",
      });
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: req.user._id,
      text: req.body.text ? req.body.text.trim() : null,
      imageUrl: req.body.imageUrl ? req.body.imageUrl.trim() : null,
      videoUrl: req.body.videoUrl ? req.body.videoUrl.trim() : null,
    });

    conversation.lastMessage = message._id;
    conversation.updatedAt = new Date();
    await conversation.save();

    const populated = await Message.findById(message._id).populate("sender", AUTHOR_SELECT);

    const otherParticipantIds = conversation.participants.filter(
      (p) => p.toString() !== req.user._id.toString()
    );

    const io = req.app.get("io");
    if (otherParticipantIds.length > 0) {
      const notifications = await Notification.insertMany(
        otherParticipantIds.map((userId) => ({
          user: userId,
          actor: req.user._id,
          type: "message",
          message: `New message from ${req.user.username}.`,
        }))
      );
      if (io) {
        notifications.forEach((notif) => {
          io.to(`user:${notif.user.toString()}`).emit("new_notification", notif);
        });
      }
    }

    if (io) {
      io.to(`conversation:${conversationId}`).emit("new_message", populated);
    }

    return res.status(201).json(populated);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getMessages = async (req, res) => {
  const { error } = validateConversationIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const conversationId = req.params.conversationId;
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found." });
    }

    const isParticipant = conversation.participants.some(
      (p) => p.toString() === req.user._id.toString()
    );
    if (!isParticipant) {
      return res.status(403).json({
        message: "Only conversation participants can read messages.",
      });
    }

    const messages = await Message.find({ conversation: conversationId })
      .populate("sender", AUTHOR_SELECT)
      .sort({ createdAt: 1 });

    return res.status(200).json(messages);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.markMessageRead = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const message = await Message.findById(req.params.id);
    if (!message) {
      return res.status(404).json({ message: "Message not found." });
    }

    const conversation = await Conversation.findById(message.conversation);
    const isParticipant =
      conversation &&
      conversation.participants.some((p) => p.toString() === req.user._id.toString());

    if (!isParticipant) {
      return res.status(403).json({
        message: "Only conversation participants can update message read status.",
      });
    }

    message.isRead = true;
    await message.save();
    return res.status(200).json(message);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.deleteMessage = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const message = await Message.findById(req.params.id);
    if (!message) {
      return res.status(404).json({ message: "Message not found." });
    }

    if (message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the message sender can delete this message." });
    }

    await Message.deleteOne({ _id: message._id });
    return res.status(200).json({ message: "Message deleted successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
