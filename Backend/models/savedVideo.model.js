const { Model, DataTypes } = require("sequelize");

class SavedVideo extends Model {
  get _id() {
    return this.id;
  }

  toJSON() {
    const values = { ...this.get({ plain: true }) };
    if (values.id !== undefined) {
      values._id = values.id;
    }
    values.user = values.userId;
    return values;
  }
}

function initSavedVideoModel(sequelize) {
  SavedVideo.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "users", key: "id" },
        onDelete: "CASCADE",
      },
      videoId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: null,
        references: { model: "videos", key: "id" },
        onDelete: "CASCADE",
      },
      clipId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: null,
        references: { model: "clips", key: "id" },
        onDelete: "CASCADE",
      },
      notes: {
        type: DataTypes.STRING(500),
        allowNull: false,
        defaultValue: "",
      },
    },
    {
      sequelize,
      modelName: "SavedVideo",
      tableName: "saved_videos",
      timestamps: true,
      indexes: [
        { fields: ["userId"] },
        { unique: true, fields: ["userId", "videoId"] },
        { unique: true, fields: ["userId", "clipId"] },
      ],
    }
  );

  return SavedVideo;
}

module.exports = { SavedVideo, initSavedVideoModel };
