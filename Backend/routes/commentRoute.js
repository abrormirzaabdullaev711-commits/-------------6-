const express = require("express");
const commentController = require("../controllers/comment.controller");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/comments:
 *   get:
 *     summary: List comments for a video, clip, or game
 *     tags: [Comments]
 *     parameters:
 *       - in: query
 *         name: videoId
 *         schema: { type: string }
 *       - in: query
 *         name: clipId
 *         schema: { type: string }
 *       - in: query
 *         name: gameId
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Comments list
 */
router.get("/", commentController.getComments);

/**
 * @swagger
 * /api/comments:
 *   post:
 *     summary: Add a comment on a video, clip, or game
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [text]
 *             properties:
 *               text: { type: string }
 *               videoId: { type: string }
 *               clipId: { type: string }
 *               gameId: { type: string }
 *               rating: { type: integer }
 *     responses:
 *       201:
 *         description: Comment created
 */
router.post("/", authenticate, commentController.createComment);

/**
 * @swagger
 * /api/comments/{id}:
 *   delete:
 *     summary: Delete a comment
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Comment deleted
 */
router.delete("/:id", authenticate, commentController.deleteComment);

module.exports = router;
