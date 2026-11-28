const express = require("express");
const likeController = require("../controllers/like.controller");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/likes:
 *   get:
 *     summary: Get likes and like count for a target item
 *     tags: [Likes]
 *     parameters:
 *       - in: query
 *         name: clipId
 *         schema: { type: string }
 *       - in: query
 *         name: videoId
 *         schema: { type: string }
 *       - in: query
 *         name: postId
 *         schema: { type: string }
 *       - in: query
 *         name: commentId
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Likes count and list of likes
 *       400:
 *         description: Must specify at least one target ID
 */
router.get("/", likeController.getLikes);

/**
 * @swagger
 * /api/likes/toggle:
 *   post:
 *     summary: Toggle like on a clip, video, post, or comment
 *     tags: [Likes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             description: Provide exactly one of clipId, videoId, postId, or commentId
 *             properties:
 *               clipId: { type: string }
 *               videoId: { type: string }
 *               postId: { type: string }
 *               commentId: { type: string }
 *     responses:
 *       200:
 *         description: Unliked
 *       201:
 *         description: Liked
 *       400:
 *         description: Validation error
 *       404:
 *         description: Target not found
 */
router.post("/toggle", authenticate, likeController.toggleLike);

/**
 * @swagger
 * /api/likes:
 *   post:
 *     summary: Toggle like on a clip, video, post, or comment (alias of /api/likes/toggle)
 *     tags: [Likes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               clipId: { type: string }
 *               videoId: { type: string }
 *               postId: { type: string }
 *               commentId: { type: string }
 *     responses:
 *       200:
 *         description: Unliked
 *       201:
 *         description: Liked
 */
router.post("/", authenticate, likeController.toggleLike);

module.exports = router;
