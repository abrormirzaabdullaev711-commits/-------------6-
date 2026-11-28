const Joi = require("joi");
const { objectIdSchema } = require("./userValidation");

const createCommentSchema = Joi.object({
  text: Joi.string().trim().min(1).max(2000).required(),
  clipId: objectIdSchema.allow(null),
  videoId: objectIdSchema.allow(null),
  postId: objectIdSchema.allow(null),
}).or("clipId", "videoId", "postId");

const updateCommentSchema = Joi.object({
  text: Joi.string().trim().min(1).max(2000).required(),
});

const commentQuerySchema = Joi.object({
  clipId: objectIdSchema,
  videoId: objectIdSchema,
  postId: objectIdSchema,
});

exports.validateComment = (data) => createCommentSchema.validate(data);
exports.validateCommentUpdate = (data) => updateCommentSchema.validate(data);
exports.validateCommentQuery = (data) => commentQuerySchema.validate(data);
