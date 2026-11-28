const express = require("express");
const clipController = require("../controllers/clip.controller");
const { authenticate, optionalAuthenticate } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/clips:
 *   post:
 *     summary: Create a new short clip
 *     tags: [Clips]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [videoUrl, caption]
 *             properties:
 *               videoUrl: { type: string, format: uri }
 *               thumbnail: { type: string, format: uri, nullable: true }
 *               caption: { type: string, minLength: 1, maxLength: 2200 }
 *               duration: { type: integer, minimum: 1, maximum: 300, nullable: true }
 *               category: { type: string, nullable: true }
 *               tags: { type: array, items: { type: string } }
 *     responses:
 *       201:
 *         description: Clip created
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 */
router.post("/", authenticate, clipController.createClip);

/**
 * @swagger
 * /api/clips/feed:
 *   get:
 *     summary: Get clips from followed creators and self
 *     tags: [Clips]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 50, default: 10 }
 *     responses:
 *       200:
 *         description: Following clips feed
 *       401:
 *         description: Unauthorized
 */
router.get("/feed", authenticate, clipController.getFollowingClips);

/**
 * @swagger
 * /api/clips:
 *   get:
 *     summary: List short clips with search, category, sorting, and pagination
 *     tags: [Clips]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: owner
 *         schema: { type: string }
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [newest, views, likes], default: newest }
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 50, default: 10 }
 *     responses:
 *       200:
 *         description: Paginated list of clips
 */
router.get("/", optionalAuthenticate, clipController.getClips);

/**
 * @swagger
 * /api/clips/{id}:
 *   get:
 *     summary: Get a clip by ID (increments view unless noView=true)
 *     tags: [Clips]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: noView
 *         schema: { type: string, enum: ["true", "false"] }
 *     responses:
 *       200:
 *         description: Clip details
 *       404:
 *         description: Clip not found
 */
router.get("/:id", optionalAuthenticate, clipController.getClipById);

/**
 * @swagger
 * /api/clips/{id}:
 *   patch:
 *     summary: Update a clip (owner or moderator)
 *     tags: [Clips]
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
 *               videoUrl: { type: string, format: uri }
 *               thumbnail: { type: string, format: uri, nullable: true }
 *               caption: { type: string }
 *               duration: { type: integer, nullable: true }
 *               category: { type: string }
 *               tags: { type: array, items: { type: string } }
 *     responses:
 *       200:
 *         description: Clip updated
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Clip not found
 */
router.patch("/:id", authenticate, clipController.updateClip);

/**
 * @swagger
 * /api/clips/{id}:
 *   delete:
 *     summary: Delete a clip (owner or moderator)
 *     tags: [Clips]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Clip deleted
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Clip not found
 */
router.delete("/:id", authenticate, clipController.deleteClip);

/**
 * @swagger
 * /api/clips/{id}/like:
 *   post:
 *     summary: Toggle like on a clip
 *     tags: [Clips]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Clip unliked
 *       201:
 *         description: Clip liked
 *       404:
 *         description: Clip not found
 */
router.post("/:id/like", authenticate, clipController.toggleClipLike);

/**
 * @swagger
 * /api/clips/{id}/save:
 *   post:
 *     summary: Toggle save/bookmark on a clip
 *     tags: [Clips]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Clip unsaved
 *       201:
 *         description: Clip saved
 *       404:
 *         description: Clip not found
 */
router.post("/:id/save", authenticate, clipController.toggleClipSave);

/**
 * @swagger
 * /api/clips/{id}/view:
 *   post:
 *     summary: Increment view count for a clip
 *     tags: [Clips]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Updated view count
 *       404:
 *         description: Clip not found
 */
router.post("/:id/view", clipController.incrementClipView);

/**
 * @swagger
 * /api/clips/{id}/share:
 *   post:
 *     summary: Increment share count for a clip
 *     tags: [Clips]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Updated share count
 *       404:
 *         description: Clip not found
 */
router.post("/:id/share", clipController.incrementClipShare);

/**
 * @swagger
 * /api/clips/{id}/comments:
 *   get:
 *     summary: Get comments for a clip
 *     tags: [Clips]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of comments on the clip
 *       404:
 *         description: Clip not found
 */
router.get("/:id/comments", clipController.getClipComments);

/**
 * @swagger
 * /api/clips/{id}/comments:
 *   post:
 *     summary: Add a comment to a clip
 *     tags: [Clips]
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
 *               text: { type: string, minLength: 1, maxLength: 2000 }
 *     responses:
 *       201:
 *         description: Comment added
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Clip not found
 */
router.post("/:id/comments", authenticate, clipController.addClipComment);

module.exports = router;
