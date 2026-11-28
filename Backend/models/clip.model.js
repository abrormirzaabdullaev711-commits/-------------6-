const mongoose = require("mongoose");

const clipSchema = new mongoose.Schema(
  {
    videoUrl: {
      type: String,
      required: [true, "Video URL is required"],
      trim: true,
      maxlength: [1000, "Video URL cannot exceed 1000 characters"],
    },
    thumbnail: {
      type: String,
      trim: true,
      default: null,
    },
    caption: {
      type: String,
      required: [true, "Caption is required"],
      trim: true,
      maxlength: [2200, "Caption cannot exceed 2200 characters"],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Clip owner is required"],
      index: true,
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    comments: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Comment",
      },
    ],
    saves: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    views: {
      type: Number,
      default: 0,
      min: 0,
    },
    shares: {
      type: Number,
      default: 0,
      min: 0,
    },
    duration: {
      type: Number,
      default: null,
      min: 1,
    },
    category: {
      type: String,
      trim: true,
      default: "Entertainment",
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

clipSchema.virtual("likesCount").get(function () {
  return Array.isArray(this.likes) ? this.likes.length : 0;
});

clipSchema.virtual("commentsCount").get(function () {
  return Array.isArray(this.comments) ? this.comments.length : 0;
});

clipSchema.virtual("savesCount").get(function () {
  return Array.isArray(this.saves) ? this.saves.length : 0;
});

clipSchema.index({ createdAt: -1 });
clipSchema.index({ views: -1, createdAt: -1 });
clipSchema.index({ caption: "text", category: "text", tags: "text" });

module.exports = mongoose.model("Clip", clipSchema);
