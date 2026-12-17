const express = require("express");
const videoController = require("../controllers/video.controller");
const { authenticate, optionalAuthenticate } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/videos:
 *   post:
 *     summary: Create a new PlayfulEdu video lesson
 *     tags: [Videos]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, videoUrl]
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               videoUrl:
 *                 type: string
 *               thumbnail:
 *                 type: string
 *               subject:
 *                 type: string
 *               category:
 *                 type: string
 *               level:
 *                 type: string
 *                 enum: [Beginner, Intermediate, Advanced]
 *               duration:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Video created
 */
router.post("/", authenticate, videoController.createVideo);

/**
 * @swagger
 * /api/videos:
 *   get:
 *     summary: List PlayfulEdu video lessons with search, filters, and pagination
 *     tags: [Videos]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: subject
 *         schema: { type: string }
 *       - in: query
 *         name: level
 *         schema: { type: string }
 *       - in: query
 *         name: author
 *         schema: { type: string }
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [newest, views, likes], default: newest }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 9 }
 *     responses:
 *       200:
 *         description: Paginated list of videos
 */
router.get("/", optionalAuthenticate, videoController.getVideos);

/**
 * @swagger
 * /api/videos/search:
 *   get:
 *     summary: Search PlayfulEdu video lessons
 *     tags: [Videos]
 *     parameters:
 *       - in: query
 *         name: query
 *         schema: { type: string }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Matching videos
 */
router.get("/search", optionalAuthenticate, videoController.getVideos);

/**
 * @swagger
 * /api/videos/{id}:
 *   get:
 *     summary: Get video details by ID
 *     tags: [Videos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Video details
 */
router.get("/:id", optionalAuthenticate, videoController.getVideoById);

/**
 * @swagger
 * /api/videos/{id}:
 *   put:
 *     summary: Update a video lesson
 *     tags: [Videos]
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
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               videoUrl:
 *                 type: string
 *               thumbnail:
 *                 type: string
 *               subject:
 *                 type: string
 *               level:
 *                 type: string
 *     responses:
 *       200:
 *         description: Video updated
 */
router.put("/:id", authenticate, videoController.updateVideo);

/**
 * @swagger
 * /api/videos/{id}:
 *   patch:
 *     summary: Partially update a video lesson
 *     tags: [Videos]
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
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               videoUrl:
 *                 type: string
 *               thumbnail:
 *                 type: string
 *               subject:
 *                 type: string
 *               level:
 *                 type: string
 *     responses:
 *       200:
 *         description: Video updated
 */
router.patch("/:id", authenticate, videoController.updateVideo);

/**
 * @swagger
 * /api/videos/{id}:
 *   delete:
 *     summary: Delete a video lesson
 *     tags: [Videos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Video deleted
 */
router.delete("/:id", authenticate, videoController.deleteVideo);

/**
 * @swagger
 * /api/videos/{id}/like:
 *   post:
 *     summary: Toggle like on a video lesson
 *     tags: [Videos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Like toggled
 */
router.post("/:id/like", authenticate, videoController.toggleVideoLike);

module.exports = router;
