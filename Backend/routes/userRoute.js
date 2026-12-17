const express = require("express");
const userController = require("../controllers/user.controller");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new PlayfulEdu account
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
 *               role: { type: string, enum: [student, instructor, user, creator] }
 *               bio: { type: string }
 *     responses:
 *       201:
 *         description: Registration successful
 */
router.post("/register", userController.register);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Log in to PlayfulEdu
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, example: sara@playfuledu.io }
 *               password: { type: string, example: password123 }
 *     responses:
 *       200:
 *         description: Login successful
 */
router.post("/login", userController.login);

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get currently authenticated PlayfulEdu user
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: Current user profile
 */
router.get("/me", authenticate, userController.getMe);

/**
 * @swagger
 * /api/users/leaderboard:
 *   get:
 *     summary: Get top PlayfulEdu learners by XP or Chess ELO rating
 *     tags: [Users]
 *     parameters:
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [xp, chess], default: xp }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Leaderboard list
 */
router.get("/leaderboard", userController.getLeaderboard);

/**
 * @swagger
 * /api/users/search:
 *   get:
 *     summary: Search PlayfulEdu users
 *     tags: [Users]
 *     parameters:
 *       - in: query
 *         name: query
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Matching users
 */
router.get("/search", userController.searchUsers);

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
 *     summary: Get user profile and stats by ID
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: User profile
 */
router.get("/:id", userController.getUserById);

/**
 * @swagger
 * /api/users/{id}:
 *   put:
 *     summary: Update user profile
 *     tags: [Users]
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
 *               bio: { type: string }
 *               profileImage: { type: string }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: Updated user
 */
router.put("/:id", authenticate, userController.updateUser);

/**
 * @swagger
 * /api/users/{id}:
 *   patch:
 *     summary: Partially update user profile
 *     tags: [Users]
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
 *               bio: { type: string }
 *               profileImage: { type: string }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: Updated user
 */
router.patch("/:id", authenticate, userController.updateUser);

/**
 * @swagger
 * /api/users/{id}:
 *   delete:
 *     summary: Delete user account
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: User deleted
 */
router.delete("/:id", authenticate, userController.deleteUser);

module.exports = router;
