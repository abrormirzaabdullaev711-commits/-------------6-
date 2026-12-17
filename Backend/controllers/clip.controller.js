const { Clip, Comment, User } = require("../models");
const {
  validateClipCreate,
  validateClipUpdate,
  validateClipQuery,
} = require("../validation/clipValidation");
const { validateIdParam } = require("../validation/userValidation");
const { AUTHOR_SELECT, sendSafeError, escapeRegex } = require("../utils/controllerHelpers");

function formatClip(doc, currentUserId = null) {
  const plain = typeof doc.toJSON === "function" ? doc.toJSON() : { ...doc };
  const likesArr = Array.isArray(plain.likes) ? plain.likes : [];
  const savesArr = Array.isArray(plain.saves) ? plain.saves : [];
  plain.likesCount = likesArr.length;
  plain.savesCount = savesArr.length;
  plain.isLiked = currentUserId ? likesArr.some((id) => String(id) === String(currentUserId)) : false;
  plain.isSaved = currentUserId ? savesArr.some((id) => String(id) === String(currentUserId)) : false;
  delete plain.likes;
  delete plain.saves;
  return plain;
}

exports.createClip = async (req, res) => {
  const { error } = validateClipCreate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const clip = await Clip.create({
      videoUrl: req.body.videoUrl.trim(),
      thumbnail: req.body.thumbnail ? req.body.thumbnail.trim() : null,
      caption: req.body.caption.trim(),
      duration: req.body.duration ?? null,
      category: req.body.category ? req.body.category.trim() : "Education",
      tags: Array.isArray(req.body.tags) ? req.body.tags : [],
      owner: req.user._id,
    });

    await User.findByIdAndUpdate(req.user._id, {
      $inc: { xp: 15 },
    });

    const created = await Clip.findById(clip._id).populate("owner", AUTHOR_SELECT);
    return res.status(201).json({ clip: formatClip(created, req.user._id) });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getClips = async (req, res) => {
  const { error, value } = validateClipQuery(req.query);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const { search, query, category, owner, sort, page, limit } = value;
    const filter = {};
    const searchTerm = (search || query || "").trim();

    if (searchTerm) {
      const regex = new RegExp(escapeRegex(searchTerm), "i");
      filter.$or = [{ caption: regex }, { category: regex }, { tags: regex }];
    }
    if (category && category.trim() && category.toLowerCase() !== "all") {
      filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, "i");
    }
    if (owner) {
      filter.owner = owner;
    }

    const sortObj = sort === "views" ? { views: -1, createdAt: -1 } : { createdAt: -1 };
    const skip = (page - 1) * limit;

    const [total, rows] = await Promise.all([
      Clip.countDocuments(filter),
      Clip.find(filter)
        .populate("owner", AUTHOR_SELECT)
        .sort(sortObj)
        .skip(skip)
        .limit(limit),
    ]);

    const currentUserId = req.user ? req.user._id : null;
    const clipIds = rows.map((r) => r._id);
    const commentCounts = await Comment.aggregate([
      { $match: { clip: { $in: clipIds } } },
      { $group: { _id: "$clip", count: { $sum: 1 } } },
    ]);
    const countMap = new Map(commentCounts.map((c) => [String(c._id), c.count]));

    const clips = rows.map((row) => {
      const formatted = formatClip(row, currentUserId);
      formatted.commentsCount = countMap.get(String(formatted._id)) || 0;
      return formatted;
    });

    const totalPages = Math.max(1, Math.ceil(total / limit));
    return res.status(200).json({
      clips,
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

exports.getClipById = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const clip = await Clip.findById(req.params.id).populate("owner", AUTHOR_SELECT);
    if (!clip) {
      return res.status(404).json({ message: "Clip not found." });
    }
    const commentsCount = await Comment.countDocuments({ clip: clip._id });
    const formatted = formatClip(clip, req.user ? req.user._id : null);
    formatted.commentsCount = commentsCount;
    return res.status(200).json({ clip: formatted });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.updateClip = async (req, res) => {
  const { error: paramError } = validateIdParam(req.params);
  if (paramError) {
    return res.status(400).json({ message: paramError.details[0].message });
  }
  const { error } = validateClipUpdate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const clip = await Clip.findById(req.params.id);
    if (!clip) {
      return res.status(404).json({ message: "Clip not found." });
    }
    if (clip.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the clip owner can update this clip." });
    }

    clip.set(req.body);
    await clip.save();
    await clip.populate("owner", AUTHOR_SELECT);

    return res.status(200).json({ clip: formatClip(clip, req.user._id) });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.deleteClip = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const clip = await Clip.findById(req.params.id);
    if (!clip) {
      return res.status(404).json({ message: "Clip not found." });
    }
    const isMod = req.user.role === "admin" || req.user.role === "superadmin";
    if (clip.owner.toString() !== req.user._id.toString() && !isMod) {
      return res.status(403).json({ message: "Only the clip owner can delete this clip." });
    }

    await Promise.all([
      Clip.deleteOne({ _id: clip._id }),
      Comment.deleteMany({ clip: clip._id }),
    ]);
    return res.status(200).json({ message: "Clip deleted successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.toggleClipLike = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const clip = await Clip.findById(req.params.id);
    if (!clip) return res.status(404).json({ message: "Clip not found." });

    const userId = req.user._id.toString();
    const alreadyLiked = clip.likes.some((id) => id.toString() === userId);
    if (alreadyLiked) {
      clip.likes = clip.likes.filter((id) => id.toString() !== userId);
    } else {
      clip.likes.push(req.user._id);
    }
    await clip.save();

    return res.status(alreadyLiked ? 200 : 201).json({
      liked: !alreadyLiked,
      likesCount: clip.likes.length,
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.toggleClipSave = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const clip = await Clip.findById(req.params.id);
    if (!clip) return res.status(404).json({ message: "Clip not found." });

    const userId = req.user._id.toString();
    const alreadySaved = clip.saves.some((id) => id.toString() === userId);
    if (alreadySaved) {
      clip.saves = clip.saves.filter((id) => id.toString() !== userId);
    } else {
      clip.saves.push(req.user._id);
    }
    await clip.save();

    return res.status(alreadySaved ? 200 : 201).json({
      saved: !alreadySaved,
      savesCount: clip.saves.length,
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.incrementClipView = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const clip = await Clip.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { returnDocument: "after" }
    );
    if (!clip) return res.status(404).json({ message: "Clip not found." });
    return res.status(200).json({ views: clip.views });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.incrementClipShare = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const clip = await Clip.findByIdAndUpdate(
      req.params.id,
      { $inc: { shares: 1 } },
      { returnDocument: "after" }
    );
    if (!clip) return res.status(404).json({ message: "Clip not found." });
    return res.status(200).json({ shares: clip.shares });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
