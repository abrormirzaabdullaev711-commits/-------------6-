const express = require("express");
const quizController = require("../controllers/quiz.controller");
const { authenticate, optionalAuthenticate } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/quizzes:
 *   get:
 *     summary: List interactive PlayfulEdu quizzes
 *     tags: [Quizzes]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: subject
 *         schema: { type: string }
 *       - in: query
 *         name: difficulty
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of quizzes
 */
router.get("/", quizController.getQuizzes);

/**
 * @swagger
 * /api/quizzes/search:
 *   get:
 *     summary: Search interactive PlayfulEdu quizzes
 *     tags: [Quizzes]
 *     parameters:
 *       - in: query
 *         name: query
 *         schema: { type: string }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Matching quizzes
 */
router.get("/search", quizController.getQuizzes);

/**
 * @swagger
 * /api/quizzes/{id}:
 *   get:
 *     summary: Get quiz details by ID
 *     tags: [Quizzes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Quiz details
 */
router.get("/:id", quizController.getQuizById);

/**
 * @swagger
 * /api/quizzes:
 *   post:
 *     summary: Create a new interactive quiz
 *     tags: [Quizzes]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, subject, questions]
 *             properties:
 *               title: { type: string }
 *               description: { type: string }
 *               subject: { type: string }
 *               difficulty: { type: string, enum: [Easy, Medium, Hard] }
 *               xpReward: { type: integer }
 *     responses:
 *       201:
 *         description: Quiz created
 */
router.post("/", authenticate, quizController.createQuiz);

/**
 * @swagger
 * /api/quizzes/{id}:
 *   put:
 *     summary: Update an interactive quiz
 *     tags: [Quizzes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string }
 *               description: { type: string }
 *               subject: { type: string }
 *               difficulty: { type: string, enum: [Easy, Medium, Hard] }
 *               xpReward: { type: integer }
 *     responses:
 *       200:
 *         description: Quiz updated
 */
router.put("/:id", authenticate, quizController.updateQuiz);

/**
 * @swagger
 * /api/quizzes/{id}/submit:
 *   post:
 *     summary: Submit answers to a quiz and earn XP
 *     tags: [Quizzes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [answers]
 *             properties:
 *               answers:
 *                 type: array
 *                 items:
 *                   type: integer
 *     responses:
 *       200:
 *         description: Quiz results and XP earned
 */
router.post("/:id/submit", optionalAuthenticate, quizController.submitQuiz);

/**
 * @swagger
 * /api/quizzes/{id}:
 *   delete:
 *     summary: Delete a quiz
 *     tags: [Quizzes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Quiz deleted
 */
router.delete("/:id", authenticate, quizController.deleteQuiz);

module.exports = router;
