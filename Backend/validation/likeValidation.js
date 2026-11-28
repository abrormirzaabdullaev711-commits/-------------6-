const Joi = require("joi");
const { objectIdSchema } = require("./userValidation");

const toggleLikeSchema = Joi.object({
  clipId: objectIdSchema.allow(null),
  videoId: objectIdSchema.allow(null),
  postId: objectIdSchema.allow(null),
  commentId: objectIdSchema.allow(null),
}).xor("clipId", "videoId", "postId", "commentId");

const likeQuerySchema = Joi.object({
  clipId: objectIdSchema,
  videoId: objectIdSchema,
  postId: objectIdSchema,
  commentId: objectIdSchema,
}).or("clipId", "videoId", "postId", "commentId");

exports.validateToggleLike = (data) => toggleLikeSchema.validate(data);
exports.validateLikeQuery = (data) => likeQuerySchema.validate(data);
