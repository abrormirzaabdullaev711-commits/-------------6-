const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidId(id) {
  if (typeof id === "number") return Number.isInteger(id) && id > 0;
  return typeof id === "string" && /^\d+$/.test(id.trim()) && Number(id.trim()) > 0;
}

function isValidEmail(email) {
  return typeof email === "string" && EMAIL_REGEX.test(email.trim());
}

function isValidHttpUrl(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function validateRegisterInput(body = {}) {
  const errors = [];
  const { username, email, password } = body;

  if (typeof username !== "string" || username.trim().length < 2 || username.trim().length > 50) {
    errors.push("Username must be between 2 and 50 characters");
  }
  if (!isValidEmail(email)) {
    errors.push("Please provide a valid email address");
  }
  if (typeof password !== "string" || password.length < 6) {
    errors.push("Password must be at least 6 characters long");
  }
  return errors;
}

function validateLoginInput(body = {}) {
  const errors = [];
  const { email, password } = body;

  if (!isValidEmail(email)) {
    errors.push("Please provide a valid email address");
  }
  if (typeof password !== "string" || password.length === 0) {
    errors.push("Password is required");
  }
  return errors;
}

function validateUserUpdateInput(body = {}) {
  const errors = [];
  const { username, email, password, role } = body;

  if (role !== undefined && role === "admin") {
    errors.push("Changing role to admin is forbidden");
  }

  if (username !== undefined) {
    if (typeof username !== "string" || username.trim().length < 2 || username.trim().length > 50) {
      errors.push("Username must be between 2 and 50 characters");
    }
  }
  if (email !== undefined && !isValidEmail(email)) {
    errors.push("Please provide a valid email address");
  }
  if (password !== undefined) {
    if (typeof password !== "string" || password.length < 6) {
      errors.push("Password must be at least 6 characters long");
    }
  }

  const updatableKeys = ["username", "email", "password"];
  const hasAnyUpdatable = updatableKeys.some((key) => body[key] !== undefined);
  if (!hasAnyUpdatable && role === undefined) {
    errors.push("Provide at least one field to update (username, email, or password)");
  }

  return errors;
}

function validateVideoInput(body = {}, { isUpdate = false } = {}) {
  const errors = [];
  const { title, description, subject, videoUrl, thumbnail } = body;

  if (!isUpdate || title !== undefined) {
    if (typeof title !== "string" || title.trim().length < 2 || title.trim().length > 150) {
      errors.push("Title must be between 2 and 150 characters");
    }
  }

  if (description !== undefined) {
    if (typeof description !== "string" || description.length > 2000) {
      errors.push("Description must be a string of at most 2000 characters");
    }
  }

  if (!isUpdate || subject !== undefined) {
    if (typeof subject !== "string" || subject.trim().length < 2 || subject.trim().length > 80) {
      errors.push("Subject is required and must be between 2 and 80 characters");
    }
  }

  if (!isUpdate || videoUrl !== undefined) {
    if (!isValidHttpUrl(videoUrl)) {
      errors.push("A valid HTTP or HTTPS videoUrl is required");
    }
  }

  if (thumbnail !== undefined && thumbnail !== null && thumbnail.trim() !== "") {
    if (!isValidHttpUrl(thumbnail)) {
      errors.push("Thumbnail must be a valid HTTP or HTTPS URL");
    }
  }

  if (isUpdate) {
    const updatable = ["title", "description", "subject", "videoUrl", "thumbnail"];
    if (!updatable.some((key) => body[key] !== undefined)) {
      errors.push("Provide at least one field to update");
    }
  }

  return errors;
}

module.exports = {
  isValidId,
  isValidObjectId: isValidId,
  isValidEmail,
  isValidHttpUrl,
  validateRegisterInput,
  validateLoginInput,
  validateUserUpdateInput,
  validateVideoInput,
};
