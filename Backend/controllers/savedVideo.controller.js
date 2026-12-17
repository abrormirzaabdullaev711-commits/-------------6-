const { SavedVideo, Video, Clip } = require("../models");
const {
  validateSavedVideoCreate,
  validateSavedVideoUpdate,
} = require("../validation/savedVideoValidation");
const { validateIdParam } = require("../validation/userValidation");
const { AUTHOR_SELECT, sendSafeError } = require("../utils/controllerHelpers");

exports.saveVideo = async (req, res) => {
  const { error } = validateSavedVideoCreate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const { videoId, clipId, notes } = req.body;

    if (videoId) {
      const video = await Video.findById(videoId);
      if (!video) return res.status(404).json({ message: "Video not found." });

      const existing = await SavedVideo.findOne({ user: req.user._id, video: videoId });
      if (existing) {
        return res.status(409).json({ message: "This video is already saved in your library." });
      }
    }

    if (clipId) {
      const clip = await Clip.findById(clipId);
      if (!clip) return res.status(404).json({ message: "Clip not found." });

      const existing = await SavedVideo.findOne({ user: req.user._id, clip: clipId });
      if (existing) {
        return res.status(409).json({ message: "This clip is already saved in your library." });
      }
    }

    const saved = await SavedVideo.create({
      user: req.user._id,
      video: videoId || null,
      clip: clipId || null,
      notes: notes ? notes.trim() : "",
    });

    const populated = await SavedVideo.findById(saved._id)
      .populate({ path: "video", populate: { path: "author", select: AUTHOR_SELECT } })
      .populate({ path: "clip", populate: { path: "owner", select: AUTHOR_SELECT } });

    return res.status(201).json({ savedVideo: populated });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getSavedVideos = async (req, res) => {
  try {
    const savedVideos = await SavedVideo.find({ user: req.user._id })
      .populate({ path: "video", populate: { path: "author", select: AUTHOR_SELECT } })
      .populate({ path: "clip", populate: { path: "owner", select: AUTHOR_SELECT } })
      .sort({ createdAt: -1 });

    return res.status(200).json({ savedVideos });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.searchSavedVideos = async (req, res) => {
  try {
    const term = String(req.query.query || req.query.search || "").trim().toLowerCase();
    const savedVideos = await SavedVideo.find({ user: req.user._id })
      .populate({ path: "video", populate: { path: "author", select: AUTHOR_SELECT } })
      .populate({ path: "clip", populate: { path: "owner", select: AUTHOR_SELECT } })
      .sort({ createdAt: -1 });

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
    const savedVideo = await SavedVideo.findOne({
      user: req.user._id,
      $or: [{ _id: req.params.id }, { video: req.params.id }, { clip: req.params.id }],
    })
      .populate({ path: "video", populate: { path: "author", select: AUTHOR_SELECT } })
      .populate({ path: "clip", populate: { path: "owner", select: AUTHOR_SELECT } });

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
    const savedVideo = await SavedVideo.findOne({
      user: req.user._id,
      $or: [{ _id: req.params.id }, { video: req.params.id }, { clip: req.params.id }],
    });

    if (!savedVideo) {
      return res.status(404).json({ message: "Saved item not found." });
    }

    savedVideo.notes = req.body.notes ? req.body.notes.trim() : "";
    await savedVideo.save();

    const populated = await SavedVideo.findById(savedVideo._id)
      .populate({ path: "video", populate: { path: "author", select: AUTHOR_SELECT } })
      .populate({ path: "clip", populate: { path: "owner", select: AUTHOR_SELECT } });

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
    const record = await SavedVideo.findOne({
      user: req.user._id,
      $or: [{ _id: req.params.id }, { video: req.params.id }, { clip: req.params.id }],
    });

    if (!record) {
      return res.status(404).json({ message: "Saved item not found." });
    }

    await SavedVideo.deleteOne({ _id: record._id });
    return res.status(200).json({ message: "Removed from saved library." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
