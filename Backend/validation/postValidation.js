const Joi = require("joi");
const { objectIdSchema, httpUrlSchema } = require("./userValidation");

const createPostSchema = Joi.object({
  text: Joi.string().trim().min(1).max(5000).required(),
  imageUrl: httpUrlSchema.allow("", null),
});

const updatePostSchema = Joi.object({
  text: Joi.string().trim().min(1).max(5000),
  imageUrl: httpUrlSchema.allow("", null),
}).min(1);

const createConversationSchema = Joi.object({
  recipientId: objectIdSchema,
  participantIds: Joi.array().items(objectIdSchema).min(1),
}).or("recipientId", "participantIds");

const createMessageSchema = Joi.object({
  conversationId: objectIdSchema.required(),
  text: Joi.string().trim().max(5000).allow("", null),
  imageUrl: httpUrlSchema.allow("", null),
  videoUrl: httpUrlSchema.allow("", null),
}).or("text", "imageUrl", "videoUrl");

const conversationIdParamSchema = Joi.object({
  conversationId: objectIdSchema.required(),
});

exports.validatePost = (data) => createPostSchema.validate(data);
exports.validatePostUpdate = (data) => updatePostSchema.validate(data);
exports.validateConversation = (data) => createConversationSchema.validate(data);
exports.validateMessage = (data) => createMessageSchema.validate(data);
exports.validateConversationIdParam = (data) => conversationIdParamSchema.validate(data);
