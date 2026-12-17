const { Game, User } = require("../models");
const {
  validateGameCreate,
  validateGameUpdate,
  validateGameQuery,
  validateGameScore,
} = require("../validation/gameValidation");
const { validateIdParam } = require("../validation/userValidation");
const { sendSafeError, escapeRegex } = require("../utils/controllerHelpers");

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

    return res.status(201).json({ game });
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
    const filter = {};
    const searchTerm = (search || query || "").trim();

    if (searchTerm) {
      const regex = new RegExp(escapeRegex(searchTerm), "i");
      filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
    }
    if (category && category.trim() && category.toLowerCase() !== "all") {
      filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, "i");
    }
    if (type && type !== "All") {
      filter.type = type;
    }

    const games = await Game.find(filter).sort({ createdAt: 1 });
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
    const game = await Game.findById(req.params.id);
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
    const game = await Game.findById(req.params.id);
    if (!game) {
      return res.status(404).json({ message: "Game not found." });
    }
    game.set(req.body);
    await game.save();
    return res.status(200).json({ game });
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
    const deleted = await Game.findByIdAndDelete(req.params.id);
    if (!deleted) {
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
    const game = await Game.findById(req.params.id);
    if (!game) {
      return res.status(404).json({ message: "Game not found." });
    }

    const entry = {
      user: req.user._id,
      username: req.user.username,
      score: value.score,
      result: value.result,
      moves: value.moves,
      difficulty: value.difficulty,
      timeSeconds: value.timeSeconds,
      playedAt: new Date(),
    };

    game.playsCount += 1;
    game.scores.push(entry);
    game.scores.sort((a, b) => b.score - a.score || a.timeSeconds - b.timeSeconds);
    if (game.scores.length > 100) {
      game.scores = game.scores.slice(0, 100);
    }
    await game.save();

    const xpEarned =
      value.result === "win"
        ? game.xpReward
        : value.result === "draw"
          ? Math.round(game.xpReward * 0.6)
          : Math.max(10, Math.round(game.xpReward * 0.4));

    const userUpdate = { $inc: { xp: xpEarned } };
    if (game.type === "chess") {
      if (value.result === "win") {
        userUpdate.$inc.chessRating = 24;
        userUpdate.$inc["chessStats.wins"] = 1;
        userUpdate.$addToSet = { badges: "Chess Tactician" };
      } else if (value.result === "loss") {
        userUpdate.$inc.chessRating = -12;
        userUpdate.$inc["chessStats.losses"] = 1;
      } else if (value.result === "draw") {
        userUpdate.$inc.chessRating = 4;
        userUpdate.$inc["chessStats.draws"] = 1;
      }
    } else if (value.score >= 500) {
      userUpdate.$addToSet = { badges: `${game.title} Pro` };
    }

    const updatedUser = await User.findByIdAndUpdate(req.user._id, userUpdate, {
      returnDocument: "after",
    });

    return res.status(201).json({
      entry,
      xpEarned,
      leaderboard: game.scores.slice(0, 15),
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
    const game = await Game.findById(req.params.id);
    if (!game) {
      return res.status(404).json({ message: "Game not found." });
    }

    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const leaderboard = [...game.scores]
      .sort((a, b) => b.score - a.score || a.timeSeconds - b.timeSeconds)
      .slice(0, limit);

    return res.status(200).json({
      game: {
        _id: game._id,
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
