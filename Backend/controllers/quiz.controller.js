const { Op } = require("sequelize");
const { sequelize, Quiz, QuizQuestion, User } = require("../models");
const {
  validateQuizCreate,
  validateQuizUpdate,
  validateQuizSubmit,
  validateQuizQuery,
} = require("../validation/quizValidation");
const { validateIdParam } = require("../validation/userValidation");
const {
  AUTHOR_ATTRIBUTES,
  sendSafeError,
  lowerLike,
  lowerEquals,
  awardUserProgress,
} = require("../utils/controllerHelpers");

const QUIZ_INCLUDE = [
  { model: User, as: "author", attributes: AUTHOR_ATTRIBUTES },
  {
    model: QuizQuestion,
    as: "questions",
    separate: true,
    order: [["orderIndex", "ASC"]],
  },
];

exports.createQuiz = async (req, res) => {
  const { error } = validateQuizCreate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const createdQuiz = await sequelize.transaction(async (transaction) => {
      const quiz = await Quiz.create(
        {
          title: req.body.title.trim(),
          description: req.body.description ? req.body.description.trim() : "",
          subject: req.body.subject.trim(),
          difficulty: req.body.difficulty || "Medium",
          xpReward: req.body.xpReward || 50,
          authorId: req.user.id,
        },
        { transaction }
      );

      const questionRows = req.body.questions.map((q, index) => ({
        quizId: quiz.id,
        orderIndex: index,
        prompt: q.prompt.trim(),
        options: q.options.map((opt) => opt.trim()),
        correctIndex: q.correctIndex,
        explanation: q.explanation ? q.explanation.trim() : "",
      }));

      await QuizQuestion.bulkCreate(questionRows, { transaction });

      await awardUserProgress(User, req.user.id, {
        xpDelta: 25,
        addBadge: "Quiz Architect",
        transaction,
      });

      return quiz;
    });

    const populated = await Quiz.findByPk(createdQuiz.id, { include: QUIZ_INCLUDE });
    return res.status(201).json({ quiz: populated });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getQuizzes = async (req, res) => {
  const { error, value } = validateQuizQuery(req.query);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const conditions = [];
    const searchTerm = (value.search || value.query || "").trim();
    if (searchTerm) {
      conditions.push({
        [Op.or]: [
          lowerLike("Quiz.title", searchTerm),
          lowerLike("Quiz.description", searchTerm),
          lowerLike("Quiz.subject", searchTerm),
        ],
      });
    }
    if (value.subject && value.subject.trim() && value.subject.toLowerCase() !== "all") {
      conditions.push(lowerEquals("Quiz.subject", value.subject));
    }
    if (value.difficulty && value.difficulty !== "All") {
      conditions.push({ difficulty: value.difficulty });
    }

    const where = conditions.length > 0 ? { [Op.and]: conditions } : {};
    const quizzes = await Quiz.findAll({
      where,
      include: QUIZ_INCLUDE,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({ quizzes });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.getQuizById = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const quiz = await Quiz.findByPk(req.params.id, { include: QUIZ_INCLUDE });
    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found." });
    }
    return res.status(200).json({ quiz });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.submitQuiz = async (req, res) => {
  const { error: paramError } = validateIdParam(req.params);
  if (paramError) {
    return res.status(400).json({ message: paramError.details[0].message });
  }
  const { error } = validateQuizSubmit(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const quiz = await Quiz.findByPk(req.params.id, {
      include: [
        {
          model: QuizQuestion,
          as: "questions",
          separate: true,
          order: [["orderIndex", "ASC"]],
        },
      ],
    });
    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found." });
    }

    const questions = quiz.questions || [];
    const { answers } = req.body;
    let correctCount = 0;
    const review = questions.map((q, index) => {
      const selectedIndex = answers[index] ?? -1;
      const isCorrect = selectedIndex === q.correctIndex;
      if (isCorrect) correctCount += 1;
      return {
        questionId: q.id,
        selectedIndex,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation || "",
      };
    });

    const totalQuestions = questions.length;
    const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const xpEarned =
      totalQuestions > 0
        ? Math.max(10, Math.round((correctCount / totalQuestions) * quiz.xpReward))
        : 10;

    await Quiz.increment("playsCount", { by: 1, where: { id: quiz.id } });

    let updatedUser = null;
    if (req.user) {
      updatedUser = await awardUserProgress(User, req.user.id, {
        xpDelta: xpEarned,
        addBadge: percentage === 100 ? "Quiz Ace 100%" : null,
      });
    }

    return res.status(200).json({
      correctCount,
      totalQuestions,
      percentage,
      xpEarned,
      review,
      user: updatedUser ? updatedUser.toJSON() : null,
    });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.updateQuiz = async (req, res) => {
  const { error: paramError } = validateIdParam(req.params);
  if (paramError) {
    return res.status(400).json({ message: paramError.details[0].message });
  }
  const { error } = validateQuizUpdate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const quiz = await Quiz.findByPk(req.params.id);
    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found." });
    }

    const isMod = req.user.role === "admin" || req.user.role === "superadmin";
    if (String(quiz.authorId) !== String(req.user.id) && !isMod) {
      return res.status(403).json({ message: "Only the quiz author can update this quiz." });
    }

    await sequelize.transaction(async (transaction) => {
      const allowedFields = ["title", "description", "subject", "difficulty", "xpReward"];
      for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
          quiz[field] =
            typeof req.body[field] === "string" ? req.body[field].trim() : req.body[field];
        }
      }
      await quiz.save({ transaction });

      if (Array.isArray(req.body.questions)) {
        await QuizQuestion.destroy({ where: { quizId: quiz.id }, transaction });
        await QuizQuestion.bulkCreate(
          req.body.questions.map((q, index) => ({
            quizId: quiz.id,
            orderIndex: index,
            prompt: q.prompt.trim(),
            options: q.options.map((opt) => opt.trim()),
            correctIndex: q.correctIndex,
            explanation: q.explanation ? q.explanation.trim() : "",
          })),
          { transaction }
        );
      }
    });

    const populated = await Quiz.findByPk(quiz.id, { include: QUIZ_INCLUDE });
    return res.status(200).json({ quiz: populated });
  } catch (err) {
    return sendSafeError(res, err);
  }
};

exports.deleteQuiz = async (req, res) => {
  const { error } = validateIdParam(req.params);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const quiz = await Quiz.findByPk(req.params.id);
    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found." });
    }

    const isMod = req.user.role === "admin" || req.user.role === "superadmin";
    if (String(quiz.authorId) !== String(req.user.id) && !isMod) {
      return res.status(403).json({ message: "Only the quiz author can delete this quiz." });
    }

    await quiz.destroy();
    return res.status(200).json({ message: "Quiz deleted successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
