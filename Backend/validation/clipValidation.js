const Joi = require("joi");
const { objectIdSchema, urlStringSchema } = require("./userValidation");

const createClipSchema = Joi.object({
  videoUrl: urlStringSchema.required(),
  thumbnail: urlStringSchema.allow("", null),
  caption: Joi.string().trim().min(1).max(2200).required(),
  duration: Joi.number().integer().min(1).max(300).allow(null),
  category: Joi.string().trim().max(80).allow("", null),
  tags: Joi.array().items(Joi.string().trim().max(50)).max(20),
});

const updateClipSchema = Joi.object({
  videoUrl: urlStringSchema,
  thumbnail: urlStringSchema.allow("", null),
  caption: Joi.string().trim().min(1).max(2200),
  duration: Joi.number().integer().min(1).max(300).allow(null),
  category: Joi.string().trim().max(80).allow("", null),
  tags: Joi.array().items(Joi.string().trim().max(50)).max(20),
}).min(1);

const clipQuerySchema = Joi.object({
  search: Joi.string().trim().max(200).allow(""),
  query: Joi.string().trim().max(200).allow(""),
  category: Joi.string().trim().max(80).allow(""),
  owner: objectIdSchema,
  sort: Joi.string().valid("newest", "views", "likes").default("newest"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
});

exports.validateClipCreate = (data) => createClipSchema.validate(data);
exports.validateClipUpdate = (data) => updateClipSchema.validate(data);
exports.validateClipQuery = (data) => clipQuerySchema.validate(data);
