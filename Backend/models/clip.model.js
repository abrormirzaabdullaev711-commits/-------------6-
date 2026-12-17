const { Model, DataTypes } = require("sequelize");

class Clip extends Model {
  get _id() {
    return this.id;
  }

  toJSON() {
    const values = { ...this.get({ plain: true }) };
    if (values.id !== undefined) {
      values._id = values.id;
    }
    if (!Array.isArray(values.tags)) {
      values.tags = [];
    }
    return values;
  }
}

class ClipLike extends Model {}
class ClipSave extends Model {}

function initClipModel(sequelize) {
  Clip.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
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
      caption: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      ownerId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      views: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: { min: 0 },
      },
      shares: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: { min: 0 },
      },
      duration: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: null,
        validate: { min: 1 },
      },
      category: {
        type: DataTypes.STRING(80),
        allowNull: false,
        defaultValue: "Education",
      },
      tags: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: [],
      },
    },
    {
      sequelize,
      modelName: "Clip",
      tableName: "clips",
      timestamps: true,
      indexes: [
        { fields: ["ownerId"] },
        { fields: ["createdAt"] },
        { fields: ["views", "createdAt"] },
      ],
    }
  );

  ClipLike.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      clipId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "clips", key: "id" },
        onDelete: "CASCADE",
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "users", key: "id" },
        onDelete: "CASCADE",
      },
    },
    {
      sequelize,
      modelName: "ClipLike",
      tableName: "clip_likes",
      timestamps: true,
      updatedAt: false,
      indexes: [{ unique: true, fields: ["clipId", "userId"] }],
    }
  );

  ClipSave.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      clipId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "clips", key: "id" },
        onDelete: "CASCADE",
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "users", key: "id" },
        onDelete: "CASCADE",
      },
    },
    {
      sequelize,
      modelName: "ClipSave",
      tableName: "clip_saves",
      timestamps: true,
      updatedAt: false,
      indexes: [{ unique: true, fields: ["clipId", "userId"] }],
    }
  );

  return { Clip, ClipLike, ClipSave };
}

module.exports = { Clip, ClipLike, ClipSave, initClipModel };
