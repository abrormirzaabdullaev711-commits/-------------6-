const { Post, Comment, Follow } = require("../models");
const { validatePost, validatePostUpdate } = require("../validation/postValidation");
const { validateIdParam } = require("../validation/userValidation");
const { attachEngagementCounts } = require("../utils/engagementStats");
const { AUTHOR_SELECT, sendSafeError } = require("../utils/controllerHelpers");

exports.createPost = async (req, res) => {
  const { error } = validatePost(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const post = await Post.create({
      text: req.body.text.trim(),
      imageUrl: req.body.imageUrl ? req.body.imageUrl.trim() : null,
      author: req.user._id,
    });

    const created = await Post.findById(post._id).populate("author", AUTHOR_SELECT);
    return res.status(201).json(created);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getPosts = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const [total, rows] = await Promise.all([
      Post.countDocuments(),
      Post.find()
        .populate("author", AUTHOR_SELECT)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    const posts = await attachEngagementCounts(
      rows,
      "post",
      req.user ? req.user._id.toString() : null
    );

    return res.status(200).json({
      posts,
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

exports.getFollowingPosts = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const follows = await Follow.find({ follower: req.user._id }).select("following").lean();
    const authorIds = [...new Set([...follows.map((f) => f.following), req.user._id])];
    const filter = { author: { $in: authorIds } };

    const [total, rows] = await Promise.all([
      Post.countDocuments(filter),
      Post.find(filter)
        .populate("author", AUTHOR_SELECT)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    const posts = await attachEngagementCounts(rows, "post", req.user._id.toString());

    return res.status(200).json({
      posts,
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

exports.getPostById = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const post = await Post.findById(req.params.id).populate("author", AUTHOR_SELECT);
    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    const comments = await Comment.find({ post: post._id })
      .populate("user", AUTHOR_SELECT)
      .sort({ createdAt: -1 });

    const [enriched] = await attachEngagementCounts(
      [post],
      "post",
      req.user ? req.user._id.toString() : null
    );
    enriched.comments = comments;
    return res.status(200).json(enriched);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.updatePost = async (req, res) => {
  const { error: paramError } = validateIdParam(req.params);
  if (paramError) {
    return res.status(400).json({ message: paramError.details[0].message });
  }

  const { error } = validatePostUpdate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the post owner can update this post." });
    }

    post.set(req.body);
    await post.save();
    await post.populate("author", AUTHOR_SELECT);

    return res.status(200).json(post);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.deletePost = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    const isModerator = req.user.role === "admin" || req.user.role === "superadmin";
    if (post.author.toString() !== req.user._id.toString() && !isModerator) {
      return res.status(403).json({ message: "Only the post owner can delete this post." });
    }

    await Post.deleteOne({ _id: post._id });
    return res.status(200).json({ message: "Post deleted successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
