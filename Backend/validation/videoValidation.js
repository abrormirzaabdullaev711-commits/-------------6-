const Joi = require("joi");
const { objectIdSchema, urlStringSchema } = require("./userValidation");

const createVideoSchema = Joi.object({
  title: Joi.string().trim().min(2).max(200).required(),
  description: Joi.string().trim().max(5000).allow("", null),
  videoUrl: urlStringSchema.required(),
  thumbnail: urlStringSchema.allow("", null),
  subject: Joi.string().trim().max(100).allow("", null),
  category: Joi.string().trim().max(100).allow("", null),
  level: Joi.string().valid("Beginner", "Intermediate", "Advanced").default("Beginner"),
  duration: Joi.number().integer().min(1).max(36000).allow(null),
});

const updateVideoSchema = Joi.object({
  title: Joi.string().trim().min(2).max(200),
  description: Joi.string().trim().max(5000).allow("", null),
  videoUrl: urlStringSchema,
  thumbnail: urlStringSchema.allow("", null),
  subject: Joi.string().trim().max(100).allow("", null),
  category: Joi.string().trim().max(100).allow("", null),
  level: Joi.string().valid("Beginner", "Intermediate", "Advanced"),
  duration: Joi.number().integer().min(1).max(36000).allow(null),
}).min(1);

const videoQuerySchema = Joi.object({
  search: Joi.string().trim().max(200).allow(""),
  query: Joi.string().trim().max(200).allow(""),
  subject: Joi.string().trim().max(100).allow(""),
  category: Joi.string().trim().max(100).allow(""),
  level: Joi.string().valid("Beginner", "Intermediate", "Advanced", "All").allow(""),
  author: objectIdSchema,
  sort: Joi.string().valid("newest", "views", "likes").default("newest"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(9),
});

exports.validateVideoCreate = (data) => createVideoSchema.validate(data);
exports.validateVideoUpdate = (data) => updateVideoSchema.validate(data);
exports.validateVideoQuery = (data) => videoQuerySchema.validate(data);
