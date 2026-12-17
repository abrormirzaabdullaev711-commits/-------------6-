const { Model, DataTypes } = require("sequelize");

const ALLOWED_LEVELS = ["Beginner", "Intermediate", "Advanced"];

class Video extends Model {
  get _id() {
    return this.id;
  }

  toJSON() {
    const values = { ...this.get({ plain: true }) };
    if (values.id !== undefined) {
      values._id = values.id;
    }
    return values;
  }
}

class VideoLike extends Model {}

function initVideoModel(sequelize) {
  Video.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      title: {
        type: DataTypes.STRING(200),
        allowNull: false,
        validate: {
          len: { args: [1, 200], msg: "Title cannot exceed 200 characters" },
        },
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: "",
      },
      videoUrl: {
        type: DataTypes.STRING(1000),
        allowNull: false,
      },
      thumbnail: {
        type: DataTypes.STRING(1000),
        allowNull: true,
        defaultValue: null,
      },
      subject: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: "Computer Science",
      },
      category: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: "Education",
      },
      level: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: "Beginner",
        validate: {
          isIn: { args: [ALLOWED_LEVELS], msg: "Invalid video level" },
        },
      },
      duration: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: null,
        validate: { min: 1 },
      },
      views: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: { min: 0 },
      },
      authorId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onDelete: "CASCADE",
      },
    },
    {
      sequelize,
      modelName: "Video",
      tableName: "videos",
      timestamps: true,
      indexes: [
        { fields: ["authorId"] },
        { fields: ["subject"] },
        { fields: ["category"] },
        { fields: ["views", "createdAt"] },
        { fields: ["createdAt"] },
      ],
    }
  );

  VideoLike.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      videoId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "videos",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onDelete: "CASCADE",
      },
    },
    {
      sequelize,
      modelName: "VideoLike",
      tableName: "video_likes",
      timestamps: true,
      updatedAt: false,
      indexes: [
        {
          unique: true,
          fields: ["videoId", "userId"],
        },
      ],
    }
  );

  return { Video, VideoLike };
}

module.exports = { Video, VideoLike, initVideoModel };
