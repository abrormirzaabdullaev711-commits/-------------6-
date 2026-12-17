const { Video, Comment, User } = require("../models");
const {
  validateVideoCreate,
  validateVideoUpdate,
  validateVideoQuery,
} = require("../validation/videoValidation");
const { validateIdParam } = require("../validation/userValidation");
const { AUTHOR_SELECT, sendSafeError, escapeRegex } = require("../utils/controllerHelpers");

function formatVideo(doc, currentUserId = null) {
  const plain = typeof doc.toJSON === "function" ? doc.toJSON() : { ...doc };
  const likesArr = Array.isArray(plain.likes) ? plain.likes : [];
  plain.likesCount = likesArr.length;
  plain.isLiked = currentUserId
    ? likesArr.some((id) => String(id) === String(currentUserId))
    : false;
  delete plain.likes;
  return plain;
}

exports.createVideo = async (req, res) => {
  const { error } = validateVideoCreate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const video = await Video.create({
      title: req.body.title.trim(),
      description: req.body.description ? req.body.description.trim() : "",
      videoUrl: req.body.videoUrl.trim(),
      thumbnail: req.body.thumbnail ? req.body.thumbnail.trim() : null,
      subject: req.body.subject ? req.body.subject.trim() : "Computer Science",
      category: req.body.category ? req.body.category.trim() : "Education",
      level: req.body.level || "Beginner",
      duration: req.body.duration ?? null,
      author: req.user._id,
    });

    await User.findByIdAndUpdate(req.user._id, {
      $inc: { xp: 20 },
      $addToSet: { badges: "Lesson Creator" },
    });

    const created = await Video.findById(video._id).populate("author", AUTHOR_SELECT);
    return res.status(201).json({ video: formatVideo(created, req.user._id) });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getVideos = async (req, res) => {
  const { error, value } = validateVideoQuery(req.query);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const { search, query, subject, category, level, author, sort, page, limit } = value;
    const filter = {};
    const searchTerm = (search || query || "").trim();

    if (searchTerm) {
      const regex = new RegExp(escapeRegex(searchTerm), "i");
      filter.$or = [{ title: regex }, { description: regex }, { subject: regex }];
    }
    if (subject && subject.trim() && subject.toLowerCase() !== "all") {
      filter.subject = new RegExp(`^${escapeRegex(subject.trim())}$`, "i");
    }
    if (category && category.trim() && category.toLowerCase() !== "all") {
      filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, "i");
    }
    if (level && level !== "All") {
      filter.level = level;
    }
    if (author) {
      filter.author = author;
    }

    const sortObj =
      sort === "views"
        ? { views: -1, createdAt: -1 }
        : sort === "likes"
          ? { views: -1, createdAt: -1 }
          : { createdAt: -1 };
    const skip = (page - 1) * limit;

    const [total, rows] = await Promise.all([
      Video.countDocuments(filter),
      Video.find(filter)
        .populate("author", AUTHOR_SELECT)
        .sort(sortObj)
        .skip(skip)
        .limit(limit),
    ]);

    const currentUserId = req.user ? req.user._id : null;
    const videos = rows.map((v) => formatVideo(v, currentUserId));
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return res.status(200).json({
      videos,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getVideoById = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const video = await Video.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { returnDocument: "after" }
    ).populate("author", AUTHOR_SELECT);

    if (!video) {
      return res.status(404).json({ message: "Video not found." });
    }

    const commentsCount = await Comment.countDocuments({ video: video._id });
    const formatted = formatVideo(video, req.user ? req.user._id : null);
    formatted.commentsCount = commentsCount;

    return res.status(200).json({ video: formatted });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.updateVideo = async (req, res) => {
  const { error: paramError } = validateIdParam(req.params);
  if (paramError) {
    return res.status(400).json({ message: paramError.details[0].message });
  }

  const { error } = validateVideoUpdate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ message: "Video not found." });
    }
    if (video.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the video owner can update this video." });
    }

    video.set(req.body);
    await video.save();
    await video.populate("author", AUTHOR_SELECT);

    return res.status(200).json({ video: formatVideo(video, req.user._id) });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.deleteVideo = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ message: "Video not found." });
    }

    const isMod = req.user.role === "admin" || req.user.role === "superadmin";
    if (video.author.toString() !== req.user._id.toString() && !isMod) {
      return res.status(403).json({ message: "Only the video owner can delete this video." });
    }

    await Promise.all([
      Video.deleteOne({ _id: video._id }),
      Comment.deleteMany({ video: video._id }),
    ]);

    return res.status(200).json({ message: "Video deleted successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.toggleVideoLike = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ message: "Video not found." });
    }

    const userId = req.user._id.toString();
    const alreadyLiked = video.likes.some((id) => id.toString() === userId);

    if (alreadyLiked) {
      video.likes = video.likes.filter((id) => id.toString() !== userId);
    } else {
      video.likes.push(req.user._id);
    }
    await video.save();

    return res.status(alreadyLiked ? 200 : 201).json({
      liked: !alreadyLiked,
      likesCount: video.likes.length,
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
