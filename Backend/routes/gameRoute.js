const express = require("express");
const gameController = require("../controllers/game.controller");
const { authenticate, authorizeRoles } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/games:
 *   get:
 *     summary: List PlayfulEdu games (Chess, Memory, Math Blitz, Word Scramble, Typing, 2048)
 *     tags: [Games]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: type
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of games
 */
router.get("/", gameController.getGames);

/**
 * @swagger
 * /api/games/search:
 *   get:
 *     summary: Search PlayfulEdu games
 *     tags: [Games]
 *     parameters:
 *       - in: query
 *         name: query
 *         schema: { type: string }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Matching games
 */
router.get("/search", gameController.getGames);

/**
 * @swagger
 * /api/games/{id}:
 *   get:
 *     summary: Get game by ID
 *     tags: [Games]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Game details
 */
router.get("/:id", gameController.getGameById);

/**
 * @swagger
 * /api/games:
 *   post:
 *     summary: Create a game (admin/superadmin)
 *     tags: [Games]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, category]
 *             properties:
 *               title: { type: string }
 *               type: { type: string, enum: [chess, memory, math, word, typing, puzzle] }
 *               description: { type: string }
 *               category: { type: string }
 *               gameUrl: { type: string }
 *     responses:
 *       201:
 *         description: Game created
 */
router.post("/", authenticate, authorizeRoles("admin", "superadmin"), gameController.createGame);

/**
 * @swagger
 * /api/games/{id}:
 *   put:
 *     summary: Update a game (admin/superadmin)
 *     tags: [Games]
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
 *               type: { type: string, enum: [chess, memory, math, word, typing, puzzle] }
 *               description: { type: string }
 *               category: { type: string }
 *               gameUrl: { type: string }
 *     responses:
 *       200:
 *         description: Game updated
 */
router.put("/:id", authenticate, authorizeRoles("admin", "superadmin"), gameController.updateGame);

/**
 * @swagger
 * /api/games/{id}:
 *   patch:
 *     summary: Partially update a game (admin/superadmin)
 *     tags: [Games]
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
 *               type: { type: string, enum: [chess, memory, math, word, typing, puzzle] }
 *               description: { type: string }
 *               category: { type: string }
 *               gameUrl: { type: string }
 *     responses:
 *       200:
 *         description: Game updated
 */
router.patch("/:id", authenticate, authorizeRoles("admin", "superadmin"), gameController.updateGame);

/**
 * @swagger
 * /api/games/{id}:
 *   delete:
 *     summary: Delete a game (admin/superadmin)
 *     tags: [Games]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Game deleted
 */
router.delete("/:id", authenticate, authorizeRoles("admin", "superadmin"), gameController.deleteGame);

/**
 * @swagger
 * /api/games/{id}/score:
 *   post:
 *     summary: Submit a game or Chess match score and earn XP / ELO
 *     tags: [Games]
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
 *             required: [score]
 *             properties:
 *               score: { type: integer }
 *               result: { type: string, enum: [win, loss, draw, completed] }
 *               moves: { type: integer }
 *               difficulty: { type: string }
 *               timeSeconds: { type: integer }
 *     responses:
 *       201:
 *         description: Score recorded
 */
router.post("/:id/score", authenticate, gameController.submitScore);

/**
 * @swagger
 * /api/games/{id}/leaderboard:
 *   get:
 *     summary: Get game leaderboard
 *     tags: [Games]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Leaderboard
 */
router.get("/:id/leaderboard", gameController.getLeaderboard);

module.exports = router;
