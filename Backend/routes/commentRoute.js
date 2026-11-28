const express = require("express");
const commentController = require("../controllers/comment.controller");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/comments:
 *   post:
 *     summary: Create a comment on a clip, video, or post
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
 *               text: { type: string, minLength: 1, maxLength: 2000 }
 *               clipId: { type: string, nullable: true }
 *               videoId: { type: string, nullable: true }
 *               postId: { type: string, nullable: true }
 *     responses:
 *       201:
 *         description: Comment created
 *       400:
 *         description: Validation error
 *       404:
 *         description: Target content not found
 */
router.post("/", authenticate, commentController.createComment);

/**
 * @swagger
 * /api/comments:
 *   get:
 *     summary: List comments filtered by clipId, videoId, or postId
 *     tags: [Comments]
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
 *     responses:
 *       200:
 *         description: List of comments
 */
router.get("/", commentController.getComments);

/**
 * @swagger
 * /api/comments/{id}:
 *   get:
 *     summary: Get a comment by ID
 *     tags: [Comments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Comment details
 *       404:
 *         description: Comment not found
 */
router.get("/:id", commentController.getCommentById);

/**
 * @swagger
 * /api/comments/{id}:
 *   patch:
 *     summary: Update a comment owned by the current user
 *     tags: [Comments]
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
 *             required: [text]
 *             properties:
 *               text: { type: string }
 *     responses:
 *       200:
 *         description: Comment updated
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Comment not found
 */
router.patch("/:id", authenticate, commentController.updateComment);

/**
 * @swagger
 * /api/comments/{id}:
 *   delete:
 *     summary: Delete a comment (owner or moderator)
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
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Comment not found
 */
router.delete("/:id", authenticate, commentController.deleteComment);

module.exports = router;
