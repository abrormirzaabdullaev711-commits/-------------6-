const { Follow, User, Notification } = require("../models");
const { validateUserIdParam } = require("../validation/userValidation");
const { sendSafeError } = require("../utils/controllerHelpers");

const USER_PUBLIC_SELECT = "name username profileImage bio role";

exports.followUser = async (req, res) => {
  const { error } = validateUserIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const followingId = req.params.userId;
    const followerId = req.user._id.toString();

    if (followerId === followingId) {
      return res.status(400).json({ message: "Users cannot follow themselves." });
    }

    const targetUser = await User.findById(followingId);
    if (!targetUser) {
      return res.status(404).json({ message: "User to follow was not found." });
    }

    const existing = await Follow.findOne({
      follower: followerId,
      following: followingId,
    });
    if (existing) {
      return res.status(409).json({ message: "You are already following this user." });
    }

    const follow = await Follow.create({
      follower: followerId,
      following: followingId,
    });

    await Promise.all([
      User.findByIdAndUpdate(followerId, { $addToSet: { following: followingId } }),
      User.findByIdAndUpdate(followingId, { $addToSet: { followers: followerId } }),
    ]);

    const notification = await Notification.create({
      user: followingId,
      actor: req.user._id,
      type: "follow",
      message: `${req.user.username} started following you.`,
    });

    const io = req.app.get("io");
    if (io) {
      io.to(`user:${followingId}`).emit("new_notification", notification);
    }

    return res.status(201).json(follow);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.unfollowUser = async (req, res) => {
  const { error } = validateUserIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const followingId = req.params.userId;
    const followerId = req.user._id.toString();

    const deleted = await Follow.findOneAndDelete({
      follower: followerId,
      following: followingId,
    });

    if (!deleted) {
      return res.status(404).json({ message: "Follow relationship not found." });
    }

    await Promise.all([
      User.findByIdAndUpdate(followerId, { $pull: { following: followingId } }),
      User.findByIdAndUpdate(followingId, { $pull: { followers: followerId } }),
    ]);

    return res.status(200).json({ message: "Unfollowed user successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getFollowers = async (req, res) => {
  const { error } = validateUserIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const userId = req.params.userId;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const records = await Follow.find({ following: userId })
      .populate("follower", USER_PUBLIC_SELECT)
      .sort({ createdAt: -1 });

    return res.status(200).json(records.map((r) => r.follower).filter(Boolean));
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getFollowing = async (req, res) => {
  const { error } = validateUserIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const userId = req.params.userId;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const records = await Follow.find({ follower: userId })
      .populate("following", USER_PUBLIC_SELECT)
      .sort({ createdAt: -1 });

    return res.status(200).json(records.map((r) => r.following).filter(Boolean));
  } catch (err) {
    return sendSafeError(res, err);
  }
};
