const express = require("express");
const conversationController = require("../controllers/conversation.controller");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate);

/**
 * @swagger
 * /api/conversations:
 *   post:
 *     summary: Create or reuse a conversation
 *     tags: [Conversations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               recipientId: { type: string }
 *               participantIds: { type: array, items: { type: string } }
 *     responses:
 *       200:
 *         description: Existing 1-on-1 conversation returned
 *       201:
 *         description: Conversation created
 *       400:
 *         description: Validation error
 *       404:
 *         description: Participant user not found
 */
router.post("/", conversationController.createConversation);

/**
 * @swagger
 * /api/conversations:
 *   get:
 *     summary: List conversations for the current user
 *     tags: [Conversations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of conversations
 */
router.get("/", conversationController.getConversations);

/**
 * @swagger
 * /api/conversations/{id}:
 *   get:
 *     summary: Get conversation details and message history
 *     tags: [Conversations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Conversation with messages
 *       403:
 *         description: Only participants can access
 *       404:
 *         description: Conversation not found
 */
router.get("/:id", conversationController.getConversationById);

module.exports = router;
