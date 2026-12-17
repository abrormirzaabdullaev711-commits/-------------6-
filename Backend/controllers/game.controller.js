const { Op } = require("sequelize");
const { sequelize, Game, GameScore, User } = require("../models");
const {
  validateGameCreate,
  validateGameUpdate,
  validateGameQuery,
  validateGameScore,
} = require("../validation/gameValidation");
const { validateIdParam } = require("../validation/userValidation");
const {
  sendSafeError,
  lowerLike,
  lowerEquals,
  awardUserProgress,
} = require("../utils/controllerHelpers");

const GAME_SCORE_INCLUDE = [
  {
    model: GameScore,
    as: "scores",
    separate: true,
    order: [
      ["score", "DESC"],
      ["timeSeconds", "ASC"],
    ],
    limit: 100,
  },
];

function toSlug(title = "") {
  return String(title)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

exports.createGame = async (req, res) => {
  const { error } = validateGameCreate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const slug = req.body.slug ? req.body.slug.trim().toLowerCase() : toSlug(req.body.title);
    const game = await Game.create({
      title: req.body.title.trim(),
      slug,
      type: req.body.type || "puzzle",
      description: req.body.description ? req.body.description.trim() : "",
      thumbnail: req.body.thumbnail ? req.body.thumbnail.trim() : null,
      gameUrl: req.body.gameUrl ? req.body.gameUrl.trim() : `/games?play=${slug}`,
      category: req.body.category.trim(),
      difficulty: req.body.difficulty || "Adaptive",
      xpReward: req.body.xpReward || 40,
      rules: Array.isArray(req.body.rules) ? req.body.rules : [],
    });

    const created = await Game.findByPk(game.id, { include: GAME_SCORE_INCLUDE });
    return res.status(201).json({ game: created });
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
    const { search, query, category, type } = value;
    const conditions = [];
    const searchTerm = (search || query || "").trim();

    if (searchTerm) {
      conditions.push({
        [Op.or]: [
          lowerLike("Game.title", searchTerm),
          lowerLike("Game.description", searchTerm),
          lowerLike("Game.category", searchTerm),
        ],
      });
    }
    if (category && category.trim() && category.toLowerCase() !== "all") {
      conditions.push(lowerEquals("Game.category", category));
    }
    if (type && type !== "All") {
      conditions.push({ type });
    }

    const where = conditions.length > 0 ? { [Op.and]: conditions } : {};
    const games = await Game.findAll({
      where,
      include: GAME_SCORE_INCLUDE,
      order: [["createdAt", "ASC"]],
    });
    return res.status(200).json({ games });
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
    const game = await Game.findByPk(req.params.id, { include: GAME_SCORE_INCLUDE });
    if (!game) {
      return res.status(404).json({ message: "Game not found." });
    }
    return res.status(200).json({ game });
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
    const game = await Game.findByPk(req.params.id);
    if (!game) {
      return res.status(404).json({ message: "Game not found." });
    }

    const allowedFields = [
      "title",
      "type",
      "description",
      "thumbnail",
      "gameUrl",
      "category",
      "difficulty",
      "xpReward",
      "rules",
    ];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        game[field] =
          typeof req.body[field] === "string" ? req.body[field].trim() : req.body[field];
      }
    }
    await game.save();

    const updated = await Game.findByPk(game.id, { include: GAME_SCORE_INCLUDE });
    return res.status(200).json({ game: updated });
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
    const deletedCount = await Game.destroy({ where: { id: req.params.id } });
    if (!deletedCount) {
      return res.status(404).json({ message: "Game not found." });
    }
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
  const { error, value } = validateGameScore(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const game = await Game.findByPk(req.params.id);
    if (!game) {
      return res.status(404).json({ message: "Game not found." });
    }

    const xpEarned =
      value.result === "win"
        ? game.xpReward
        : value.result === "draw"
          ? Math.round(game.xpReward * 0.6)
          : Math.max(10, Math.round(game.xpReward * 0.4));

    let chessRatingDelta = 0;
    let chessResult = null;
    let addBadge = null;

    if (game.type === "chess") {
      if (value.result === "win") {
        chessRatingDelta = 24;
        chessResult = "win";
        addBadge = "Chess Tactician";
      } else if (value.result === "loss") {
        chessRatingDelta = -12;
        chessResult = "loss";
      } else if (value.result === "draw") {
        chessRatingDelta = 4;
        chessResult = "draw";
      }
    } else if (value.score >= 500) {
      addBadge = `${game.title} Pro`;
    }

    const { entry, updatedUser } = await sequelize.transaction(async (transaction) => {
      await Game.increment("playsCount", { by: 1, where: { id: game.id }, transaction });

      const scoreRow = await GameScore.create(
        {
          gameId: game.id,
          userId: req.user.id,
          username: req.user.username,
          score: value.score,
          result: value.result,
          moves: value.moves,
          difficulty: value.difficulty,
          timeSeconds: value.timeSeconds,
          playedAt: new Date(),
        },
        { transaction }
      );

      const user = await awardUserProgress(User, req.user.id, {
        xpDelta: xpEarned,
        chessRatingDelta,
        chessResult,
        addBadge,
        transaction,
      });

      return { entry: scoreRow, updatedUser: user };
    });

    const leaderboard = await GameScore.findAll({
      where: { gameId: game.id },
      order: [
        ["score", "DESC"],
        ["timeSeconds", "ASC"],
      ],
      limit: 15,
    });

    return res.status(201).json({
      entry,
      xpEarned,
      leaderboard,
      user: updatedUser ? updatedUser.toJSON() : null,
    });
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
    const game = await Game.findByPk(req.params.id);
    if (!game) {
      return res.status(404).json({ message: "Game not found." });
    }

    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const leaderboard = await GameScore.findAll({
      where: { gameId: game.id },
      order: [
        ["score", "DESC"],
        ["timeSeconds", "ASC"],
      ],
      limit,
    });

    return res.status(200).json({
      game: {
        id: game.id,
        _id: game.id,
        title: game.title,
        slug: game.slug,
        type: game.type,
        playsCount: game.playsCount,
      },
      leaderboard,
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
