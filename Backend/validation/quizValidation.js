const Joi = require("joi");

const questionSchema = Joi.object({
  prompt: Joi.string().trim().min(3).max(500).required(),
  options: Joi.array().items(Joi.string().trim().min(1).max(250)).min(2).max(6).required(),
  correctIndex: Joi.number().integer().min(0).max(5).required(),
  explanation: Joi.string().trim().max(600).allow("", null),
});

const createQuizSchema = Joi.object({
  title: Joi.string().trim().min(2).max(160).required(),
  description: Joi.string().trim().max(1000).allow("", null),
  subject: Joi.string().trim().min(2).max(100).required(),
  difficulty: Joi.string().valid("Easy", "Medium", "Hard").default("Medium"),
  xpReward: Joi.number().integer().min(10).max(500).default(50),
  questions: Joi.array().items(questionSchema).min(1).max(30).required(),
});

const updateQuizSchema = Joi.object({
  title: Joi.string().trim().min(2).max(160),
  description: Joi.string().trim().max(1000).allow("", null),
  subject: Joi.string().trim().min(2).max(100),
  difficulty: Joi.string().valid("Easy", "Medium", "Hard"),
  xpReward: Joi.number().integer().min(10).max(500),
  questions: Joi.array().items(questionSchema).min(1).max(30),
}).min(1);

const submitQuizSchema = Joi.object({
  answers: Joi.array().items(Joi.number().integer().min(-1).max(5)).min(1).required(),
});

const quizQuerySchema = Joi.object({
  search: Joi.string().trim().max(160).allow(""),
  query: Joi.string().trim().max(160).allow(""),
  subject: Joi.string().trim().max(100).allow(""),
  difficulty: Joi.string().valid("Easy", "Medium", "Hard", "All").allow(""),
});

exports.validateQuizCreate = (data) => createQuizSchema.validate(data);
exports.validateQuizUpdate = (data) => updateQuizSchema.validate(data);
exports.validateQuizSubmit = (data) => submitQuizSchema.validate(data);
exports.validateQuizQuery = (data) => quizQuerySchema.validate(data);
