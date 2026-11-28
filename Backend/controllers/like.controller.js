const { Like, Clip, Video, Post, Comment, Notification } = require("../models");
const { validateToggleLike, validateLikeQuery } = require("../validation/likeValidation");
const { AUTHOR_SELECT, sendSafeError } = require("../utils/controllerHelpers");

const resolveLikeTarget = async ({ clipId, videoId, postId, commentId }) => {
  if (clipId) {
    const clip = await Clip.findById(clipId);
    if (!clip) return { error: "Clip not found." };
    return {
      filter: { clip: clipId },
      ownerId: clip.owner,
      label: "clip",
      clipDoc: clip,
    };
  }
  if (videoId) {
    const video = await Video.findById(videoId);
    if (!video) return { error: "Video not found." };
    return {
      filter: { video: videoId },
      ownerId: video.author,
      label: video.type === "reel" ? "reel" : "video",
    };
  }
  if (postId) {
    const post = await Post.findById(postId);
    if (!post) return { error: "Post not found." };
    return {
      filter: { post: postId },
      ownerId: post.author,
      label: "post",
    };
  }
  const comment = await Comment.findById(commentId);
  if (!comment) return { error: "Comment not found." };
  return {
    filter: { comment: commentId },
    ownerId: comment.user,
    label: "comment",
  };
};

exports.toggleLike = async (req, res) => {
  const { error, value } = validateToggleLike(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const target = await resolveLikeTarget(value);
    if (target.error) {
      return res.status(404).json({ message: target.error });
    }

    const existing = await Like.findOne({
      user: req.user._id,
      ...target.filter,
    });

    if (existing) {
      await Like.deleteOne({ _id: existing._id });
      if (target.clipDoc) {
        await Clip.findByIdAndUpdate(target.clipDoc._id, { $pull: { likes: req.user._id } });
      }
      const likesCount = await Like.countDocuments(target.filter);
      return res.status(200).json({
        liked: false,
        likesCount,
      });
    }

    const like = await Like.create({
      user: req.user._id,
      clip: value.clipId || null,
      video: value.videoId || null,
      post: value.postId || null,
      comment: value.commentId || null,
    });

    if (target.clipDoc) {
      await Clip.findByIdAndUpdate(target.clipDoc._id, { $addToSet: { likes: req.user._id } });
    }

    if (target.ownerId && target.ownerId.toString() !== req.user._id.toString()) {
      const notification = await Notification.create({
        user: target.ownerId,
        actor: req.user._id,
        type: "like",
        message: `${req.user.username} liked your ${target.label}.`,
      });
      const io = req.app.get("io");
      if (io) {
        io.to(`user:${target.ownerId.toString()}`).emit("new_notification", notification);
      }
    }

    const likesCount = await Like.countDocuments(target.filter);
    return res.status(201).json({
      liked: true,
      likesCount,
      like,
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getLikes = async (req, res) => {
  const { error, value } = validateLikeQuery(req.query);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const filter = {};
    if (value.clipId) filter.clip = value.clipId;
    else if (value.videoId) filter.video = value.videoId;
    else if (value.postId) filter.post = value.postId;
    else if (value.commentId) filter.comment = value.commentId;

    const likes = await Like.find(filter)
      .populate("user", AUTHOR_SELECT)
      .sort({ createdAt: -1 });

    return res.status(200).json({
      likesCount: likes.length,
      likes,
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
