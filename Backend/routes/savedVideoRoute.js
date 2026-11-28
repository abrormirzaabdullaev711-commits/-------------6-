const express = require("express");
const savedVideoController = require("../controllers/savedVideo.controller");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate);

/**
 * @swagger
 * /api/savedVideos:
 *   post:
 *     summary: Save a video or clip to the current user's library
 *     tags: [SavedVideos]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             description: Provide either videoId or clipId (not both)
 *             properties:
 *               videoId: { type: string }
 *               clipId: { type: string }
 *     responses:
 *       201:
 *         description: Saved successfully
 *       400:
 *         description: Validation error
 *       404:
 *         description: Video or clip not found
 *       409:
 *         description: Already saved
 */
router.post("/", savedVideoController.saveVideo);

/**
 * @swagger
 * /api/savedVideos:
 *   get:
 *     summary: List current user's saved videos and clips
 *     tags: [SavedVideos]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of saved video/clip entries
 *       401:
 *         description: Unauthorized
 */
router.get("/", savedVideoController.getSavedVideos);

/**
 * @swagger
 * /api/savedVideos/{id}:
 *   delete:
 *     summary: Remove a saved video/clip entry by saved record ID, video ID, or clip ID
 *     tags: [SavedVideos]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Saved video removed
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Saved record not found
 */
router.delete("/:id", savedVideoController.deleteSavedVideo);

module.exports = router;
