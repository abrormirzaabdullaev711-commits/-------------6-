const express = require("express");
const userController = require("../controllers/user.controller");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/users/search:
 *   get:
 *     summary: Search users by name, username, bio, or address
 *     tags: [Users]
 *     parameters:
 *       - in: query
 *         name: query
 *         required: true
 *         schema: { type: string, minLength: 1, maxLength: 100 }
 *     responses:
 *       200:
 *         description: Matching users
 *       400:
 *         description: Missing or invalid search query
 */
router.get("/search", userController.searchUsers);

/**
 * @swagger
 * /api/users:
 *   post:
 *     summary: Create a new user
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, email, password]
 *             properties:
 *               name: { type: string }
 *               username: { type: string }
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 6 }
 *               phone: { type: string, nullable: true }
 *               address: { type: string, nullable: true }
 *               profileImage: { type: string, format: uri, nullable: true }
 *               bio: { type: string, nullable: true }
 *               role: { type: string, enum: [user, creator, student, instructor] }
 *     responses:
 *       201:
 *         description: User created
 *       400:
 *         description: Validation error
 *       403:
 *         description: Admin role self-assignment forbidden
 *       409:
 *         description: Email or username already exists
 */
router.post("/", userController.createUser);

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: List all users
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: List of users
 */
router.get("/", userController.getUsers);

/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     summary: Get user profile and content counts by ID
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: User details with counts
 *       400:
 *         description: Invalid user ID
 *       404:
 *         description: User not found
 */
router.get("/:id", userController.getUserById);

/**
 * @swagger
 * /api/users/{id}:
 *   patch:
 *     summary: Update a user profile
 *     tags: [Users]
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
 *               name: { type: string }
 *               username: { type: string }
 *               email: { type: string, format: email }
 *               phone: { type: string, nullable: true }
 *               address: { type: string, nullable: true }
 *               password: { type: string, minLength: 6 }
 *               profileImage: { type: string, format: uri, nullable: true }
 *               bio: { type: string, nullable: true }
 *     responses:
 *       200:
 *         description: Updated user
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: User not found
 *       409:
 *         description: Email or username already in use
 */
router.patch("/:id", authenticate, userController.updateUser);

/**
 * @swagger
 * /api/users/{id}:
 *   delete:
 *     summary: Delete a user account
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: User deleted
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: User not found
 */
router.delete("/:id", authenticate, userController.deleteUser);

module.exports = router;
