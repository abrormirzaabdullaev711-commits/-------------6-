const { Clip, Comment, Like, SavedVideo, Follow, User, Notification } = require("../models");
const {
  validateClip,
  validateClipUpdate,
  validateClipQuery,
  validateClipComment,
} = require("../validation/clipValidation");
const { validateIdParam } = require("../validation/userValidation");
const { AUTHOR_SELECT, sendSafeError, escapeRegex } = require("../utils/controllerHelpers");

function formatClipForUser(clipDoc, currentUserId = null) {
  const plain = typeof clipDoc.toJSON === "function" ? clipDoc.toJSON() : { ...clipDoc };
  const uid = currentUserId ? String(currentUserId) : null;
  const likesArr = Array.isArray(plain.likes) ? plain.likes : [];
  const savesArr = Array.isArray(plain.saves) ? plain.saves : [];
  const commentsArr = Array.isArray(plain.comments) ? plain.comments : [];

  plain.likesCount = likesArr.length;
  plain.commentsCount = commentsArr.length;
  plain.savesCount = savesArr.length;
  plain.isLiked = uid ? likesArr.some((id) => String(id) === uid) : false;
  plain.isSaved = uid ? savesArr.some((id) => String(id) === uid) : false;
  return plain;
}

exports.createClip = async (req, res) => {
  const { error } = validateClip(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const clip = await Clip.create({
      videoUrl: req.body.videoUrl.trim(),
      thumbnail: req.body.thumbnail ? req.body.thumbnail.trim() : null,
      caption: req.body.caption.trim(),
      owner: req.user._id,
      duration: req.body.duration ?? null,
      category: req.body.category ? req.body.category.trim() : "Entertainment",
      tags: Array.isArray(req.body.tags) ? req.body.tags : [],
    });

    const populated = await Clip.findById(clip._id)
      .populate("owner", AUTHOR_SELECT)
      .populate({
        path: "comments",
        populate: { path: "user", select: AUTHOR_SELECT },
        options: { sort: { createdAt: -1 } },
      });

    return res.status(201).json(formatClipForUser(populated, req.user._id));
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
    const { search, category, owner, sort, page, limit } = value;
    const filter = {};

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ caption: regex }, { category: regex }, { tags: regex }];
    }

    if (category && category.trim()) {
      filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, "i");
    }

    if (owner) {
      filter.owner = owner;
    }

    const skip = (page - 1) * limit;
    const sortObj = sort === "views" ? { views: -1, createdAt: -1 } : { createdAt: -1 };

    let rows;
    const total = await Clip.countDocuments(filter);

    if (sort === "likes") {
      // Sort by likes array length via aggregation, then populate
      const agg = await Clip.aggregate([
        { $match: filter },
        { $addFields: { likesLen: { $size: { $ifNull: ["$likes", []] } } } },
        { $sort: { likesLen: -1, createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
        { $project: { _id: 1 } },
      ]);
      const ids = agg.map((d) => d._id);
      const docs = await Clip.find({ _id: { $in: ids } })
        .populate("owner", AUTHOR_SELECT)
        .populate({
          path: "comments",
          populate: { path: "user", select: AUTHOR_SELECT },
          options: { sort: { createdAt: -1 } },
        });
      const orderMap = new Map(ids.map((id, idx) => [String(id), idx]));
      rows = docs.sort((a, b) => orderMap.get(String(a._id)) - orderMap.get(String(b._id)));
    } else {
      rows = await Clip.find(filter)
        .populate("owner", AUTHOR_SELECT)
        .populate({
          path: "comments",
          populate: { path: "user", select: AUTHOR_SELECT },
          options: { sort: { createdAt: -1 } },
        })
        .sort(sortObj)
        .skip(skip)
        .limit(limit);
    }

    const uid = req.user ? req.user._id : null;
    const clips = rows.map((clip) => formatClipForUser(clip, uid));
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

exports.getFollowingClips = async (req, res) => {
  const { error, value } = validateClipQuery(req.query);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const follows = await Follow.find({ follower: req.user._id }).select("following").lean();
    const ownerIds = [...new Set([...follows.map((f) => f.following), req.user._id])];
    const { page, limit } = value;
    const skip = (page - 1) * limit;
    const filter = { owner: { $in: ownerIds } };

    const [total, rows] = await Promise.all([
      Clip.countDocuments(filter),
      Clip.find(filter)
        .populate("owner", AUTHOR_SELECT)
        .populate({
          path: "comments",
          populate: { path: "user", select: AUTHOR_SELECT },
          options: { sort: { createdAt: -1 } },
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    const clips = rows.map((clip) => formatClipForUser(clip, req.user._id));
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
    const shouldIncrement = req.query.noView !== "true";
    const clip = shouldIncrement
      ? await Clip.findByIdAndUpdate(
          req.params.id,
          { $inc: { views: 1 } },
          { returnDocument: "after" }
        )
          .populate("owner", AUTHOR_SELECT)
          .populate({
            path: "comments",
            populate: { path: "user", select: AUTHOR_SELECT },
            options: { sort: { createdAt: -1 } },
          })
      : await Clip.findById(req.params.id)
          .populate("owner", AUTHOR_SELECT)
          .populate({
            path: "comments",
            populate: { path: "user", select: AUTHOR_SELECT },
            options: { sort: { createdAt: -1 } },
          });

    if (!clip) {
      return res.status(404).json({ message: "Clip not found." });
    }

    return res.status(200).json(formatClipForUser(clip, req.user ? req.user._id : null));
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

    const isModerator = req.user.role === "admin" || req.user.role === "superadmin";
    if (clip.owner.toString() !== req.user._id.toString() && !isModerator) {
      return res.status(403).json({ message: "Only the clip owner can update this clip." });
    }

    clip.set(req.body);
    await clip.save();
    await clip.populate("owner", AUTHOR_SELECT);
    await clip.populate({
      path: "comments",
      populate: { path: "user", select: AUTHOR_SELECT },
      options: { sort: { createdAt: -1 } },
    });

    return res.status(200).json(formatClipForUser(clip, req.user._id));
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

    const isModerator = req.user.role === "admin" || req.user.role === "superadmin";
    if (clip.owner.toString() !== req.user._id.toString() && !isModerator) {
      return res.status(403).json({ message: "Only the clip owner can delete this clip." });
    }

    await Promise.all([
      Comment.deleteMany({ clip: clip._id }),
      Like.deleteMany({ clip: clip._id }),
      SavedVideo.deleteMany({ clip: clip._id }),
      User.updateMany({ savedClips: clip._id }, { $pull: { savedClips: clip._id } }),
      Clip.deleteOne({ _id: clip._id }),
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
    if (!clip) {
      return res.status(404).json({ message: "Clip not found." });
    }

    const userIdStr = req.user._id.toString();
    const alreadyLiked = clip.likes.some((id) => id.toString() === userIdStr);

    let updatedClip;
    if (alreadyLiked) {
      updatedClip = await Clip.findByIdAndUpdate(
        clip._id,
        { $pull: { likes: req.user._id } },
        { returnDocument: "after" }
      );
      await Like.deleteOne({ user: req.user._id, clip: clip._id });
    } else {
      updatedClip = await Clip.findByIdAndUpdate(
        clip._id,
        { $addToSet: { likes: req.user._id } },
        { returnDocument: "after" }
      );
      const existingLike = await Like.findOne({ user: req.user._id, clip: clip._id });
      if (!existingLike) {
        await Like.create({ user: req.user._id, clip: clip._id });
      }

      if (clip.owner.toString() !== userIdStr) {
        const notification = await Notification.create({
          user: clip.owner,
          actor: req.user._id,
          type: "like",
          message: `${req.user.username} liked your clip.`,
        });
        const io = req.app.get("io");
        if (io) {
          io.to(`user:${clip.owner.toString()}`).emit("new_notification", notification);
        }
      }
    }

    return res.status(alreadyLiked ? 200 : 201).json({
      liked: !alreadyLiked,
      likesCount: updatedClip.likes.length,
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
    if (!clip) {
      return res.status(404).json({ message: "Clip not found." });
    }

    const userIdStr = req.user._id.toString();
    const alreadySaved = clip.saves.some((id) => id.toString() === userIdStr);

    let updatedClip;
    if (alreadySaved) {
      updatedClip = await Clip.findByIdAndUpdate(
        clip._id,
        { $pull: { saves: req.user._id } },
        { returnDocument: "after" }
      );
      await Promise.all([
        User.findByIdAndUpdate(req.user._id, { $pull: { savedClips: clip._id } }),
        SavedVideo.deleteOne({ user: req.user._id, clip: clip._id }),
      ]);
    } else {
      updatedClip = await Clip.findByIdAndUpdate(
        clip._id,
        { $addToSet: { saves: req.user._id } },
        { returnDocument: "after" }
      );
      await User.findByIdAndUpdate(req.user._id, { $addToSet: { savedClips: clip._id } });
      const existingSaved = await SavedVideo.findOne({ user: req.user._id, clip: clip._id });
      if (!existingSaved) {
        await SavedVideo.create({ user: req.user._id, clip: clip._id });
      }
    }

    return res.status(alreadySaved ? 200 : 201).json({
      saved: !alreadySaved,
      savesCount: updatedClip.saves.length,
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.incrementClipView = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const clip = await Clip.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { returnDocument: "after" }
    );
    if (!clip) {
      return res.status(404).json({ message: "Clip not found." });
    }
    return res.status(200).json({ views: clip.views });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.incrementClipShare = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const clip = await Clip.findByIdAndUpdate(
      req.params.id,
      { $inc: { shares: 1 } },
      { returnDocument: "after" }
    );
    if (!clip) {
      return res.status(404).json({ message: "Clip not found." });
    }
    return res.status(200).json({ shares: clip.shares });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getClipComments = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const clip = await Clip.findById(req.params.id);
    if (!clip) {
      return res.status(404).json({ message: "Clip not found." });
    }

    const comments = await Comment.find({ clip: clip._id })
      .populate("user", AUTHOR_SELECT)
      .sort({ createdAt: -1 });

    return res.status(200).json(comments);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.addClipComment = async (req, res) => {
  const { error: paramError } = validateIdParam(req.params);
  if (paramError) {
    return res.status(400).json({ message: paramError.details[0].message });
  }

  const { error } = validateClipComment(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const clip = await Clip.findById(req.params.id);
    if (!clip) {
      return res.status(404).json({ message: "Clip not found." });
    }

    const comment = await Comment.create({
      text: req.body.text.trim(),
      user: req.user._id,
      clip: clip._id,
    });

    await Clip.findByIdAndUpdate(clip._id, { $addToSet: { comments: comment._id } });

    if (clip.owner.toString() !== req.user._id.toString()) {
      const notification = await Notification.create({
        user: clip.owner,
        actor: req.user._id,
        type: "comment",
        message: `${req.user.username} commented on your clip.`,
      });
      const io = req.app.get("io");
      if (io) {
        io.to(`user:${clip.owner.toString()}`).emit("new_notification", notification);
      }
    }

    const populated = await Comment.findById(comment._id).populate("user", AUTHOR_SELECT);
    return res.status(201).json(populated);
  } catch (err) {
    return sendSafeError(res, err);
  }
};
