const express = require("express");
const messageController = require("../controllers/message.controller");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate);

/**
 * @swagger
 * /api/messages:
 *   post:
 *     summary: Send a message in a conversation
 *     tags: [Messages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [conversationId]
 *             properties:
 *               conversationId: { type: string }
 *               text: { type: string, nullable: true }
 *               imageUrl: { type: string, format: uri, nullable: true }
 *               videoUrl: { type: string, format: uri, nullable: true }
 *     responses:
 *       201:
 *         description: Message sent
 *       400:
 *         description: Validation error
 *       403:
 *         description: Not a participant
 *       404:
 *         description: Conversation not found
 */
router.post("/", messageController.sendMessage);

/**
 * @swagger
 * /api/messages/{conversationId}:
 *   get:
 *     summary: Get all messages in a conversation
 *     tags: [Messages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: conversationId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of messages
 *       403:
 *         description: Not a participant
 *       404:
 *         description: Conversation not found
 */
router.get("/:conversationId", messageController.getMessages);

/**
 * @swagger
 * /api/messages/{id}/read:
 *   patch:
 *     summary: Mark a message as read
 *     tags: [Messages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Message marked as read
 *       403:
 *         description: Not a participant
 *       404:
 *         description: Message not found
 */
router.patch("/:id/read", messageController.markMessageRead);

/**
 * @swagger
 * /api/messages/{id}:
 *   delete:
 *     summary: Delete a message sent by the current user
 *     tags: [Messages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Message deleted
 *       403:
 *         description: Only sender can delete
 *       404:
 *         description: Message not found
 */
router.delete("/:id", messageController.deleteMessage);

module.exports = router;
