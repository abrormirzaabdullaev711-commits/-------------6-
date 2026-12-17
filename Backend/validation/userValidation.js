const Joi = require("joi");

const objectIdSchema = Joi.string()
  .trim()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .message("Invalid MongoDB ObjectId format.");

const urlStringSchema = Joi.string().trim().min(1).max(1000);

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).optional(),
  username: Joi.string().trim().pattern(/^[a-zA-Z0-9_.-]+$/).min(2).max(50).required(),
  email: Joi.string().trim().email().max(150).required(),
  password: Joi.string().min(6).max(128).required(),
  profileImage: urlStringSchema.allow("", null),
  bio: Joi.string().trim().max(1000).allow("", null),
  role: Joi.string().valid("user", "creator", "student", "instructor", "admin", "superadmin").optional(),
});

const updateUserSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100),
  username: Joi.string().trim().pattern(/^[a-zA-Z0-9_.-]+$/).min(2).max(50),
  email: Joi.string().trim().email().max(150),
  password: Joi.string().min(6).max(128),
  profileImage: urlStringSchema.allow("", null),
  bio: Joi.string().trim().max(1000).allow("", null),
}).min(1);

const loginSchema = Joi.object({
  email: Joi.string().trim().email().required(),
  password: Joi.string().min(1).required(),
});

const idParamSchema = Joi.object({
  id: objectIdSchema.required(),
});

const searchQuerySchema = Joi.object({
  query: Joi.string().trim().min(1).max(100).required(),
});

exports.objectIdSchema = objectIdSchema;
exports.urlStringSchema = urlStringSchema;
exports.validateRegister = (data) => registerSchema.validate(data);
exports.validateLogin = (data) => loginSchema.validate(data);
exports.validateUserUpdate = (data) => updateUserSchema.validate(data);
exports.validateIdParam = (data) => idParamSchema.validate(data);
exports.validateUserSearch = (data) => searchQuerySchema.validate(data);
