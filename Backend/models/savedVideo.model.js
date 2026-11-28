const mongoose = require("mongoose");

const savedVideoSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    video: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Video",
      default: null,
      index: true,
    },
    clip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Clip",
      default: null,
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

savedVideoSchema.index(
  { user: 1, video: 1 },
  { unique: true, partialFilterExpression: { video: { $type: "objectId" } } }
);
savedVideoSchema.index(
  { user: 1, clip: 1 },
  { unique: true, partialFilterExpression: { clip: { $type: "objectId" } } }
);

module.exports = mongoose.model("SavedVideo", savedVideoSchema);
