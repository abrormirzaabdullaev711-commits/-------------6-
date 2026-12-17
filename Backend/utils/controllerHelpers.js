const AUTHOR_SELECT = "name username profileImage role xp chessRating chessStats badges";
const USER_SUMMARY_SELECT = "name username email role profileImage xp streak chessRating chessStats badges isBanned";

function sendSafeError(res, error) {
  if (error?.code === 11000) {
    const fields = Object.keys(error.keyPattern || error.keyValue || {});
    const label = fields.length > 0 ? fields.join(", ") : "resource";
    return res.status(409).json({ message: `Duplicate value for ${label}.` });
  }
  if (error?.name === "ValidationError") {
    const messages = Object.values(error.errors || {}).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") || "Validation error" });
  }
  if (error?.name === "CastError") {
    return res.status(400).json({ message: `Invalid ${error.path || "ID"} format.` });
  }
  const message =
    process.env.NODE_ENV === "production" ? "Internal server error" : error.message;
  return res.status(500).json({ message });
}

function escapeRegex(str = "") {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

module.exports = {
  AUTHOR_SELECT,
  USER_SUMMARY_SELECT,
  sendSafeError,
  escapeRegex,
};
