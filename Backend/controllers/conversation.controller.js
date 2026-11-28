const { Conversation, Message, User } = require("../models");
const { validateConversation } = require("../validation/postValidation");
const { validateIdParam } = require("../validation/userValidation");
const { AUTHOR_SELECT, sendSafeError } = require("../utils/controllerHelpers");

exports.createConversation = async (req, res) => {
  const { error } = validateConversation(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const rawIds = [];
    if (req.body.recipientId) rawIds.push(String(req.body.recipientId));
    if (Array.isArray(req.body.participantIds)) {
      rawIds.push(...req.body.participantIds.map(String));
    }
    rawIds.push(req.user._id.toString());

    const participantIds = [...new Set(rawIds)];
    if (participantIds.length < 2) {
      return res.status(400).json({
        message: "A conversation requires at least two distinct participants.",
      });
    }

    const users = await User.find({ _id: { $in: participantIds } }).select("_id");
    if (users.length !== participantIds.length) {
      return res.status(404).json({ message: "One or more participant users were not found." });
    }

    // Reuse existing 1-on-1 conversation if both users already share one
    if (participantIds.length === 2) {
      const existingConv = await Conversation.findOne({
        participants: { $all: participantIds, $size: 2 },
      }).populate("participants", AUTHOR_SELECT);

      if (existingConv) {
        return res.status(200).json(existingConv);
      }
    }

    const conversation = await Conversation.create({
      participants: participantIds,
    });

    const populated = await Conversation.findById(conversation._id).populate(
      "participants",
      AUTHOR_SELECT
    );

    return res.status(201).json(populated);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    })
      .populate("participants", AUTHOR_SELECT)
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: AUTHOR_SELECT },
      })
      .sort({ updatedAt: -1 });

    const enriched = conversations.map((conv) => {
      const plain = conv.toJSON();
      plain.messages = plain.lastMessage ? [plain.lastMessage] : [];
      return plain;
    });

    return res.status(200).json(enriched);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getConversationById = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const conversationId = req.params.id;
    const conversation = await Conversation.findById(conversationId).populate(
      "participants",
      AUTHOR_SELECT
    );
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found." });
    }

    const isParticipant = conversation.participants.some(
      (p) => (p._id || p).toString() === req.user._id.toString()
    );
    if (!isParticipant) {
      return res.status(403).json({
        message: "Only conversation participants can access this conversation.",
      });
    }

    const messages = await Message.find({ conversation: conversationId })
      .populate("sender", AUTHOR_SELECT)
      .sort({ createdAt: 1 });

    const plain = conversation.toJSON();
    plain.messages = messages;
    return res.status(200).json(plain);
  } catch (err) {
    return sendSafeError(res, err);
  }
};
