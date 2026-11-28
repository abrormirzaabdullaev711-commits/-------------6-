const express = require("express");
const reelController = require("../controllers/reel.controller");
const { authenticate, optionalAuthenticate } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/reels:
 *   post:
 *     summary: Create a new short-form reel (<= 180 seconds)
 *     tags: [Reels]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, videoUrl]
 *             properties:
 *               title: { type: string }
 *               description: { type: string, nullable: true }
 *               videoUrl: { type: string, format: uri }
 *               thumbnail: { type: string, format: uri, nullable: true }
 *               subject: { type: string, nullable: true }
 *               category: { type: string, nullable: true }
 *               duration: { type: integer, minimum: 1, maximum: 180, nullable: true }
 *     responses:
 *       201:
 *         description: Reel created
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 */
router.post("/", authenticate, reelController.createReel);

/**
 * @swagger
 * /api/reels:
 *   get:
 *     summary: List reels with optional filtering and pagination
 *     tags: [Reels]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: author
 *         schema: { type: string }
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [newest, views, most_viewed, most-viewed], default: newest }
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 10 }
 *     responses:
 *       200:
 *         description: Paginated list of reels
 */
router.get("/", optionalAuthenticate, reelController.getReels);

/**
 * @swagger
 * /api/reels/{id}:
 *   get:
 *     summary: Get reel by ID and increment views
 *     tags: [Reels]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Reel details
 *       404:
 *         description: Reel not found
 */
router.get("/:id", optionalAuthenticate, reelController.getReelById);

/**
 * @swagger
 * /api/reels/{id}:
 *   delete:
 *     summary: Delete a reel (owner or moderator)
 *     tags: [Reels]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Reel deleted
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Reel not found
 */
router.delete("/:id", authenticate, reelController.deleteReel);

module.exports = router;
