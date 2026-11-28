const { User } = require("../models");
const { signToken } = require("../utils/jwt");
const { sendSafeError } = require("../utils/controllerHelpers");
const { validateRegister, validateLogin } = require("../validation/userValidation");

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
      $or: [{ email }, { username }],
    });

    if (existing) {
      const field = existing.email === email ? "Email" : "Username";
      return res.status(409).json({ message: `${field} is already in use.` });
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

    const token = signToken(user);
    return res.status(201).json({
      message: "Registration successful",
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
    const user = await User.findOne({ email }).select("+password");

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
