const { Video, Follow } = require("../models");
const {
  validateVideo,
  validateVideoUpdate,
  validateVideoQuery,
} = require("../validation/videoValidation");
const { validateIdParam } = require("../validation/userValidation");
const { attachEngagementCounts } = require("../utils/engagementStats");
const { AUTHOR_SELECT, sendSafeError, escapeRegex } = require("../utils/controllerHelpers");

exports.createVideo = async (req, res) => {
  const { error } = validateVideo(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const video = await Video.create({
      title: req.body.title.trim(),
      description: req.body.description ? req.body.description.trim() : "",
      videoUrl: req.body.videoUrl.trim(),
      thumbnail: req.body.thumbnail ? req.body.thumbnail.trim() : null,
      subject: req.body.subject ? req.body.subject.trim() : null,
      category: req.body.category ? req.body.category.trim() : null,
      type: req.body.type || "video",
      duration: req.body.duration ?? null,
      author: req.user._id,
    });

    const created = await Video.findById(video._id).populate("author", AUTHOR_SELECT);
    const [enriched] = await attachEngagementCounts([created], "video", req.user._id.toString());
    return res.status(201).json(enriched);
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
    const { search, title, subject, category, type, author, authorId, sort, page, limit } = value;
    const filter = {};

    const searchText = (search || title || "").trim();
    if (searchText) {
      filter.title = new RegExp(escapeRegex(searchText), "i");
    }

    if (subject && subject.trim()) {
      filter.subject = new RegExp(`^${escapeRegex(subject.trim())}$`, "i");
    }

    if (category && category.trim()) {
      filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, "i");
    }

    if (type && type !== "all") {
      filter.type = type;
    }

    const authorFilter = authorId || author;
    if (authorFilter) {
      filter.author = authorFilter;
    }

    const isViewsSort =
      sort === "views" || sort === "most_viewed" || sort === "most-viewed";
    const sortObj = isViewsSort ? { views: -1, createdAt: -1 } : { createdAt: -1 };
    const skip = (page - 1) * limit;

    const [total, rows] = await Promise.all([
      Video.countDocuments(filter),
      Video.find(filter)
        .populate("author", AUTHOR_SELECT)
        .sort(sortObj)
        .skip(skip)
        .limit(limit),
    ]);

    const enrichedVideos = await attachEngagementCounts(
      rows,
      "video",
      req.user ? req.user._id.toString() : null
    );
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return res.status(200).json({
      videos: enrichedVideos,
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

exports.getFollowingFeed = async (req, res) => {
  const { error, value } = validateVideoQuery(req.query);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const follows = await Follow.find({ follower: req.user._id }).select("following").lean();
    const authorIds = [...new Set([...follows.map((f) => f.following), req.user._id])];
    const { page, limit, type } = value;
    const filter = { author: { $in: authorIds } };
    if (type && type !== "all") {
      filter.type = type;
    }

    const skip = (page - 1) * limit;
    const [total, rows] = await Promise.all([
      Video.countDocuments(filter),
      Video.find(filter)
        .populate("author", AUTHOR_SELECT)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    const enrichedVideos = await attachEngagementCounts(rows, "video", req.user._id.toString());
    return res.status(200).json({
      videos: enrichedVideos,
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

    const [enriched] = await attachEngagementCounts(
      [video],
      "video",
      req.user ? req.user._id.toString() : null
    );
    return res.status(200).json(enriched);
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

    const [enriched] = await attachEngagementCounts([video], "video", req.user._id.toString());
    return res.status(200).json(enriched);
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

    const isModerator = req.user.role === "admin" || req.user.role === "superadmin";
    if (video.author.toString() !== req.user._id.toString() && !isModerator) {
      return res.status(403).json({ message: "Only the video owner can delete this video." });
    }

    await Video.deleteOne({ _id: video._id });
    return res.status(200).json({ message: "Video deleted successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
