const mongoose = require("mongoose");

const scoreEntrySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
    },
    result: {
      type: String,
      enum: ["win", "loss", "draw", "completed"],
      default: "completed",
    },
    moves: {
      type: Number,
      default: 0,
      min: 0,
    },
    difficulty: {
      type: String,
      default: "standard",
      trim: true,
    },
    timeSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    playedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const gameSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    type: {
      type: String,
      enum: ["chess", "memory", "math", "word", "typing", "puzzle"],
      default: "puzzle",
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 3000,
    },
    thumbnail: {
      type: String,
      trim: true,
      default: null,
    },
    gameUrl: {
      type: String,
      trim: true,
      default: "/games",
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard", "Adaptive"],
      default: "Adaptive",
    },
    xpReward: {
      type: Number,
      default: 40,
      min: 5,
      max: 500,
    },
    rules: [
      {
        type: String,
        trim: true,
      },
    ],
    playsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    scores: {
      type: [scoreEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

gameSchema.virtual("topScore").get(function () {
  if (!Array.isArray(this.scores) || this.scores.length === 0) return 0;
  return Math.max(...this.scores.map((s) => s.score || 0));
});

module.exports = mongoose.model("Game", gameSchema);
