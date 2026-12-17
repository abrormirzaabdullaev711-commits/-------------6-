const { Comment, Video, Clip, Game, User } = require("../models");
const {
  validateCommentCreate,
  validateCommentUpdate,
  validateCommentQuery,
} = require("../validation/commentValidation");
const { validateIdParam } = require("../validation/userValidation");
const { AUTHOR_SELECT, sendSafeError, escapeRegex } = require("../utils/controllerHelpers");

exports.getComments = async (req, res) => {
  const { error, value } = validateCommentQuery(req.query);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const filter = {};
    if (value.videoId) filter.video = value.videoId;
    if (value.clipId) filter.clip = value.clipId;
    if (value.gameId) filter.game = value.gameId;
    const searchTerm = (value.search || value.query || "").trim();
    if (searchTerm) {
      filter.text = new RegExp(escapeRegex(searchTerm), "i");
    }

    const comments = await Comment.find(filter)
      .populate("user", AUTHOR_SELECT)
      .sort({ createdAt: -1 });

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
    const comment = await Comment.findById(req.params.id).populate("user", AUTHOR_SELECT);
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

    if (videoId && !(await Video.exists({ _id: videoId }))) {
      return res.status(404).json({ message: "Video not found." });
    }
    if (clipId && !(await Clip.exists({ _id: clipId }))) {
      return res.status(404).json({ message: "Clip not found." });
    }
    if (gameId && !(await Game.exists({ _id: gameId }))) {
      return res.status(404).json({ message: "Game not found." });
    }

    const comment = await Comment.create({
      text: text.trim(),
      user: req.user._id,
      video: videoId || null,
      clip: clipId || null,
      game: gameId || null,
      rating: rating ?? null,
    });

    await User.findByIdAndUpdate(req.user._id, { $inc: { xp: 5 } });

    const populated = await Comment.findById(comment._id).populate("user", AUTHOR_SELECT);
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
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found." });
    }

    const isMod = req.user.role === "admin" || req.user.role === "superadmin";
    if (comment.user.toString() !== req.user._id.toString() && !isMod) {
      return res.status(403).json({ message: "Only the author can update this comment." });
    }

    if (req.body.text !== undefined) comment.text = req.body.text.trim();
    if (req.body.rating !== undefined) comment.rating = req.body.rating;
    await comment.save();
    await comment.populate("user", AUTHOR_SELECT);

    return res.status(200).json({ comment });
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
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found." });
    }

    const isMod = req.user.role === "admin" || req.user.role === "superadmin";
    if (comment.user.toString() !== req.user._id.toString() && !isMod) {
      return res.status(403).json({ message: "Only the author can delete this comment." });
    }

    await Comment.deleteOne({ _id: comment._id });
    return res.status(200).json({ message: "Comment deleted successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
