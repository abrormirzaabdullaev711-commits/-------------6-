const { Notification } = require("../models");
const { validateIdParam } = require("../validation/userValidation");
const { AUTHOR_SELECT, sendSafeError } = require("../utils/controllerHelpers");

exports.getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user._id })
      .populate("actor", AUTHOR_SELECT)
      .sort({ createdAt: -1 });

    return res.status(200).json(notifications);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.markNotificationRead = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ message: "Notification not found." });
    }

    if (notification.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only update your own notifications." });
    }

    notification.isRead = true;
    await notification.save();
    return res.status(200).json(notification);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.deleteNotification = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ message: "Notification not found." });
    }

    if (notification.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only delete your own notifications." });
    }

    await Notification.deleteOne({ _id: notification._id });
    return res.status(200).json({ message: "Notification deleted successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.markAllNotificationsRead = async (req, res) => {
  try {
    const result = await Notification.updateMany(
      { user: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );

    return res.status(200).json({
      message: "All notifications marked as read.",
      updatedCount: result.modifiedCount ?? 0,
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getUnreadCount = async (req, res) => {
  try {
    const unreadCount = await Notification.countDocuments({
      user: req.user._id,
      isRead: false,
    });
    return res.status(200).json({ unreadCount });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
