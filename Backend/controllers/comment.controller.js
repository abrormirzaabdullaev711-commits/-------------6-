const { Op } = require("sequelize");
const { Comment, Video, Clip, Game, User } = require("../models");
const {
  validateCommentCreate,
  validateCommentUpdate,
  validateCommentQuery,
} = require("../validation/commentValidation");
const { validateIdParam } = require("../validation/userValidation");
const {
  AUTHOR_ATTRIBUTES,
  sendSafeError,
  lowerLike,
  awardUserProgress,
} = require("../utils/controllerHelpers");

const COMMENT_INCLUDE = [{ model: User, as: "user", attributes: AUTHOR_ATTRIBUTES }];

exports.getComments = async (req, res) => {
  const { error, value } = validateCommentQuery(req.query);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const conditions = [];
    if (value.videoId) conditions.push({ videoId: Number(value.videoId) });
    if (value.clipId) conditions.push({ clipId: Number(value.clipId) });
    if (value.gameId) conditions.push({ gameId: Number(value.gameId) });

    const searchTerm = (value.search || value.query || "").trim();
    if (searchTerm) {
      conditions.push(lowerLike("Comment.text", searchTerm));
    }

    const where = conditions.length > 0 ? { [Op.and]: conditions } : {};
    const comments = await Comment.findAll({
      where,
      include: COMMENT_INCLUDE,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({ comments });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getCommentById = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const comment = await Comment.findByPk(req.params.id, {
      include: COMMENT_INCLUDE,
    });
    if (!comment) {
      return res.status(404).json({ message: "Comment not found." });
    }
    return res.status(200).json({ comment });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.createComment = async (req, res) => {
  const { error } = validateCommentCreate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const { text, videoId, clipId, gameId, rating } = req.body;

    if (videoId && !(await Video.findByPk(videoId))) {
      return res.status(404).json({ message: "Video not found." });
    }
    if (clipId && !(await Clip.findByPk(clipId))) {
      return res.status(404).json({ message: "Clip not found." });
    }
    if (gameId && !(await Game.findByPk(gameId))) {
      return res.status(404).json({ message: "Game not found." });
    }

    const comment = await Comment.create({
      text: text.trim(),
      userId: req.user.id,
      videoId: videoId ? Number(videoId) : null,
      clipId: clipId ? Number(clipId) : null,
      gameId: gameId ? Number(gameId) : null,
      rating: rating ?? null,
    });

    await awardUserProgress(User, req.user.id, { xpDelta: 5 });

    const populated = await Comment.findByPk(comment.id, {
      include: COMMENT_INCLUDE,
    });
    return res.status(201).json({ comment: populated });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.updateComment = async (req, res) => {
  const { error: paramError } = validateIdParam(req.params);
  if (paramError) {
    return res.status(400).json({ message: paramError.details[0].message });
  }
  const { error } = validateCommentUpdate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const comment = await Comment.findByPk(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found." });
    }

    const isMod = req.user.role === "admin" || req.user.role === "superadmin";
    if (String(comment.userId) !== String(req.user.id) && !isMod) {
      return res.status(403).json({ message: "Only the author can update this comment." });
    }

    if (req.body.text !== undefined) comment.text = req.body.text.trim();
    if (req.body.rating !== undefined) comment.rating = req.body.rating;
    await comment.save();

    const populated = await Comment.findByPk(comment.id, {
      include: COMMENT_INCLUDE,
    });
    return res.status(200).json({ comment: populated });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.deleteComment = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const comment = await Comment.findByPk(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found." });
    }

    const isMod = req.user.role === "admin" || req.user.role === "superadmin";
    if (String(comment.userId) !== String(req.user.id) && !isMod) {
      return res.status(403).json({ message: "Only the author can delete this comment." });
    }

    await comment.destroy();
    return res.status(200).json({ message: "Comment deleted successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
