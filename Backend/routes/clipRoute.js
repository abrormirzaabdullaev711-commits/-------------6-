const express = require("express");
const clipController = require("../controllers/clip.controller");
const { authenticate, optionalAuthenticate } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/clips:
 *   post:
 *     summary: Create a new PlayfulEdu vertical clip
 *     tags: [Clips]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [videoUrl, caption]
 *             properties:
 *               videoUrl:
 *                 type: string
 *               thumbnail:
 *                 type: string
 *               caption:
 *                 type: string
 *               duration:
 *                 type: integer
 *               category:
 *                 type: string
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       201:
 *         description: Clip created
 */
router.post("/", authenticate, clipController.createClip);

/**
 * @swagger
 * /api/clips:
 *   get:
 *     summary: List PlayfulEdu vertical clips
 *     tags: [Clips]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [newest, views, likes], default: newest }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200:
 *         description: Paginated list of clips
 */
router.get("/", optionalAuthenticate, clipController.getClips);

/**
 * @swagger
 * /api/clips/search:
 *   get:
 *     summary: Search PlayfulEdu vertical clips
 *     tags: [Clips]
 *     parameters:
 *       - in: query
 *         name: query
 *         schema: { type: string }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Matching clips
 */
router.get("/search", optionalAuthenticate, clipController.getClips);

/**
 * @swagger
 * /api/clips/{id}:
 *   get:
 *     summary: Get clip by ID
 *     tags: [Clips]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Clip details
 */
router.get("/:id", optionalAuthenticate, clipController.getClipById);

/**
 * @swagger
 * /api/clips/{id}:
 *   put:
 *     summary: Update a clip
 *     tags: [Clips]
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
 *               videoUrl:
 *                 type: string
 *               thumbnail:
 *                 type: string
 *               caption:
 *                 type: string
 *               category:
 *                 type: string
 *     responses:
 *       200:
 *         description: Clip updated
 */
router.put("/:id", authenticate, clipController.updateClip);

/**
 * @swagger
 * /api/clips/{id}:
 *   patch:
 *     summary: Partially update a clip
 *     tags: [Clips]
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
 *               videoUrl:
 *                 type: string
 *               thumbnail:
 *                 type: string
 *               caption:
 *                 type: string
 *               category:
 *                 type: string
 *     responses:
 *       200:
 *         description: Clip updated
 */
router.patch("/:id", authenticate, clipController.updateClip);

/**
 * @swagger
 * /api/clips/{id}:
 *   delete:
 *     summary: Delete a clip
 *     tags: [Clips]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Clip deleted
 */
router.delete("/:id", authenticate, clipController.deleteClip);

router.post("/:id/like", authenticate, clipController.toggleClipLike);
router.post("/:id/save", authenticate, clipController.toggleClipSave);
router.post("/:id/view", clipController.incrementClipView);
router.post("/:id/share", clipController.incrementClipShare);

module.exports = router;
