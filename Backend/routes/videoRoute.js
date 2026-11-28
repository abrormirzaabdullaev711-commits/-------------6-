const express = require("express");
const videoController = require("../controllers/video.controller");
const { authenticate, optionalAuthenticate } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/videos:
 *   post:
 *     summary: Create a new educational video
 *     tags: [Videos]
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
 *               title: { type: string, minLength: 2, maxLength: 200 }
 *               description: { type: string, nullable: true }
 *               videoUrl: { type: string, format: uri }
 *               thumbnail: { type: string, format: uri, nullable: true }
 *               subject: { type: string, nullable: true }
 *               category: { type: string, nullable: true }
 *               type: { type: string, enum: [video, reel], default: video }
 *               duration: { type: integer, minimum: 1, nullable: true }
 *     responses:
 *       201:
 *         description: Video created
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 */
router.post("/", authenticate, videoController.createVideo);

/**
 * @swagger
 * /api/videos/feed:
 *   get:
 *     summary: Get videos from followed creators and self
 *     tags: [Videos]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [video, reel, all] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 10 }
 *     responses:
 *       200:
 *         description: Following video feed
 *       401:
 *         description: Unauthorized
 */
router.get("/feed", authenticate, videoController.getFollowingFeed);

/**
 * @swagger
 * /api/videos:
 *   get:
 *     summary: List videos with search, filters, sorting, and pagination
 *     tags: [Videos]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: subject
 *         schema: { type: string }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [video, reel, all] }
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
 *         description: Paginated list of videos
 */
router.get("/", optionalAuthenticate, videoController.getVideos);

/**
 * @swagger
 * /api/videos/{id}:
 *   get:
 *     summary: Get video details by ID and increment view count
 *     tags: [Videos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Video details
 *       400:
 *         description: Invalid video ID
 *       404:
 *         description: Video not found
 */
router.get("/:id", optionalAuthenticate, videoController.getVideoById);

/**
 * @swagger
 * /api/videos/{id}:
 *   patch:
 *     summary: Update a video owned by the current user
 *     tags: [Videos]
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
 *               videoUrl: { type: string, format: uri }
 *               thumbnail: { type: string, format: uri, nullable: true }
 *               subject: { type: string }
 *               category: { type: string }
 *               type: { type: string, enum: [video, reel] }
 *               duration: { type: integer, nullable: true }
 *     responses:
 *       200:
 *         description: Video updated
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Only the video owner can update this video
 *       404:
 *         description: Video not found
 */
router.patch("/:id", authenticate, videoController.updateVideo);

/**
 * @swagger
 * /api/videos/{id}:
 *   delete:
 *     summary: Delete a video (owner or moderator)
 *     tags: [Videos]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Video deleted
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Video not found
 */
router.delete("/:id", authenticate, videoController.deleteVideo);

module.exports = router;
