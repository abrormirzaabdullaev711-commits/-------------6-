const { Game, GameScore } = require("../models");
const {
  validateGame,
  validateGameUpdate,
  validateGameQuery,
  validateGameScore,
} = require("../validation/videoValidation");
const { validateIdParam } = require("../validation/userValidation");
const { sendSafeError, escapeRegex } = require("../utils/controllerHelpers");

const PLAYER_SELECT = "name username profileImage";

exports.createGame = async (req, res) => {
  const { error } = validateGame(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const game = await Game.create({
      title: req.body.title.trim(),
      description: req.body.description ? req.body.description.trim() : null,
      thumbnail: req.body.thumbnail ? req.body.thumbnail.trim() : null,
      gameUrl: req.body.gameUrl.trim(),
      category: req.body.category.trim(),
    });

    return res.status(201).json(game);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getGames = async (req, res) => {
  const { error, value } = validateGameQuery(req.query);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const { search, category, page, limit } = value;
    const filter = {};

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ title: regex }, { description: regex }];
    }

    if (category && category.trim()) {
      filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, "i");
    }

    const skip = (page - 1) * limit;
    const [total, games] = await Promise.all([
      Game.countDocuments(filter),
      Game.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ]);

    return res.status(200).json({
      games,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getGameById = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const game = await Game.findById(req.params.id);
    if (!game) {
      return res.status(404).json({ message: "Game not found." });
    }
    return res.status(200).json(game);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.updateGame = async (req, res) => {
  const { error: paramError } = validateIdParam(req.params);
  if (paramError) {
    return res.status(400).json({ message: paramError.details[0].message });
  }

  const { error } = validateGameUpdate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const game = await Game.findById(req.params.id);
    if (!game) {
      return res.status(404).json({ message: "Game not found." });
    }

    game.set(req.body);
    await game.save();
    return res.status(200).json(game);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.deleteGame = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const game = await Game.findById(req.params.id);
    if (!game) {
      return res.status(404).json({ message: "Game not found." });
    }

    await Game.deleteOne({ _id: game._id });
    return res.status(200).json({ message: "Game deleted successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.submitScore = async (req, res) => {
  const { error: paramError } = validateIdParam(req.params);
  if (paramError) {
    return res.status(400).json({ message: paramError.details[0].message });
  }

  const { error } = validateGameScore(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const game = await Game.findById(req.params.id);
    if (!game) {
      return res.status(404).json({ message: "Game not found." });
    }

    const entry = await GameScore.create({
      game: game._id,
      user: req.user._id,
      score: Number(req.body.score),
    });

    const populated = await GameScore.findById(entry._id).populate("user", PLAYER_SELECT);
    return res.status(201).json(populated);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getLeaderboard = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const game = await Game.findById(req.params.id);
    if (!game) {
      return res.status(404).json({ message: "Game not found." });
    }

    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const scores = await GameScore.find({ game: game._id })
      .populate("user", PLAYER_SELECT)
      .sort({ score: -1, createdAt: 1 })
      .limit(limit);

    return res.status(200).json({
      game,
      leaderboard: scores,
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
