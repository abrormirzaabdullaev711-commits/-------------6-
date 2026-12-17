const { Model, DataTypes } = require("sequelize");

const ALLOWED_TYPES = ["chess", "memory", "math", "word", "typing", "puzzle"];
const ALLOWED_DIFFICULTIES = ["Easy", "Medium", "Hard", "Adaptive"];
const ALLOWED_RESULTS = ["win", "loss", "draw", "completed"];

class Game extends Model {
  get _id() {
    return this.id;
  }

  toJSON() {
    const values = { ...this.get({ plain: true }) };
    if (values.id !== undefined) {
      values._id = values.id;
    }
    if (!Array.isArray(values.rules)) {
      values.rules = [];
    }
    if (Array.isArray(values.scores)) {
      values.scores = [...values.scores].sort(
        (a, b) => (b.score || 0) - (a.score || 0) || (a.timeSeconds || 0) - (b.timeSeconds || 0)
      );
      values.topScore =
        values.scores.length > 0 ? Math.max(...values.scores.map((s) => s.score || 0)) : 0;
    } else {
      values.scores = [];
      values.topScore = 0;
    }
    return values;
  }
}

class GameScore extends Model {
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

function initGameModel(sequelize) {
  Game.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      title: {
        type: DataTypes.STRING(150),
        allowNull: false,
      },
      slug: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },
      type: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: "puzzle",
        validate: {
          isIn: { args: [ALLOWED_TYPES], msg: "Invalid game type" },
        },
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: "",
      },
      thumbnail: {
        type: DataTypes.STRING(1000),
        allowNull: true,
        defaultValue: null,
      },
      gameUrl: {
        type: DataTypes.STRING(1000),
        allowNull: false,
        defaultValue: "/games",
      },
      category: {
        type: DataTypes.STRING(80),
        allowNull: false,
      },
      difficulty: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: "Adaptive",
        validate: {
          isIn: { args: [ALLOWED_DIFFICULTIES], msg: "Invalid game difficulty" },
        },
      },
      xpReward: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 40,
        validate: { min: 5, max: 500 },
      },
      rules: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: [],
      },
      playsCount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: { min: 0 },
      },
    },
    {
      sequelize,
      modelName: "Game",
      tableName: "games",
      timestamps: true,
      indexes: [
        { fields: ["type"] },
        { fields: ["category"] },
      ],
      hooks: {
        beforeValidate(game) {
          if (game.slug) {
            game.slug = String(game.slug).trim().toLowerCase();
          }
        },
      },
    }
  );

  GameScore.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      gameId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "games", key: "id" },
        onDelete: "CASCADE",
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "users", key: "id" },
        onDelete: "CASCADE",
      },
      username: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      score: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { min: 0 },
      },
      result: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: "completed",
        validate: {
          isIn: { args: [ALLOWED_RESULTS], msg: "Invalid game result" },
        },
      },
      moves: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: { min: 0 },
      },
      difficulty: {
        type: DataTypes.STRING(40),
        allowNull: false,
        defaultValue: "standard",
      },
      timeSeconds: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: { min: 0 },
      },
      playedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      sequelize,
      modelName: "GameScore",
      tableName: "game_scores",
      timestamps: true,
      indexes: [{ fields: ["gameId", "score", "timeSeconds"] }],
    }
  );

  return { Game, GameScore };
}

module.exports = { Game, GameScore, initGameModel };
