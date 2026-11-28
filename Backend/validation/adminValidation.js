const Joi = require("joi");
const { objectIdSchema } = require("./userValidation");

const createReportSchema = Joi.object({
  targetType: Joi.string().valid("user", "video", "clip", "post", "comment").required(),
  targetId: objectIdSchema.required(),
  reason: Joi.string().trim().min(3).max(255).required(),
  description: Joi.string().trim().max(2000).allow("", null),
});

const updateReportSchema = Joi.object({
  status: Joi.string().valid("pending", "reviewed", "resolved", "dismissed").required(),
  moderatorNote: Joi.string().trim().max(2000).allow("", null),
});

const banUserSchema = Joi.object({
  isBanned: Joi.boolean().required(),
  banReason: Joi.string().trim().max(500).allow("", null),
});

const updateUserRoleSchema = Joi.object({
  role: Joi.string()
    .valid("user", "creator", "student", "instructor", "admin", "superadmin")
    .required(),
});

const deleteContentParamSchema = Joi.object({
  targetType: Joi.string().valid("video", "clip", "post", "comment").required(),
  id: objectIdSchema.required(),
});

exports.validateCreateReport = (data) => createReportSchema.validate(data);
exports.validateUpdateReport = (data) => updateReportSchema.validate(data);
exports.validateBanUser = (data) => banUserSchema.validate(data);
exports.validateUpdateUserRole = (data) => updateUserRoleSchema.validate(data);
exports.validateDeleteContentParam = (data) => deleteContentParamSchema.validate(data);
