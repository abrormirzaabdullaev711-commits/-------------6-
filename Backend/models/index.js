const db = require("../config/db");
const { User, initUserModel } = require("./user.model");
const { Video, VideoLike, initVideoModel } = require("./video.model");
const { Clip, ClipLike, ClipSave, initClipModel } = require("./clip.model");
const { SavedVideo, initSavedVideoModel } = require("./savedVideo.model");
const { Comment, initCommentModel } = require("./comment.model");
const { Quiz, QuizQuestion, initQuizModel } = require("./quiz.model");
const { Game, GameScore, initGameModel } = require("./game.model");

function setupAssociations() {
  // User <-> Video
  User.hasMany(Video, { as: "videos", foreignKey: "authorId", onDelete: "CASCADE" });
  Video.belongsTo(User, { as: "author", foreignKey: "authorId" });

  // Video <-> VideoLike <-> User
  Video.hasMany(VideoLike, { as: "videoLikes", foreignKey: "videoId", onDelete: "CASCADE" });
  VideoLike.belongsTo(Video, { as: "video", foreignKey: "videoId" });
  VideoLike.belongsTo(User, { as: "user", foreignKey: "userId" });

  // User <-> Clip
  User.hasMany(Clip, { as: "clips", foreignKey: "ownerId", onDelete: "CASCADE" });
  Clip.belongsTo(User, { as: "owner", foreignKey: "ownerId" });

  // Clip <-> ClipLike / ClipSave
  Clip.hasMany(ClipLike, { as: "clipLikes", foreignKey: "clipId", onDelete: "CASCADE" });
  ClipLike.belongsTo(Clip, { as: "clip", foreignKey: "clipId" });
  ClipLike.belongsTo(User, { as: "user", foreignKey: "userId" });

  Clip.hasMany(ClipSave, { as: "clipSaves", foreignKey: "clipId", onDelete: "CASCADE" });
  ClipSave.belongsTo(Clip, { as: "clip", foreignKey: "clipId" });
  ClipSave.belongsTo(User, { as: "user", foreignKey: "userId" });

  // SavedVideo
  User.hasMany(SavedVideo, { as: "savedVideos", foreignKey: "userId", onDelete: "CASCADE" });
  SavedVideo.belongsTo(User, { as: "userInfo", foreignKey: "userId" });

  Video.hasMany(SavedVideo, { as: "savedEntries", foreignKey: "videoId", onDelete: "CASCADE" });
  SavedVideo.belongsTo(Video, { as: "video", foreignKey: "videoId" });

  Clip.hasMany(SavedVideo, { as: "savedEntries", foreignKey: "clipId", onDelete: "CASCADE" });
  SavedVideo.belongsTo(Clip, { as: "clip", foreignKey: "clipId" });

  // Comment
  User.hasMany(Comment, { as: "comments", foreignKey: "userId", onDelete: "CASCADE" });
  Comment.belongsTo(User, { as: "user", foreignKey: "userId" });

  Video.hasMany(Comment, { as: "comments", foreignKey: "videoId", onDelete: "CASCADE" });
  Comment.belongsTo(Video, { as: "videoInfo", foreignKey: "videoId" });

  Clip.hasMany(Comment, { as: "comments", foreignKey: "clipId", onDelete: "CASCADE" });
  Comment.belongsTo(Clip, { as: "clipInfo", foreignKey: "clipId" });

  Game.hasMany(Comment, { as: "comments", foreignKey: "gameId", onDelete: "CASCADE" });
  Comment.belongsTo(Game, { as: "gameInfo", foreignKey: "gameId" });

  // Quiz & QuizQuestion
  User.hasMany(Quiz, { as: "quizzes", foreignKey: "authorId", onDelete: "CASCADE" });
  Quiz.belongsTo(User, { as: "author", foreignKey: "authorId" });

  Quiz.hasMany(QuizQuestion, { as: "questions", foreignKey: "quizId", onDelete: "CASCADE" });
  QuizQuestion.belongsTo(Quiz, { as: "quiz", foreignKey: "quizId" });

  // Game & GameScore
  Game.hasMany(GameScore, { as: "scores", foreignKey: "gameId", onDelete: "CASCADE" });
  GameScore.belongsTo(Game, { as: "game", foreignKey: "gameId" });

  User.hasMany(GameScore, { as: "gameScores", foreignKey: "userId", onDelete: "CASCADE" });
  GameScore.belongsTo(User, { as: "player", foreignKey: "userId" });
}

function initModels(sequelizeInstance) {
  initUserModel(sequelizeInstance);
  initVideoModel(sequelizeInstance);
  initClipModel(sequelizeInstance);
  initSavedVideoModel(sequelizeInstance);
  initCommentModel(sequelizeInstance);
  initQuizModel(sequelizeInstance);
  initGameModel(sequelizeInstance);
  setupAssociations();
}

initModels(db.getSequelize());
db.registerModelInitializer(initModels);

module.exports = {
  get sequelize() {
    return db.getSequelize();
  },
  User,
  Video,
  VideoLike,
  Clip,
  ClipLike,
  ClipSave,
  SavedVideo,
  Comment,
  Quiz,
  QuizQuestion,
  Game,
  GameScore,
  initModels,
};
