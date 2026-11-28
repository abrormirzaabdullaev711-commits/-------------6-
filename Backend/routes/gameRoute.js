const express = require("express");
const gameController = require("../controllers/game.controller");
const { authenticate, authorizeRoles } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/games:
 *   post:
 *     summary: Create a mini-game (admin/superadmin only)
 *     tags: [Games]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, gameUrl, category]
 *             properties:
 *               title: { type: string }
 *               description: { type: string, nullable: true }
 *               thumbnail: { type: string, format: uri, nullable: true }
 *               gameUrl: { type: string, format: uri }
 *               category: { type: string }
 *     responses:
 *       201:
 *         description: Game created
 *       403:
 *         description: Forbidden
 */
router.post("/", authenticate, authorizeRoles("admin", "superadmin"), gameController.createGame);

/**
 * @swagger
 * /api/games:
 *   get:
 *     summary: List mini-games
 *     tags: [Games]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 12 }
 *     responses:
 *       200:
 *         description: Paginated list of games
 */
router.get("/", gameController.getGames);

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
 *       404:
 *         description: Game not found
 */
router.get("/:id", gameController.getGameById);

/**
 * @swagger
 * /api/games/{id}:
 *   patch:
 *     summary: Update a mini-game (admin/superadmin only)
 *     tags: [Games]
 *     security:
 *       - bearerAuth: []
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
 *               thumbnail: { type: string, format: uri }
 *               gameUrl: { type: string, format: uri }
 *               category: { type: string }
 *     responses:
 *       200:
 *         description: Game updated
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Game not found
 */
router.patch("/:id", authenticate, authorizeRoles("admin", "superadmin"), gameController.updateGame);

/**
 * @swagger
 * /api/games/{id}:
 *   delete:
 *     summary: Delete a mini-game (admin/superadmin only)
 *     tags: [Games]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Game deleted
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Game not found
 */
router.delete("/:id", authenticate, authorizeRoles("admin", "superadmin"), gameController.deleteGame);

/**
 * @swagger
 * /api/games/{id}/score:
 *   post:
 *     summary: Submit a score for a mini-game
 *     tags: [Games]
 *     security:
 *       - bearerAuth: []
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
 *               score: { type: integer, minimum: 0 }
 *     responses:
 *       201:
 *         description: Score recorded
 *       404:
 *         description: Game not found
 */
router.post("/:id/score", authenticate, gameController.submitScore);

/**
 * @swagger
 * /api/games/{id}/leaderboard:
 *   get:
 *     summary: Get top scores leaderboard for a mini-game
 *     tags: [Games]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 50, default: 10 }
 *     responses:
 *       200:
 *         description: Game leaderboard
 *       404:
 *         description: Game not found
 */
router.get("/:id/leaderboard", gameController.getLeaderboard);

module.exports = router;
