const Joi = require("joi");
const { objectIdSchema } = require("./userValidation");

const createSavedVideoSchema = Joi.object({
  videoId: objectIdSchema,
  clipId: objectIdSchema,
  notes: Joi.string().trim().max(500).allow("", null),
}).xor("videoId", "clipId");

exports.validateSavedVideoCreate = (data) => createSavedVideoSchema.validate(data);
