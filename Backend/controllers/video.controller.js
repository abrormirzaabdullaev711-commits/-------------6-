const { Op, Sequelize } = require("sequelize");
const { Video, VideoLike, Comment, User } = require("../models");
const {
  validateVideoCreate,
  validateVideoUpdate,
  validateVideoQuery,
} = require("../validation/videoValidation");
const { validateIdParam } = require("../validation/userValidation");
const {
  AUTHOR_ATTRIBUTES,
  sendSafeError,
  lowerLike,
  lowerEquals,
  awardUserProgress,
} = require("../utils/controllerHelpers");

const VIDEO_INCLUDE = [
  { model: User, as: "author", attributes: AUTHOR_ATTRIBUTES },
  { model: VideoLike, as: "videoLikes", attributes: ["userId"] },
];

function formatVideo(doc, currentUserId = null) {
  const plain = typeof doc.toJSON === "function" ? doc.toJSON() : { ...doc };
  const likesArr = Array.isArray(plain.videoLikes) ? plain.videoLikes : [];
  plain.likesCount = likesArr.length;
  plain.isLiked = currentUserId
    ? likesArr.some((item) => String(item.userId) === String(currentUserId))
    : false;
  delete plain.videoLikes;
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
      authorId: req.user.id,
    });

    await awardUserProgress(User, req.user.id, {
      xpDelta: 20,
      addBadge: "Lesson Creator",
    });

    const created = await Video.findByPk(video.id, { include: VIDEO_INCLUDE });
    return res.status(201).json({ video: formatVideo(created, req.user.id) });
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
    const conditions = [];
    const searchTerm = (search || query || "").trim();

    if (searchTerm) {
      conditions.push({
        [Op.or]: [
          lowerLike("Video.title", searchTerm),
          lowerLike("Video.description", searchTerm),
          lowerLike("Video.subject", searchTerm),
        ],
      });
    }
    if (subject && subject.trim() && subject.toLowerCase() !== "all") {
      conditions.push(lowerEquals("Video.subject", subject));
    }
    if (category && category.trim() && category.toLowerCase() !== "all") {
      conditions.push(lowerEquals("Video.category", category));
    }
    if (level && level !== "All") {
      conditions.push({ level });
    }
    if (author) {
      conditions.push({ authorId: Number(author) });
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
                  '(SELECT COUNT(*) FROM "video_likes" WHERE "video_likes"."videoId" = "Video"."id")'
                ),
                "DESC",
              ],
              ["views", "DESC"],
              ["createdAt", "DESC"],
            ]
          : [["createdAt", "DESC"]];

    const offset = (page - 1) * limit;

    const { count: total, rows } = await Video.findAndCountAll({
      where,
      include: VIDEO_INCLUDE,
      distinct: true,
      order,
      offset,
      limit,
    });

    const currentUserId = req.user ? req.user.id : null;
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
    const existing = await Video.findByPk(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: "Video not found." });
    }

    await Video.increment("views", { by: 1, where: { id: existing.id } });

    const [video, commentsCount] = await Promise.all([
      Video.findByPk(existing.id, { include: VIDEO_INCLUDE }),
      Comment.count({ where: { videoId: existing.id } }),
    ]);

    const formatted = formatVideo(video, req.user ? req.user.id : null);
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
    const video = await Video.findByPk(req.params.id);
    if (!video) {
      return res.status(404).json({ message: "Video not found." });
    }
    if (String(video.authorId) !== String(req.user.id)) {
      return res.status(403).json({ message: "Only the video owner can update this video." });
    }

    const allowedFields = [
      "title",
      "description",
      "videoUrl",
      "thumbnail",
      "subject",
      "category",
      "level",
      "duration",
    ];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        video[field] =
          typeof req.body[field] === "string" ? req.body[field].trim() : req.body[field];
      }
    }
    await video.save();

    const updated = await Video.findByPk(video.id, { include: VIDEO_INCLUDE });
    return res.status(200).json({ video: formatVideo(updated, req.user.id) });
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
    const video = await Video.findByPk(req.params.id);
    if (!video) {
      return res.status(404).json({ message: "Video not found." });
    }

    const isMod = req.user.role === "admin" || req.user.role === "superadmin";
    if (String(video.authorId) !== String(req.user.id) && !isMod) {
      return res.status(403).json({ message: "Only the video owner can delete this video." });
    }

    await video.destroy();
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
    const video = await Video.findByPk(req.params.id);
    if (!video) {
      return res.status(404).json({ message: "Video not found." });
    }

    const existingLike = await VideoLike.findOne({
      where: { videoId: video.id, userId: req.user.id },
    });

    const alreadyLiked = Boolean(existingLike);
    if (existingLike) {
      await existingLike.destroy();
    } else {
      await VideoLike.create({ videoId: video.id, userId: req.user.id });
    }

    const likesCount = await VideoLike.count({ where: { videoId: video.id } });
    return res.status(alreadyLiked ? 200 : 201).json({
      liked: !alreadyLiked,
      likesCount,
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
