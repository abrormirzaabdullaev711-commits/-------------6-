const Joi = require("joi");
const { objectIdSchema } = require("./userValidation");

const createCommentSchema = Joi.object({
  text: Joi.string().trim().min(1).max(2000).required(),
  videoId: objectIdSchema,
  clipId: objectIdSchema,
  gameId: objectIdSchema,
  rating: Joi.number().integer().min(1).max(5).allow(null),
}).xor("videoId", "clipId", "gameId");

const updateCommentSchema = Joi.object({
  text: Joi.string().trim().min(1).max(2000),
  rating: Joi.number().integer().min(1).max(5).allow(null),
}).min(1);

const commentQuerySchema = Joi.object({
  videoId: objectIdSchema,
  clipId: objectIdSchema,
  gameId: objectIdSchema,
  search: Joi.string().trim().max(200).allow(""),
  query: Joi.string().trim().max(200).allow(""),
});

exports.validateCommentCreate = (data) => createCommentSchema.validate(data);
exports.validateCommentUpdate = (data) => updateCommentSchema.validate(data);
exports.validateCommentQuery = (data) => commentQuerySchema.validate(data);
