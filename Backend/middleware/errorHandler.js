exports.notFound = (req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

exports.errorHandler = (err, req, res, next) => {
  const isProd = process.env.NODE_ENV === "production";

  if (err.name === "SequelizeUniqueConstraintError") {
    const fields = (err.errors || []).map((e) => e.path).filter(Boolean);
    const fieldLabel = fields.length > 0 ? fields.join(", ") : "resource";
    return res.status(409).json({
      message: `Duplicate value for ${fieldLabel}`,
    });
  }

  if (err.name === "SequelizeValidationError" || err.name === "ValidationError") {
    const messages = Array.isArray(err.errors)
      ? err.errors.map((e) => e.message)
      : Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      message: messages.join(", ") || "Validation error",
    });
  }

  if (err.name === "SequelizeForeignKeyConstraintError") {
    return res.status(400).json({
      message: "Referenced resource does not exist.",
    });
  }

  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return res.status(401).json({
      message: err.name === "TokenExpiredError" ? "Token expired." : "Invalid token.",
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ message: "Invalid JSON payload" });
  }

  const statusCode = err.statusCode || err.status || 500;
  if (statusCode >= 500 && !isProd && process.env.NODE_ENV !== "test") {
    console.error(err);
  }

  const message =
    statusCode >= 500 && isProd ? "Internal server error" : err.message || "Internal server error";

  res.status(statusCode).json({ message });
};
