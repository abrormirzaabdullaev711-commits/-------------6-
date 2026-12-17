const { Op, Sequelize } = require("sequelize");
const { Clip, ClipLike, ClipSave, Comment, User } = require("../models");
const {
  validateClipCreate,
  validateClipUpdate,
  validateClipQuery,
} = require("../validation/clipValidation");
const { validateIdParam } = require("../validation/userValidation");
const {
  AUTHOR_ATTRIBUTES,
  sendSafeError,
  lowerLike,
  lowerEquals,
  awardUserProgress,
} = require("../utils/controllerHelpers");

const CLIP_INCLUDE = [
  { model: User, as: "owner", attributes: AUTHOR_ATTRIBUTES },
  { model: ClipLike, as: "clipLikes", attributes: ["userId"] },
  { model: ClipSave, as: "clipSaves", attributes: ["userId"] },
];

function formatClip(doc, currentUserId = null) {
  const plain = typeof doc.toJSON === "function" ? doc.toJSON() : { ...doc };
  const likesArr = Array.isArray(plain.clipLikes) ? plain.clipLikes : [];
  const savesArr = Array.isArray(plain.clipSaves) ? plain.clipSaves : [];
  plain.likesCount = likesArr.length;
  plain.savesCount = savesArr.length;
  plain.isLiked = currentUserId
    ? likesArr.some((item) => String(item.userId) === String(currentUserId))
    : false;
  plain.isSaved = currentUserId
    ? savesArr.some((item) => String(item.userId) === String(currentUserId))
    : false;
  delete plain.clipLikes;
  delete plain.clipSaves;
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
      ownerId: req.user.id,
    });

    await awardUserProgress(User, req.user.id, { xpDelta: 15 });

    const created = await Clip.findByPk(clip.id, { include: CLIP_INCLUDE });
    return res.status(201).json({ clip: formatClip(created, req.user.id) });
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
    const conditions = [];
    const searchTerm = (search || query || "").trim();

    if (searchTerm) {
      conditions.push({
        [Op.or]: [
          lowerLike("Clip.caption", searchTerm),
          lowerLike("Clip.category", searchTerm),
          Sequelize.where(Sequelize.fn("LOWER", Sequelize.cast(Sequelize.col("Clip.tags"), "TEXT")), {
            [Op.like]: `%${searchTerm.toLowerCase()}%`,
          }),
        ],
      });
    }
    if (category && category.trim() && category.toLowerCase() !== "all") {
      conditions.push(lowerEquals("Clip.category", category));
    }
    if (owner) {
      conditions.push({ ownerId: Number(owner) });
    }

    const where = conditions.length > 0 ? { [Op.and]: conditions } : {};
    const order =
      sort === "views"
        ? [
            ["views", "DESC"],
            ["createdAt", "DESC"],
          ]
        : sort === "likes"
          ? [
              [
                Sequelize.literal(
                  '(SELECT COUNT(*) FROM "clip_likes" WHERE "clip_likes"."clipId" = "Clip"."id")'
                ),
                "DESC",
              ],
              ["views", "DESC"],
              ["createdAt", "DESC"],
            ]
          : [["createdAt", "DESC"]];
    const offset = (page - 1) * limit;

    const { count: total, rows } = await Clip.findAndCountAll({
      where,
      include: CLIP_INCLUDE,
      distinct: true,
      order,
      offset,
      limit,
    });

    const currentUserId = req.user ? req.user.id : null;
    const clipIds = rows.map((r) => r.id);

    let countMap = new Map();
    if (clipIds.length > 0) {
      const commentCounts = await Comment.findAll({
        attributes: ["clipId", [Sequelize.fn("COUNT", Sequelize.col("id")), "count"]],
        where: { clipId: { [Op.in]: clipIds } },
        group: ["clipId"],
        raw: true,
      });
      countMap = new Map(commentCounts.map((c) => [String(c.clipId), Number(c.count)]));
    }

    const clips = rows.map((row) => {
      const formatted = formatClip(row, currentUserId);
      formatted.commentsCount = countMap.get(String(formatted.id)) || 0;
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
    const clip = await Clip.findByPk(req.params.id, { include: CLIP_INCLUDE });
    if (!clip) {
      return res.status(404).json({ message: "Clip not found." });
    }
    const commentsCount = await Comment.count({ where: { clipId: clip.id } });
    const formatted = formatClip(clip, req.user ? req.user.id : null);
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
    const clip = await Clip.findByPk(req.params.id);
    if (!clip) {
      return res.status(404).json({ message: "Clip not found." });
    }
    if (String(clip.ownerId) !== String(req.user.id)) {
      return res.status(403).json({ message: "Only the clip owner can update this clip." });
    }

    const allowedFields = ["videoUrl", "thumbnail", "caption", "duration", "category", "tags"];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        clip[field] =
          typeof req.body[field] === "string" ? req.body[field].trim() : req.body[field];
      }
    }
    await clip.save();

    const updated = await Clip.findByPk(clip.id, { include: CLIP_INCLUDE });
    return res.status(200).json({ clip: formatClip(updated, req.user.id) });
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
    const clip = await Clip.findByPk(req.params.id);
    if (!clip) {
      return res.status(404).json({ message: "Clip not found." });
    }
    const isMod = req.user.role === "admin" || req.user.role === "superadmin";
    if (String(clip.ownerId) !== String(req.user.id) && !isMod) {
      return res.status(403).json({ message: "Only the clip owner can delete this clip." });
    }

    await clip.destroy();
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
    const clip = await Clip.findByPk(req.params.id);
    if (!clip) return res.status(404).json({ message: "Clip not found." });

    const existingLike = await ClipLike.findOne({
      where: { clipId: clip.id, userId: req.user.id },
    });
    const alreadyLiked = Boolean(existingLike);
    if (existingLike) {
      await existingLike.destroy();
    } else {
      await ClipLike.create({ clipId: clip.id, userId: req.user.id });
    }

    const likesCount = await ClipLike.count({ where: { clipId: clip.id } });
    return res.status(alreadyLiked ? 200 : 201).json({
      liked: !alreadyLiked,
      likesCount,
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
    const clip = await Clip.findByPk(req.params.id);
    if (!clip) return res.status(404).json({ message: "Clip not found." });

    const existingSave = await ClipSave.findOne({
      where: { clipId: clip.id, userId: req.user.id },
    });
    const alreadySaved = Boolean(existingSave);
    if (existingSave) {
      await existingSave.destroy();
    } else {
      await ClipSave.create({ clipId: clip.id, userId: req.user.id });
    }

    const savesCount = await ClipSave.count({ where: { clipId: clip.id } });
    return res.status(alreadySaved ? 200 : 201).json({
      saved: !alreadySaved,
      savesCount,
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.incrementClipView = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const existing = await Clip.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ message: "Clip not found." });

    await Clip.increment("views", { by: 1, where: { id: existing.id } });
    const updated = await Clip.findByPk(existing.id);
    return res.status(200).json({ views: updated.views });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.incrementClipShare = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const existing = await Clip.findByPk(req.params.id);
    if (!existing) return res.status(404).json({ message: "Clip not found." });

    await Clip.increment("shares", { by: 1, where: { id: existing.id } });
    const updated = await Clip.findByPk(existing.id);
    return res.status(200).json({ shares: updated.shares });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
