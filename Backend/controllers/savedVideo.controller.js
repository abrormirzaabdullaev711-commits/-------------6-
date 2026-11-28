const { SavedVideo, Video, Clip, User } = require("../models");
const { validateSavedVideo } = require("../validation/videoValidation");
const { validateIdParam } = require("../validation/userValidation");
const { AUTHOR_SELECT, sendSafeError } = require("../utils/controllerHelpers");

exports.saveVideo = async (req, res) => {
  const { error } = validateSavedVideo(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const { videoId, clipId } = req.body;

    if (videoId) {
      const video = await Video.findById(videoId);
      if (!video) {
        return res.status(404).json({ message: "Video not found." });
      }

      const existing = await SavedVideo.findOne({
        user: req.user._id,
        video: videoId,
      });
      if (existing) {
        return res.status(409).json({
          message: "You have already saved this video.",
        });
      }

      const saved = await SavedVideo.create({
        user: req.user._id,
        video: videoId,
      });

      const populated = await SavedVideo.findById(saved._id).populate({
        path: "video",
        populate: { path: "author", select: AUTHOR_SELECT },
      });

      return res.status(201).json(populated);
    }

    const clip = await Clip.findById(clipId);
    if (!clip) {
      return res.status(404).json({ message: "Clip not found." });
    }

    const existing = await SavedVideo.findOne({
      user: req.user._id,
      clip: clipId,
    });
    if (existing) {
      return res.status(409).json({
        message: "You have already saved this clip.",
      });
    }

    const saved = await SavedVideo.create({
      user: req.user._id,
      clip: clipId,
    });

    await Promise.all([
      Clip.findByIdAndUpdate(clipId, { $addToSet: { saves: req.user._id } }),
      User.findByIdAndUpdate(req.user._id, { $addToSet: { savedClips: clipId } }),
    ]);

    const populated = await SavedVideo.findById(saved._id).populate({
      path: "clip",
      populate: { path: "owner", select: AUTHOR_SELECT },
    });

    return res.status(201).json(populated);
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getSavedVideos = async (req, res) => {
  try {
    const savedVideos = await SavedVideo.find({ user: req.user._id })
      .populate({
        path: "video",
        populate: { path: "author", select: AUTHOR_SELECT },
      })
      .populate({
        path: "clip",
        populate: { path: "owner", select: AUTHOR_SELECT },
      })
      .sort({ createdAt: -1 });

    const filtered = savedVideos.filter((item) => item.video !== null || item.clip !== null);
    return res.status(200).json(filtered);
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
    const id = req.params.id;
    let savedEntry = await SavedVideo.findById(id);

    if (savedEntry) {
      if (savedEntry.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "You can only remove your own saved videos." });
      }
      if (savedEntry.clip) {
        await Promise.all([
          Clip.findByIdAndUpdate(savedEntry.clip, { $pull: { saves: req.user._id } }),
          User.findByIdAndUpdate(req.user._id, { $pull: { savedClips: savedEntry.clip } }),
        ]);
      }
      await SavedVideo.deleteOne({ _id: savedEntry._id });
      return res.status(200).json({ message: "Saved video removed successfully." });
    }

    savedEntry = await SavedVideo.findOneAndDelete({
      user: req.user._id,
      $or: [{ video: id }, { clip: id }],
    });

    if (!savedEntry) {
      return res.status(404).json({ message: "Saved video record not found." });
    }

    if (savedEntry.clip) {
      await Promise.all([
        Clip.findByIdAndUpdate(savedEntry.clip, { $pull: { saves: req.user._id } }),
        User.findByIdAndUpdate(req.user._id, { $pull: { savedClips: savedEntry.clip } }),
      ]);
    }

    return res.status(200).json({ message: "Saved video removed successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
