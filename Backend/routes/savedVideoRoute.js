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
 *     responses:
 *       200:
 *         description: Saved items list
 */
router.get("/", savedVideoController.getSavedVideos);

/**
 * @swagger
 * /api/savedVideos/search:
 *   get:
 *     summary: Search current user's saved items
 *     tags: [SavedVideos]
 *     parameters:
 *       - in: query
 *         name: query
 *         schema: { type: string }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Matching saved items
 */
router.get("/search", savedVideoController.searchSavedVideos);

/**
 * @swagger
 * /api/savedVideos/{id}:
 *   get:
 *     summary: Get a saved item by ID
 *     tags: [SavedVideos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Saved item details
 */
router.get("/:id", savedVideoController.getSavedVideoById);

/**
 * @swagger
 * /api/savedVideos/{id}:
 *   put:
 *     summary: Update notes on a saved item
 *     tags: [SavedVideos]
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
 *             required: [notes]
 *             properties:
 *               notes: { type: string }
 *     responses:
 *       200:
 *         description: Updated saved item
 */
router.put("/:id", savedVideoController.updateSavedVideo);

/**
 * @swagger
 * /api/savedVideos/{id}:
 *   delete:
 *     summary: Remove a saved item
 *     tags: [SavedVideos]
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
