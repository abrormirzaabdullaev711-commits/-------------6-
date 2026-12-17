const { Op, Sequelize } = require("sequelize");

const AUTHOR_ATTRIBUTES = [
  "id",
  "name",
  "username",
  "profileImage",
  "role",
  "xp",
  "chessRating",
  "chessWins",
  "chessLosses",
  "chessDraws",
  "badges",
];

const USER_SUMMARY_ATTRIBUTES = [
  "id",
  "name",
  "username",
  "email",
  "role",
  "profileImage",
  "bio",
  "xp",
  "streak",
  "chessRating",
  "chessWins",
  "chessLosses",
  "chessDraws",
  "badges",
  "isBanned",
  "createdAt",
  "updatedAt",
];

function escapeSqlLike(str = "") {
  return String(str).replace(/[\\%_]/g, "\\$&");
}

function lowerLike(column, term) {
  return Sequelize.where(Sequelize.fn("LOWER", Sequelize.col(column)), {
    [Op.like]: `%${String(term).trim().toLowerCase()}%`,
  });
}

function lowerEquals(column, value) {
  return Sequelize.where(
    Sequelize.fn("LOWER", Sequelize.col(column)),
    String(value).trim().toLowerCase()
  );
}

async function awardUserProgress(
  User,
  userId,
  {
    xpDelta = 0,
    chessRatingDelta = 0,
    chessResult = null,
    addBadge = null,
    transaction = null,
  } = {}
) {
  const user = await User.findByPk(userId, { transaction });
  if (!user) return null;

  if (xpDelta) {
    user.xp = Math.max(0, (user.xp || 0) + xpDelta);
  }
  if (chessRatingDelta) {
    user.chessRating = Math.max(100, (user.chessRating || 1200) + chessRatingDelta);
  }
  if (chessResult === "win") {
    user.chessWins = (user.chessWins || 0) + 1;
  } else if (chessResult === "loss") {
    user.chessLosses = (user.chessLosses || 0) + 1;
  } else if (chessResult === "draw") {
    user.chessDraws = (user.chessDraws || 0) + 1;
  }

  if (addBadge) {
    const currentBadges = Array.isArray(user.badges) ? [...user.badges] : [];
    if (!currentBadges.includes(addBadge)) {
      currentBadges.push(addBadge);
      user.badges = currentBadges;
    }
  }

  await user.save({ transaction });
  return user;
}

function sendSafeError(res, error) {
  if (error?.name === "SequelizeUniqueConstraintError") {
    const fields = (error.errors || []).map((e) => e.path).filter(Boolean);
    const label = fields.length > 0 ? fields.join(", ") : "resource";
    return res.status(409).json({ message: `Duplicate value for ${label}.` });
  }
  if (error?.name === "SequelizeValidationError") {
    const messages = (error.errors || []).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") || "Validation error" });
  }
  if (error?.name === "SequelizeForeignKeyConstraintError") {
    return res.status(400).json({ message: "Referenced resource does not exist." });
  }
  if (error?.code === 11000) {
    const fields = Object.keys(error.keyPattern || error.keyValue || {});
    const label = fields.length > 0 ? fields.join(", ") : "resource";
    return res.status(409).json({ message: `Duplicate value for ${label}.` });
  }
  const message =
    process.env.NODE_ENV === "production" ? "Internal server error" : error.message;
  return res.status(500).json({ message });
}

module.exports = {
  AUTHOR_ATTRIBUTES,
  USER_SUMMARY_ATTRIBUTES,
  escapeSqlLike,
  lowerLike,
  lowerEquals,
  awardUserProgress,
  sendSafeError,
};
