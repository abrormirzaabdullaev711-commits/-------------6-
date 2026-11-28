const Joi = require("joi");
const { objectIdSchema, httpUrlSchema } = require("./userValidation");

const createVideoSchema = Joi.object({
  title: Joi.string().trim().min(2).max(200).required(),
  description: Joi.string().trim().max(5000).allow("", null),
  videoUrl: httpUrlSchema.required(),
  thumbnail: httpUrlSchema.allow("", null),
  subject: Joi.string().trim().max(100).allow("", null),
  category: Joi.string().trim().max(100).allow("", null),
  type: Joi.string().valid("video", "reel").default("video"),
  duration: Joi.number().integer().min(1).max(36000).allow(null),
});

const updateVideoSchema = Joi.object({
  title: Joi.string().trim().min(2).max(200),
  description: Joi.string().trim().max(5000).allow("", null),
  videoUrl: httpUrlSchema,
  thumbnail: httpUrlSchema.allow("", null),
  subject: Joi.string().trim().max(100).allow("", null),
  category: Joi.string().trim().max(100).allow("", null),
  type: Joi.string().valid("video", "reel"),
  duration: Joi.number().integer().min(1).max(36000).allow(null),
}).min(1);

const videoQuerySchema = Joi.object({
  search: Joi.string().trim().max(200).allow(""),
  title: Joi.string().trim().max(200).allow(""),
  subject: Joi.string().trim().max(100).allow(""),
  category: Joi.string().trim().max(100).allow(""),
  type: Joi.string().valid("video", "reel", "all").allow(""),
  author: objectIdSchema,
  authorId: objectIdSchema,
  sort: Joi.string().valid("newest", "views", "most_viewed", "most-viewed").default("newest"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

const savedVideoSchema = Joi.object({
  videoId: objectIdSchema,
  clipId: objectIdSchema,
}).xor("videoId", "clipId");

const createGameSchema = Joi.object({
  title: Joi.string().trim().min(2).max(150).required(),
  description: Joi.string().trim().max(3000).allow("", null),
  thumbnail: httpUrlSchema.allow("", null),
  gameUrl: httpUrlSchema.required(),
  category: Joi.string().trim().min(2).max(80).required(),
});

const updateGameSchema = Joi.object({
  title: Joi.string().trim().min(2).max(150),
  description: Joi.string().trim().max(3000).allow("", null),
  thumbnail: httpUrlSchema.allow("", null),
  gameUrl: httpUrlSchema,
  category: Joi.string().trim().min(2).max(80),
}).min(1);

const gameQuerySchema = Joi.object({
  search: Joi.string().trim().max(150).allow(""),
  category: Joi.string().trim().max(80).allow(""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(12),
});

const gameScoreSchema = Joi.object({
  score: Joi.number().integer().min(0).max(1000000000).required(),
});

exports.validateVideo = (data) => createVideoSchema.validate(data);
exports.validateVideoUpdate = (data) => updateVideoSchema.validate(data);
exports.validateVideoQuery = (data) => videoQuerySchema.validate(data);
exports.validateSavedVideo = (data) => savedVideoSchema.validate(data);
exports.validateGame = (data) => createGameSchema.validate(data);
exports.validateGameUpdate = (data) => updateGameSchema.validate(data);
exports.validateGameQuery = (data) => gameQuerySchema.validate(data);
exports.validateGameScore = (data) => gameScoreSchema.validate(data);
