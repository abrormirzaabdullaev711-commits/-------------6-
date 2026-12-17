const Joi = require("joi");
const { objectIdSchema } = require("./userValidation");

const createSavedVideoSchema = Joi.object({
  videoId: objectIdSchema,
  clipId: objectIdSchema,
  notes: Joi.string().trim().max(500).allow("", null),
}).xor("videoId", "clipId");

const updateSavedVideoSchema = Joi.object({
  notes: Joi.string().trim().max(500).allow("", null).required(),
});

exports.validateSavedVideoCreate = (data) => createSavedVideoSchema.validate(data);
exports.validateSavedVideoUpdate = (data) => updateSavedVideoSchema.validate(data);
