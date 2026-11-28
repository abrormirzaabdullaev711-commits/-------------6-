const { Comment, Clip, Video, Post, Notification } = require("../models");
const {
  validateComment,
  validateCommentUpdate,
  validateCommentQuery,
} = require("../validation/commentValidation");
const { validateIdParam } = require("../validation/userValidation");
const { AUTHOR_SELECT, sendSafeError } = require("../utils/controllerHelpers");

exports.createComment = async (req, res) => {
  const { error } = validateComment(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const { text, clipId = null, videoId = null, postId = null } = req.body;
    let targetAuthorId = null;
    let targetLabel = "post";

    if (clipId) {
      const clip = await Clip.findById(clipId);
      if (!clip) {
        return res.status(404).json({ message: "Target clip not found." });
      }
      targetAuthorId = clip.owner;
      targetLabel = "clip";
    }

    if (videoId) {
      const video = await Video.findById(videoId);
      if (!video) {
        return res.status(404).json({ message: "Target video not found." });
      }
      targetAuthorId = targetAuthorId || video.author;
      targetLabel = "video";
    }

    if (postId) {
      const post = await Post.findById(postId);
      if (!post) {
        return res.status(404).json({ message: "Target post not found." });
      }
      targetAuthorId = targetAuthorId || post.author;
    }

    const comment = await Comment.create({
      text: text.trim(),
      user: req.user._id,
      clip: clipId || null,
      video: videoId || null,
      post: postId || null,
    });

    if (clipId) {
      await Clip.findByIdAndUpdate(clipId, { $addToSet: { comments: comment._id } });
    }

    if (targetAuthorId && targetAuthorId.toString() !== req.user._id.toString()) {
      const notification = await Notification.create({
        user: targetAuthorId,
        actor: req.user._id,
        type: "comment",
        message: `${req.user.username} commented on your ${targetLabel}.`,
      });
      const io = req.app.get("io");
      if (io) {
        io.to(`user:${targetAuthorId.toString()}`).emit("new_notification", notification);
      }
    }

    const created = await Comment.findById(comment._id).populate("user", AUTHOR_SELECT);
    return res.status(201).json(created);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getComments = async (req, res) => {
  const { error, value } = validateCommentQuery(req.query);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const filter = {};
    if (value.clipId) filter.clip = value.clipId;
    if (value.videoId) filter.video = value.videoId;
    if (value.postId) filter.post = value.postId;

    const comments = await Comment.find(filter)
      .populate("user", AUTHOR_SELECT)
      .sort({ createdAt: -1 });

    return res.status(200).json(comments);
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
    return res.status(200).json(comment);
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

    if (comment.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the comment owner can update this comment." });
    }

    comment.text = req.body.text.trim();
    await comment.save();
    await comment.populate("user", AUTHOR_SELECT);

    return res.status(200).json(comment);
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

    const isModerator = req.user.role === "admin" || req.user.role === "superadmin";
    if (comment.user.toString() !== req.user._id.toString() && !isModerator) {
      return res.status(403).json({ message: "Only the comment owner can delete this comment." });
    }

    if (comment.clip) {
      await Clip.findByIdAndUpdate(comment.clip, { $pull: { comments: comment._id } });
    }

    await Comment.deleteOne({ _id: comment._id });
    return res.status(200).json({ message: "Comment deleted successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
