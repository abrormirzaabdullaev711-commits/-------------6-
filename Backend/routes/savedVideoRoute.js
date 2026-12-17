const express = require("express");
const savedVideoController = require("../controllers/savedVideo.controller");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate);

/**
 * @swagger
 * /api/savedVideos:
 *   post:
 *     summary: Save a video or clip to the user's library
 *     tags: [SavedVideos]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               videoId: { type: string }
 *               clipId: { type: string }
 *               notes: { type: string }
 *     responses:
 *       201:
 *         description: Saved successfully
 */
router.post("/", savedVideoController.saveVideo);

/**
 * @swagger
 * /api/savedVideos:
 *   get:
 *     summary: List current user's saved items
 *     tags: [SavedVideos]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Saved items list
 */
router.get("/", savedVideoController.getSavedVideos);

/**
 * @swagger
 * /api/savedVideos/{id}:
 *   delete:
 *     summary: Remove a saved item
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
 *         description: Removed
 */
router.delete("/:id", savedVideoController.deleteSavedVideo);

module.exports = router;
