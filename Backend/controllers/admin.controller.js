const {
  User,
  Video,
  Clip,
  Post,
  Comment,
  Message,
  Conversation,
  Game,
  Report,
  Notification,
} = require("../models");
const {
  validateCreateReport,
  validateUpdateReport,
  validateBanUser,
  validateUpdateUserRole,
  validateDeleteContentParam,
} = require("../validation/adminValidation");
const { validateIdParam } = require("../validation/userValidation");
const { USER_SUMMARY_SELECT, sendSafeError, escapeRegex } = require("../utils/controllerHelpers");

exports.getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      bannedUsers,
      totalVideos,
      totalReels,
      totalClips,
      totalPosts,
      totalComments,
      totalGames,
      totalConversations,
      totalMessages,
      pendingReports,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isBanned: true }),
      Video.countDocuments({ type: "video" }),
      Video.countDocuments({ type: "reel" }),
      Clip.countDocuments(),
      Post.countDocuments(),
      Comment.countDocuments(),
      Game.countDocuments(),
      Conversation.countDocuments(),
      Message.countDocuments(),
      Report.countDocuments({ status: "pending" }),
    ]);

    return res.status(200).json({
      stats: {
        totalUsers,
        bannedUsers,
        totalVideos,
        totalReels,
        totalClips,
        totalPosts,
        totalComments,
        totalGames,
        totalConversations,
        totalMessages,
        pendingReports,
      },
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.search && req.query.search.trim()) {
      const regex = new RegExp(escapeRegex(req.query.search.trim()), "i");
      filter.$or = [{ name: regex }, { username: regex }, { email: regex }];
    }

    if (req.query.role) {
      filter.role = req.query.role;
    }

    if (req.query.isBanned === "true" || req.query.isBanned === "false") {
      filter.isBanned = req.query.isBanned === "true";
    }

    const [total, users] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ]);

    return res.status(200).json({
      users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.banUser = async (req, res) => {
  const { error: paramError } = validateIdParam(req.params);
  if (paramError) {
    return res.status(400).json({ message: paramError.details[0].message });
  }

  const { error } = validateBanUser(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const targetId = req.params.id;
    if (targetId === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot ban or unban your own account." });
    }

    const targetUser = await User.findById(targetId);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found." });
    }

    if (targetUser.role === "superadmin") {
      return res.status(403).json({ message: "Superadmin accounts cannot be banned." });
    }

    if (targetUser.role === "admin" && req.user.role !== "superadmin") {
      return res.status(403).json({ message: "Only a superadmin can ban an admin." });
    }

    const isBanned = Boolean(req.body.isBanned);
    targetUser.isBanned = isBanned;
    targetUser.banReason = isBanned
      ? req.body.banReason || "Violated community guidelines"
      : null;
    await targetUser.save();

    return res.status(200).json({
      message: isBanned ? "User has been banned." : "User has been unbanned.",
      user: targetUser.toJSON(),
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.updateUserRole = async (req, res) => {
  const { error: paramError } = validateIdParam(req.params);
  if (paramError) {
    return res.status(400).json({ message: paramError.details[0].message });
  }

  const { error } = validateUpdateUserRole(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const targetId = req.params.id;
    if (targetId === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot change your own role." });
    }

    const targetUser = await User.findById(targetId);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found." });
    }

    if (req.user.role !== "superadmin") {
      return res.status(403).json({ message: "Only superadmins can change user roles." });
    }

    targetUser.role = req.body.role;
    await targetUser.save();

    await Notification.create({
      user: targetUser._id,
      actor: req.user._id,
      type: "system",
      message: `Your account role has been updated to ${req.body.role}.`,
    });

    return res.status(200).json({
      message: "User role updated successfully.",
      user: targetUser.toJSON(),
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.deleteContent = async (req, res) => {
  const { error } = validateDeleteContentParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const { targetType, id } = req.params;
    const modelMap = {
      video: { Model: Video, ownerField: "author" },
      clip: { Model: Clip, ownerField: "owner" },
      post: { Model: Post, ownerField: "author" },
      comment: { Model: Comment, ownerField: "user" },
    };

    const { Model, ownerField } = modelMap[targetType];
    const record = await Model.findById(id);
    if (!record) {
      return res.status(404).json({ message: `${targetType} not found.` });
    }

    const ownerId = record[ownerField];
    await Model.deleteOne({ _id: record._id });

    if (ownerId && ownerId.toString() !== req.user._id.toString()) {
      await Notification.create({
        user: ownerId,
        actor: req.user._id,
        type: "moderation",
        message: `Your ${targetType} was removed by a moderator.`,
      });
    }

    return res.status(200).json({
      message: `${targetType} deleted by moderator.`,
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.createReport = async (req, res) => {
  const { error } = validateCreateReport(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const { targetType, targetId, reason, description } = req.body;
    const modelMap = {
      user: User,
      video: Video,
      clip: Clip,
      post: Post,
      comment: Comment,
    };

    const targetRecord = await modelMap[targetType].findById(targetId);
    if (!targetRecord) {
      return res.status(404).json({ message: `Target ${targetType} not found.` });
    }

    const report = await Report.create({
      reporter: req.user._id,
      targetType,
      targetId,
      reason: reason.trim(),
      description: description || null,
    });

    return res.status(201).json(report);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getReports = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.targetType) filter.targetType = req.query.targetType;

    const reports = await Report.find(filter)
      .populate("reporter", USER_SUMMARY_SELECT)
      .populate("reviewedBy", USER_SUMMARY_SELECT)
      .sort({ createdAt: -1 });

    return res.status(200).json(reports);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.reviewReport = async (req, res) => {
  const { error: paramError } = validateIdParam(req.params);
  if (paramError) {
    return res.status(400).json({ message: paramError.details[0].message });
  }

  const { error } = validateUpdateReport(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: "Report not found." });
    }

    report.status = req.body.status;
    report.moderatorNote = req.body.moderatorNote || report.moderatorNote;
    report.reviewedBy = req.user._id;
    await report.save();

    const updated = await Report.findById(report._id)
      .populate("reporter", USER_SUMMARY_SELECT)
      .populate("reviewedBy", USER_SUMMARY_SELECT);

    return res.status(200).json(updated);
  } catch (err) {
    return sendSafeError(res, err);
  }
};
