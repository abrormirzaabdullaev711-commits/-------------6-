const Joi = require("joi");
const { urlStringSchema } = require("./userValidation");

const createGameSchema = Joi.object({
  title: Joi.string().trim().min(2).max(150).required(),
  slug: Joi.string().trim().lowercase().pattern(/^[a-z0-9-]+$/).min(2).max(80).optional(),
  type: Joi.string().valid("chess", "memory", "math", "word", "typing", "puzzle").default("puzzle"),
  description: Joi.string().trim().max(3000).allow("", null),
  thumbnail: urlStringSchema.allow("", null),
  gameUrl: urlStringSchema.allow("", null),
  category: Joi.string().trim().min(2).max(80).required(),
  difficulty: Joi.string().valid("Easy", "Medium", "Hard", "Adaptive").default("Adaptive"),
  xpReward: Joi.number().integer().min(5).max(500).default(40),
  rules: Joi.array().items(Joi.string().trim().max(300)).max(20),
});

const updateGameSchema = Joi.object({
  title: Joi.string().trim().min(2).max(150),
  type: Joi.string().valid("chess", "memory", "math", "word", "typing", "puzzle"),
  description: Joi.string().trim().max(3000).allow("", null),
  thumbnail: urlStringSchema.allow("", null),
  gameUrl: urlStringSchema.allow("", null),
  category: Joi.string().trim().min(2).max(80),
  difficulty: Joi.string().valid("Easy", "Medium", "Hard", "Adaptive"),
  xpReward: Joi.number().integer().min(5).max(500),
  rules: Joi.array().items(Joi.string().trim().max(300)).max(20),
}).min(1);

const gameQuerySchema = Joi.object({
  search: Joi.string().trim().max(150).allow(""),
  query: Joi.string().trim().max(150).allow(""),
  category: Joi.string().trim().max(80).allow(""),
  type: Joi.string().valid("chess", "memory", "math", "word", "typing", "puzzle", "All").allow(""),
});

const submitScoreSchema = Joi.object({
  score: Joi.number().integer().min(0).max(1000000000).required(),
  result: Joi.string().valid("win", "loss", "draw", "completed").default("completed"),
  moves: Joi.number().integer().min(0).max(10000).default(0),
  difficulty: Joi.string().trim().max(40).default("standard"),
  timeSeconds: Joi.number().integer().min(0).max(86400).default(0),
});

exports.validateGameCreate = (data) => createGameSchema.validate(data);
exports.validateGameUpdate = (data) => updateGameSchema.validate(data);
exports.validateGameQuery = (data) => gameQuerySchema.validate(data);
exports.validateGameScore = (data) => submitScoreSchema.validate(data);
