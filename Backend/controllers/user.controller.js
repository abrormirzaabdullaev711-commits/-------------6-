const { Op } = require("sequelize");
const { User, Video, Clip } = require("../models");
const { signToken } = require("../utils/jwt");
const {
  sendSafeError,
  lowerLike,
  USER_SUMMARY_ATTRIBUTES,
} = require("../utils/controllerHelpers");
const {
  validateRegister,
  validateLogin,
  validateUserUpdate,
  validateIdParam,
  validateUserSearch,
} = require("../validation/userValidation");

exports.register = async (req, res) => {
  if (req.body && (req.body.role === "admin" || req.body.role === "superadmin")) {
    return res.status(403).json({
      message: "Users cannot register with an admin or superadmin role.",
    });
  }

  const { error } = validateRegister(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const email = req.body.email.trim().toLowerCase();
    const username = req.body.username.trim();

    const existing = await User.findOne({
      where: {
        [Op.or]: [{ email }, { username }],
      },
    });
    if (existing) {
      const field = existing.email === email ? "Email" : "Username";
      return res.status(409).json({ message: `${field} is already in use.` });
    }

    const allowedRoles = ["user", "creator", "student", "instructor"];
    const role = allowedRoles.includes(req.body.role) ? req.body.role : "student";

    const user = await User.create({
      name: (req.body.name || username).trim(),
      username,
      email,
      password: req.body.password,
      profileImage: req.body.profileImage ? req.body.profileImage.trim() : null,
      bio: req.body.bio ? req.body.bio.trim() : "",
      role,
      xp: 25,
      badges: ["Playful Pioneer"],
    });

    const token = signToken(user);
    return res.status(201).json({
      message: "Welcome to PlayfulEdu!",
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.login = async (req, res) => {
  const { error } = validateLogin(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const email = req.body.email.trim().toLowerCase();
    const user = await User.scope("withPassword").findOne({ where: { email } });

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password." });
    }
    if (user.isBanned) {
      return res.status(403).json({
        message: user.banReason
          ? `Your account is suspended: ${user.banReason}`
          : "Your account has been suspended.",
      });
    }

    const isMatch = await user.comparePassword(req.body.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = signToken(user);
    return res.status(200).json({
      message: "Login successful",
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getMe = async (req, res) => {
  return res.status(200).json({ user: req.user.toJSON() });
};

exports.getUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: USER_SUMMARY_ATTRIBUTES,
      order: [
        ["xp", "DESC"],
        ["createdAt", "DESC"],
      ],
    });
    return res.status(200).json({ users });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getLeaderboard = async (req, res) => {
  try {
    const order =
      req.query.sort === "chess"
        ? [
            ["chessRating", "DESC"],
            ["xp", "DESC"],
          ]
        : [
            ["xp", "DESC"],
            ["chessRating", "DESC"],
          ];
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const leaders = await User.findAll({
      where: { isBanned: false },
      attributes: USER_SUMMARY_ATTRIBUTES,
      order,
      limit,
    });
    return res.status(200).json({ leaders });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.searchUsers = async (req, res) => {
  const { error, value } = validateUserSearch(req.query);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const users = await User.findAll({
      where: {
        [Op.or]: [
          lowerLike("User.name", value.query),
          lowerLike("User.username", value.query),
          lowerLike("User.bio", value.query),
        ],
      },
      attributes: USER_SUMMARY_ATTRIBUTES,
    });

    return res.status(200).json({ users });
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
    const user = await User.findByPk(req.params.id, {
      attributes: USER_SUMMARY_ATTRIBUTES,
    });
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const [videosCount, clipsCount] = await Promise.all([
      Video.count({ where: { authorId: user.id } }),
      Clip.count({ where: { ownerId: user.id } }),
    ]);

    return res.status(200).json({
      user: {
        ...user.toJSON(),
        videosCount,
        clipsCount,
      },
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

  const { error } = validateUserUpdate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const isOwner = String(req.user.id) === String(req.params.id);
    const isAdmin = req.user.role === "admin" || req.user.role === "superadmin";
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "You can only update your own profile." });
    }

    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    if (req.body.email) {
      const normalized = req.body.email.trim().toLowerCase();
      const dup = await User.findOne({
        where: { email: normalized, id: { [Op.ne]: user.id } },
      });
      if (dup) return res.status(409).json({ message: "Email is already in use." });
    }

    if (req.body.username) {
      const dupUser = await User.findOne({
        where: { username: req.body.username.trim(), id: { [Op.ne]: user.id } },
      });
      if (dupUser) return res.status(409).json({ message: "Username is already in use." });
    }

    const allowedFields = ["name", "username", "email", "password", "profileImage", "bio"];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        user[field] = req.body[field];
      }
    }
    await user.save();

    return res.status(200).json({ user: user.toJSON() });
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
    const isOwner = String(req.user.id) === String(req.params.id);
    const isAdmin = req.user.role === "admin" || req.user.role === "superadmin";
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Forbidden: cannot delete another user." });
    }

    const deletedCount = await User.destroy({ where: { id: req.params.id } });
    if (!deletedCount) {
      return res.status(404).json({ message: "User not found." });
    }
    return res.status(200).json({ message: "User deleted successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
