const Joi = require("joi");
const { objectIdSchema } = require("./userValidation");

const createCommentSchema = Joi.object({
  text: Joi.string().trim().min(1).max(2000).required(),
  videoId: objectIdSchema,
  clipId: objectIdSchema,
  gameId: objectIdSchema,
  rating: Joi.number().integer().min(1).max(5).allow(null),
}).xor("videoId", "clipId", "gameId");

const commentQuerySchema = Joi.object({
  videoId: objectIdSchema,
  clipId: objectIdSchema,
  gameId: objectIdSchema,
});

exports.validateCommentCreate = (data) => createCommentSchema.validate(data);
exports.validateCommentQuery = (data) => commentQuerySchema.validate(data);
