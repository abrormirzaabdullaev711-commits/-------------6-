const { Model, DataTypes } = require("sequelize");

class Comment extends Model {
  get _id() {
    return this.id;
  }

  toJSON() {
    const values = { ...this.get({ plain: true }) };
    if (values.id !== undefined) {
      values._id = values.id;
    }
    values.video = values.videoId ?? null;
    values.clip = values.clipId ?? null;
    values.game = values.gameId ?? null;
    if (!values.user && values.userId !== undefined) {
      values.user = values.userId;
    }
    return values;
  }
}

function initCommentModel(sequelize) {
  Comment.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      text: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
          len: { args: [1, 2000], msg: "Comment must be between 1 and 2000 characters" },
        },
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
      gameId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: null,
        references: { model: "games", key: "id" },
        onDelete: "CASCADE",
      },
      rating: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: null,
        validate: { min: 1, max: 5 },
      },
    },
    {
      sequelize,
      modelName: "Comment",
      tableName: "comments",
      timestamps: true,
      indexes: [
        { fields: ["userId"] },
        { fields: ["videoId"] },
        { fields: ["clipId"] },
        { fields: ["gameId"] },
      ],
    }
  );

  return Comment;
}

module.exports = { Comment, initCommentModel };
