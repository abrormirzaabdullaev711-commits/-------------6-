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
 * /api/comments/search:
 *   get:
 *     summary: Search comments
 *     tags: [Comments]
 *     parameters:
 *       - in: query
 *         name: query
 *         schema: { type: string }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Matching comments
 */
router.get("/search", commentController.getComments);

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
 */
router.get("/:id", commentController.getCommentById);

/**
 * @swagger
 * /api/comments:
 *   post:
 *     summary: Add a comment on a video, clip, or game
 *     tags: [Comments]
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
 *   put:
 *     summary: Update a comment
 *     tags: [Comments]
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
 *               text: { type: string }
 *               rating: { type: integer }
 *     responses:
 *       200:
 *         description: Comment updated
 */
router.put("/:id", authenticate, commentController.updateComment);

/**
 * @swagger
 * /api/comments/{id}:
 *   delete:
 *     summary: Delete a comment
 *     tags: [Comments]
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
