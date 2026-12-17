const { Op } = require("sequelize");
const { SavedVideo, Video, Clip, User } = require("../models");
const {
  validateSavedVideoCreate,
  validateSavedVideoUpdate,
} = require("../validation/savedVideoValidation");
const { validateIdParam } = require("../validation/userValidation");
const { AUTHOR_ATTRIBUTES, sendSafeError } = require("../utils/controllerHelpers");

const SAVED_INCLUDE = [
  {
    model: Video,
    as: "video",
    include: [{ model: User, as: "author", attributes: AUTHOR_ATTRIBUTES }],
  },
  {
    model: Clip,
    as: "clip",
    include: [{ model: User, as: "owner", attributes: AUTHOR_ATTRIBUTES }],
  },
];

async function findSavedRecordForUser(userId, rawParamId, includeRelations = false) {
  const numericId = Number(rawParamId);
  const options = includeRelations ? { include: SAVED_INCLUDE } : {};

  const byId = await SavedVideo.findOne({
    where: { userId, id: numericId },
    ...options,
  });
  if (byId) return byId;

  return SavedVideo.findOne({
    where: {
      userId,
      [Op.or]: [{ videoId: numericId }, { clipId: numericId }],
    },
    ...options,
  });
}

exports.saveVideo = async (req, res) => {
  const { error } = validateSavedVideoCreate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const { videoId, clipId, notes } = req.body;

    if (videoId) {
      const video = await Video.findByPk(videoId);
      if (!video) return res.status(404).json({ message: "Video not found." });

      const existing = await SavedVideo.findOne({
        where: { userId: req.user.id, videoId: Number(videoId) },
      });
      if (existing) {
        return res.status(409).json({ message: "This video is already saved in your library." });
      }
    }

    if (clipId) {
      const clip = await Clip.findByPk(clipId);
      if (!clip) return res.status(404).json({ message: "Clip not found." });

      const existing = await SavedVideo.findOne({
        where: { userId: req.user.id, clipId: Number(clipId) },
      });
      if (existing) {
        return res.status(409).json({ message: "This clip is already saved in your library." });
      }
    }

    const saved = await SavedVideo.create({
      userId: req.user.id,
      videoId: videoId ? Number(videoId) : null,
      clipId: clipId ? Number(clipId) : null,
      notes: notes ? notes.trim() : "",
    });

    const populated = await SavedVideo.findByPk(saved.id, { include: SAVED_INCLUDE });
    return res.status(201).json({ savedVideo: populated });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getSavedVideos = async (req, res) => {
  try {
    const savedVideos = await SavedVideo.findAll({
      where: { userId: req.user.id },
      include: SAVED_INCLUDE,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({ savedVideos });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.searchSavedVideos = async (req, res) => {
  try {
    const term = String(req.query.query || req.query.search || "").trim().toLowerCase();
    const savedVideos = await SavedVideo.findAll({
      where: { userId: req.user.id },
      include: SAVED_INCLUDE,
      order: [["createdAt", "DESC"]],
    });

    const filtered = term
      ? savedVideos.filter((item) => {
          const haystack = [
            item.notes,
            item.video?.title,
            item.video?.subject,
            item.clip?.caption,
            item.clip?.category,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return haystack.includes(term);
        })
      : savedVideos;

    return res.status(200).json({ savedVideos: filtered });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getSavedVideoById = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const savedVideo = await findSavedRecordForUser(req.user.id, req.params.id, true);
    if (!savedVideo) {
      return res.status(404).json({ message: "Saved item not found." });
    }

    return res.status(200).json({ savedVideo });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.updateSavedVideo = async (req, res) => {
  const { error: paramError } = validateIdParam(req.params);
  if (paramError) {
    return res.status(400).json({ message: paramError.details[0].message });
  }
  const { error } = validateSavedVideoUpdate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const savedVideo = await findSavedRecordForUser(req.user.id, req.params.id, false);
    if (!savedVideo) {
      return res.status(404).json({ message: "Saved item not found." });
    }

    savedVideo.notes = req.body.notes ? req.body.notes.trim() : "";
    await savedVideo.save();

    const populated = await SavedVideo.findByPk(savedVideo.id, { include: SAVED_INCLUDE });
    return res.status(200).json({ savedVideo: populated });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.deleteSavedVideo = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const record = await findSavedRecordForUser(req.user.id, req.params.id, false);
    if (!record) {
      return res.status(404).json({ message: "Saved item not found." });
    }

    await record.destroy();
    return res.status(200).json({ message: "Removed from saved library." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
