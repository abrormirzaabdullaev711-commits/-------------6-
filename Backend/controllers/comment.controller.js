const { Comment, Video, Clip, Game, User } = require("../models");
const {
  validateCommentCreate,
  validateCommentQuery,
} = require("../validation/commentValidation");
const { validateIdParam } = require("../validation/userValidation");
const { AUTHOR_SELECT, sendSafeError } = require("../utils/controllerHelpers");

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

    const comments = await Comment.find(filter)
      .populate("user", AUTHOR_SELECT)
      .sort({ createdAt: -1 });

    return res.status(200).json({ comments });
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
