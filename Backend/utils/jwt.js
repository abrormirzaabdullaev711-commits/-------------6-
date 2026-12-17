const jwt = require("jsonwebtoken");

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET environment variable must be set in production.");
  }
  return secret || "playfuledu_dev_jwt_secret_change_in_production";
}

function getJwtExpiresIn() {
  return process.env.JWT_EXPIRES_IN || "7d";
}

function signToken(user) {
  const userId = user._id ? user._id.toString() : String(user.id);
  return jwt.sign(
    {
      id: userId,
      role: user.role,
    },
    getJwtSecret(),
    {
      expiresIn: getJwtExpiresIn(),
    }
  );
}

function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

module.exports = {
  getJwtSecret,
  getJwtExpiresIn,
  signToken,
  verifyToken,
};
