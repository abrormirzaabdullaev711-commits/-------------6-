const Joi = require("joi");
const { objectIdSchema, httpUrlSchema } = require("./userValidation");

const createClipSchema = Joi.object({
  videoUrl: httpUrlSchema.required(),
  thumbnail: httpUrlSchema.allow("", null),
  caption: Joi.string().trim().min(1).max(2200).required(),
  duration: Joi.number().integer().min(1).max(300).allow(null),
  category: Joi.string().trim().max(80).allow("", null),
  tags: Joi.array().items(Joi.string().trim().max(50)).max(20).optional(),
});

const updateClipSchema = Joi.object({
  videoUrl: httpUrlSchema,
  thumbnail: httpUrlSchema.allow("", null),
  caption: Joi.string().trim().min(1).max(2200),
  duration: Joi.number().integer().min(1).max(300).allow(null),
  category: Joi.string().trim().max(80).allow("", null),
  tags: Joi.array().items(Joi.string().trim().max(50)).max(20),
}).min(1);

const clipQuerySchema = Joi.object({
  search: Joi.string().trim().max(200).allow(""),
  category: Joi.string().trim().max(80).allow(""),
  owner: objectIdSchema,
  sort: Joi.string().valid("newest", "views", "likes").default("newest"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
});

const clipCommentSchema = Joi.object({
  text: Joi.string().trim().min(1).max(2000).required(),
});

exports.validateClip = (data) => createClipSchema.validate(data);
exports.validateClipUpdate = (data) => updateClipSchema.validate(data);
exports.validateClipQuery = (data) => clipQuerySchema.validate(data);
exports.validateClipComment = (data) => clipCommentSchema.validate(data);
