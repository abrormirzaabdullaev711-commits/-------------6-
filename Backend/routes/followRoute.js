const express = require("express");
const followController = require("../controllers/follow.controller");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/follow/{userId}:
 *   post:
 *     summary: Follow a user
 *     tags: [Follows]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       201:
 *         description: Followed user
 *       400:
 *         description: Invalid user ID or self-follow attempt
 *       404:
 *         description: User not found
 *       409:
 *         description: Already following
 */
router.post("/follow/:userId", authenticate, followController.followUser);

/**
 * @swagger
 * /api/follow/{userId}:
 *   delete:
 *     summary: Unfollow a user
 *     tags: [Follows]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Unfollowed user
 *       404:
 *         description: Follow relationship not found
 */
router.delete("/follow/:userId", authenticate, followController.unfollowUser);

/**
 * @swagger
 * /api/followers/{userId}:
 *   get:
 *     summary: Get followers of a user
 *     tags: [Follows]
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of follower users
 *       404:
 *         description: User not found
 */
router.get("/followers/:userId", followController.getFollowers);

/**
 * @swagger
 * /api/following/{userId}:
 *   get:
 *     summary: Get users followed by a user
 *     tags: [Follows]
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of followed users
 *       404:
 *         description: User not found
 */
router.get("/following/:userId", followController.getFollowing);

module.exports = router;
