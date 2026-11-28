const { Video } = require("../models");
const { validateVideo, validateVideoQuery } = require("../validation/videoValidation");
const { validateIdParam } = require("../validation/userValidation");
const { attachEngagementCounts } = require("../utils/engagementStats");
const { AUTHOR_SELECT, sendSafeError, escapeRegex } = require("../utils/controllerHelpers");

exports.createReel = async (req, res) => {
  const { error } = validateVideo({ ...req.body, type: "reel" });
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  if (req.body.duration && Number(req.body.duration) > 180) {
    return res.status(400).json({
      message: "Reels must be 180 seconds or shorter.",
    });
  }

  try {
    const reel = await Video.create({
      title: req.body.title.trim(),
      description: req.body.description ? req.body.description.trim() : "",
      videoUrl: req.body.videoUrl.trim(),
      thumbnail: req.body.thumbnail ? req.body.thumbnail.trim() : null,
      subject: req.body.subject ? req.body.subject.trim() : null,
      category: req.body.category ? req.body.category.trim() : null,
      type: "reel",
      duration: req.body.duration ?? null,
      author: req.user._id,
    });

    const created = await Video.findById(reel._id).populate("author", AUTHOR_SELECT);
    const [enriched] = await attachEngagementCounts([created], "video", req.user._id.toString());
    return res.status(201).json(enriched);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getReels = async (req, res) => {
  const { error, value } = validateVideoQuery(req.query);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const { search, title, category, author, authorId, sort, page, limit } = value;
    const filter = { type: "reel" };

    const searchText = (search || title || "").trim();
    if (searchText) {
      filter.title = new RegExp(escapeRegex(searchText), "i");
    }

    if (category && category.trim()) {
      filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, "i");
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

    const reels = await attachEngagementCounts(
      rows,
      "video",
      req.user ? req.user._id.toString() : null
    );
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return res.status(200).json({
      reels,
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

exports.getReelById = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const reel = await Video.findOneAndUpdate(
      { _id: req.params.id, type: "reel" },
      { $inc: { views: 1 } },
      { returnDocument: "after" }
    ).populate("author", AUTHOR_SELECT);

    if (!reel) {
      return res.status(404).json({ message: "Reel not found." });
    }

    const [enriched] = await attachEngagementCounts(
      [reel],
      "video",
      req.user ? req.user._id.toString() : null
    );
    return res.status(200).json(enriched);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.deleteReel = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const reel = await Video.findOne({ _id: req.params.id, type: "reel" });
    if (!reel) {
      return res.status(404).json({ message: "Reel not found." });
    }

    const isModerator = req.user.role === "admin" || req.user.role === "superadmin";
    if (reel.author.toString() !== req.user._id.toString() && !isModerator) {
      return res.status(403).json({ message: "Only the reel owner can delete this reel." });
    }

    await Video.deleteOne({ _id: reel._id });
    return res.status(200).json({ message: "Reel deleted successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
