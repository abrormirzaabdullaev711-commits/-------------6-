const express = require("express");
const adminController = require("../controllers/admin.controller");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/reports:
 *   post:
 *     summary: Submit an abuse report for a user or content item
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [targetType, targetId, reason]
 *             properties:
 *               targetType: { type: string, enum: [user, video, clip, post, comment] }
 *               targetId: { type: string }
 *               reason: { type: string, minLength: 3, maxLength: 255 }
 *               description: { type: string, nullable: true }
 *     responses:
 *       201:
 *         description: Report submitted
 *       400:
 *         description: Validation error
 *       404:
 *         description: Target not found
 */
router.post("/", authenticate, adminController.createReport);

module.exports = router;
