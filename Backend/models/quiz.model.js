const { Model, DataTypes } = require("sequelize");

const ALLOWED_DIFFICULTIES = ["Easy", "Medium", "Hard"];

class Quiz extends Model {
  get _id() {
    return this.id;
  }

  toJSON() {
    const values = { ...this.get({ plain: true }) };
    if (values.id !== undefined) {
      values._id = values.id;
    }
    if (Array.isArray(values.questions)) {
      values.questions = [...values.questions].sort(
        (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)
      );
      values.questionsCount = values.questions.length;
    } else {
      values.questions = [];
      values.questionsCount = 0;
    }
    return values;
  }
}

class QuizQuestion extends Model {
  get _id() {
    return this.id;
  }

  toJSON() {
    const values = { ...this.get({ plain: true }) };
    if (values.id !== undefined) {
      values._id = values.id;
    }
    if (!Array.isArray(values.options)) {
      values.options = [];
    }
    return values;
  }
}

function initQuizModel(sequelize) {
  Quiz.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      title: {
        type: DataTypes.STRING(160),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: "",
      },
      subject: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      difficulty: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: "Medium",
        validate: {
          isIn: { args: [ALLOWED_DIFFICULTIES], msg: "Invalid quiz difficulty" },
        },
      },
      xpReward: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 50,
        validate: { min: 10, max: 500 },
      },
      playsCount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: { min: 0 },
      },
      authorId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "users", key: "id" },
        onDelete: "CASCADE",
      },
    },
    {
      sequelize,
      modelName: "Quiz",
      tableName: "quizzes",
      timestamps: true,
      indexes: [
        { fields: ["subject"] },
        { fields: ["authorId"] },
      ],
    }
  );

  QuizQuestion.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      quizId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "quizzes", key: "id" },
        onDelete: "CASCADE",
      },
      orderIndex: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      prompt: {
        type: DataTypes.STRING(500),
        allowNull: false,
      },
      options: {
        type: DataTypes.JSON,
        allowNull: false,
        validate: {
          validLength(val) {
            if (!Array.isArray(val) || val.length < 2 || val.length > 6) {
              throw new Error("Each question must have between 2 and 6 options");
            }
          },
        },
      },
      correctIndex: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { min: 0 },
      },
      explanation: {
        type: DataTypes.STRING(600),
        allowNull: false,
        defaultValue: "",
      },
    },
    {
      sequelize,
      modelName: "QuizQuestion",
      tableName: "quiz_questions",
      timestamps: true,
      indexes: [{ fields: ["quizId", "orderIndex"] }],
    }
  );

  return { Quiz, QuizQuestion };
}

module.exports = { Quiz, QuizQuestion, initQuizModel };
