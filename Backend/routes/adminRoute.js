const express = require("express");
const adminController = require("../controllers/admin.controller");
const { authenticate, authorizeRoles } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate, authorizeRoles("admin", "superadmin"));

/**
 * @swagger
 * /api/admin/stats:
 *   get:
 *     summary: Get platform dashboard statistics (admin/superadmin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Platform counts and pending reports
 *       403:
 *         description: Forbidden
 */
router.get("/stats", adminController.getDashboardStats);

/**
 * @swagger
 * /api/admin/users:
 *   get:
 *     summary: List users with filtering and pagination (admin/superadmin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: role
 *         schema: { type: string }
 *       - in: query
 *         name: isBanned
 *         schema: { type: string, enum: ["true", "false"] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Paginated list of users
 */
router.get("/users", adminController.getAllUsers);

/**
 * @swagger
 * /api/admin/users/{id}/ban:
 *   patch:
 *     summary: Ban or unban a user (admin/superadmin)
 *     tags: [Admin]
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
 *             required: [isBanned]
 *             properties:
 *               isBanned: { type: boolean }
 *               banReason: { type: string, nullable: true }
 *     responses:
 *       200:
 *         description: User ban status updated
 *       403:
 *         description: Forbidden
 *       404:
 *         description: User not found
 */
router.patch("/users/:id/ban", adminController.banUser);

/**
 * @swagger
 * /api/admin/users/{id}/role:
 *   patch:
 *     summary: Update a user's role (superadmin only)
 *     tags: [Admin]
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
 *             required: [role]
 *             properties:
 *               role: { type: string, enum: [user, creator, student, instructor, admin, superadmin] }
 *     responses:
 *       200:
 *         description: User role updated
 *       403:
 *         description: Only superadmin can update roles
 *       404:
 *         description: User not found
 */
router.patch("/users/:id/role", authorizeRoles("superadmin"), adminController.updateUserRole);

/**
 * @swagger
 * /api/admin/content/{targetType}/{id}:
 *   delete:
 *     summary: Delete reported or violating content (admin/superadmin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: targetType
 *         required: true
 *         schema: { type: string, enum: [video, clip, post, comment] }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Content deleted by moderator
 *       404:
 *         description: Content not found
 */
router.delete("/content/:targetType/:id", adminController.deleteContent);

/**
 * @swagger
 * /api/admin/reports:
 *   get:
 *     summary: List abuse reports (admin/superadmin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, reviewed, resolved, dismissed] }
 *       - in: query
 *         name: targetType
 *         schema: { type: string, enum: [user, video, clip, post, comment] }
 *     responses:
 *       200:
 *         description: List of reports
 */
router.get("/reports", adminController.getReports);

/**
 * @swagger
 * /api/admin/reports/{id}:
 *   patch:
 *     summary: Review and update a report status (admin/superadmin)
 *     tags: [Admin]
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
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [pending, reviewed, resolved, dismissed] }
 *               moderatorNote: { type: string, nullable: true }
 *     responses:
 *       200:
 *         description: Report updated
 *       404:
 *         description: Report not found
 */
router.patch("/reports/:id", adminController.reviewReport);

module.exports = router;
