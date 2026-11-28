const { User, Follow, Video, Clip, Post } = require("../models");
const { sendSafeError, escapeRegex } = require("../utils/controllerHelpers");
const {
  validateUser,
  validateUserUpdate,
  validateIdParam,
  validateUserSearch,
} = require("../validation/userValidation");

exports.createUser = async (req, res) => {
  if (req.body && (req.body.role === "admin" || req.body.role === "superadmin")) {
    return res.status(403).json({
      message: "Users cannot assign themselves an admin or superadmin role.",
    });
  }

  const { error } = validateUser(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const email = req.body.email.trim().toLowerCase();
    const username = req.body.username.trim();

    const existing = await User.findOne({
      $or: [{ email }, { username }],
    });
    if (existing) {
      return res.status(409).json({ message: "Email or username already exists." });
    }

    const allowedRoles = ["user", "creator", "student", "instructor"];
    const role = allowedRoles.includes(req.body.role) ? req.body.role : "user";

    const user = await User.create({
      name: (req.body.name || username).trim(),
      username,
      email,
      phone: req.body.phone ? req.body.phone.trim() : null,
      address: req.body.address ? req.body.address.trim() : "",
      password: req.body.password,
      profileImage: req.body.profileImage ? req.body.profileImage.trim() : null,
      bio: req.body.bio ? req.body.bio.trim() : "",
      role,
    });

    return res.status(201).json(user.toJSON());
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    return res.status(200).json(users);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.searchUsers = async (req, res) => {
  const { error } = validateUserSearch(req.query);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const regex = new RegExp(escapeRegex(req.query.query.trim()), "i");
    const users = await User.find({
      $or: [{ name: regex }, { username: regex }, { bio: regex }, { address: regex }],
    }).sort({ createdAt: -1 });
    return res.status(200).json(users);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getUserById = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const [followersCount, followingCount, videosCount, clipsCount, postsCount] =
      await Promise.all([
        Follow.countDocuments({ following: user._id }),
        Follow.countDocuments({ follower: user._id }),
        Video.countDocuments({ author: user._id }),
        Clip.countDocuments({ owner: user._id }),
        Post.countDocuments({ author: user._id }),
      ]);

    return res.status(200).json({
      ...user.toJSON(),
      followersCount,
      followingCount,
      videosCount,
      clipsCount,
      postsCount,
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.updateUser = async (req, res) => {
  const { error: paramError } = validateIdParam(req.params);
  if (paramError) {
    return res.status(400).json({ message: paramError.details[0].message });
  }

  if (req.body && (req.body.role === "admin" || req.body.role === "superadmin")) {
    return res.status(403).json({
      message: "Users are not allowed to set their role to admin or superadmin.",
    });
  }

  const { error } = validateUserUpdate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const targetId = req.params.id;
    const isAdmin = req.user.role === "admin" || req.user.role === "superadmin";
    if (req.user._id.toString() !== targetId && !isAdmin) {
      return res.status(403).json({ message: "You can only update your own profile." });
    }

    const user = await User.findById(targetId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const updates = { ...req.body };
    delete updates.role;

    if (updates.email) {
      updates.email = updates.email.trim().toLowerCase();
      const dupEmail = await User.findOne({
        email: updates.email,
        _id: { $ne: targetId },
      });
      if (dupEmail) {
        return res.status(409).json({ message: "Email is already in use." });
      }
    }

    if (updates.username) {
      updates.username = updates.username.trim();
      const dupUsername = await User.findOne({
        username: updates.username,
        _id: { $ne: targetId },
      });
      if (dupUsername) {
        return res.status(409).json({ message: "Username is already in use." });
      }
    }

    if (typeof updates.name === "string") updates.name = updates.name.trim();
    if (typeof updates.address === "string") updates.address = updates.address.trim();
    if (typeof updates.bio === "string") updates.bio = updates.bio.trim();

    user.set(updates);
    await user.save();

    const freshUser = await User.findById(targetId);
    return res.status(200).json(freshUser.toJSON());
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.deleteUser = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const targetId = req.params.id;
    const isAdmin = req.user.role === "admin" || req.user.role === "superadmin";
    if (req.user._id.toString() !== targetId && !isAdmin) {
      return res.status(403).json({ message: "You can only delete your own account." });
    }

    const user = await User.findById(targetId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    await User.deleteOne({ _id: targetId });
    return res.status(200).json({ message: "User deleted successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
