const { Quiz, User } = require("../models");
const {
  validateQuizCreate,
  validateQuizUpdate,
  validateQuizSubmit,
  validateQuizQuery,
} = require("../validation/quizValidation");
const { validateIdParam } = require("../validation/userValidation");
const { AUTHOR_SELECT, sendSafeError, escapeRegex } = require("../utils/controllerHelpers");

exports.createQuiz = async (req, res) => {
  const { error } = validateQuizCreate(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  try {
    const quiz = await Quiz.create({
      title: req.body.title.trim(),
      description: req.body.description ? req.body.description.trim() : "",
      subject: req.body.subject.trim(),
      difficulty: req.body.difficulty || "Medium",
      xpReward: req.body.xpReward || 50,
      questions: req.body.questions,
      author: req.user._id,
    });

    await User.findByIdAndUpdate(req.user._id, {
      $inc: { xp: 25 },
      $addToSet: { badges: "Quiz Architect" },
    });

    const populated = await Quiz.findById(quiz._id).populate("author", AUTHOR_SELECT);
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
    const filter = {};
    const searchTerm = (value.search || value.query || "").trim();
    if (searchTerm) {
      const regex = new RegExp(escapeRegex(searchTerm), "i");
      filter.$or = [{ title: regex }, { description: regex }, { subject: regex }];
    }
    if (value.subject && value.subject.trim() && value.subject.toLowerCase() !== "all") {
      filter.subject = new RegExp(`^${escapeRegex(value.subject.trim())}$`, "i");
    }
    if (value.difficulty && value.difficulty !== "All") {
      filter.difficulty = value.difficulty;
    }

    const quizzes = await Quiz.find(filter)
      .populate("author", AUTHOR_SELECT)
      .sort({ createdAt: -1 });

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
    const quiz = await Quiz.findById(req.params.id).populate("author", AUTHOR_SELECT);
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
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found." });
    }

    const { answers } = req.body;
    let correctCount = 0;
    const review = quiz.questions.map((q, index) => {
      const selectedIndex = answers[index] ?? -1;
      const isCorrect = selectedIndex === q.correctIndex;
      if (isCorrect) correctCount += 1;
      return {
        questionId: q._id,
        selectedIndex,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation || "",
      };
    });

    const totalQuestions = quiz.questions.length;
    const percentage = Math.round((correctCount / totalQuestions) * 100);
    const xpEarned = Math.max(10, Math.round((correctCount / totalQuestions) * quiz.xpReward));

    quiz.playsCount += 1;
    await quiz.save();

    let updatedUser = null;
    if (req.user) {
      const updateOps = { $inc: { xp: xpEarned } };
      if (percentage === 100) {
        updateOps.$addToSet = { badges: "Quiz Ace 100%" };
      }
      updatedUser = await User.findByIdAndUpdate(req.user._id, updateOps, {
        returnDocument: "after",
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
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found." });
    }

    const isMod = req.user.role === "admin" || req.user.role === "superadmin";
    if (quiz.author.toString() !== req.user._id.toString() && !isMod) {
      return res.status(403).json({ message: "Only the quiz author can update this quiz." });
    }

    quiz.set(req.body);
    await quiz.save();
    await quiz.populate("author", AUTHOR_SELECT);

    return res.status(200).json({ quiz });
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
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found." });
    }

    const isMod = req.user.role === "admin" || req.user.role === "superadmin";
    if (quiz.author.toString() !== req.user._id.toString() && !isMod) {
      return res.status(403).json({ message: "Only the quiz author can delete this quiz." });
    }

    await Quiz.deleteOne({ _id: quiz._id });
    return res.status(200).json({ message: "Quiz deleted successfully." });
  } catch (err) {
    return sendSafeError(res, err);
  }
};
