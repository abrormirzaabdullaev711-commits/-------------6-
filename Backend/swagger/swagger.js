const path = require("path");
const swaggerJsdoc = require("swagger-jsdoc");

const port = process.env.PORT || 3333;

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "EduClip / Vibe Backend API",
      version: "1.0.0",
      description:
        "Express + MongoDB (Mongoose) REST API for EduClip & Vibe social media, educational videos, short clips, messaging, games, and moderation.",
    },
    servers: [
      {
        url: "/",
        description: "Current server",
      },
      {
        url: `http://localhost:${port}`,
        description: "Local server",
      },
    ],
    tags: [
      { name: "Health", description: "Service and database health checks" },
      { name: "Auth", description: "Authentication and current user profile" },
      { name: "Users", description: "User management and search" },
      { name: "Videos", description: "Educational videos and following feed" },
      { name: "Clips", description: "Short vertical clips, likes, saves, views, shares, and comments" },
      { name: "Reels", description: "Short-form reels (<= 180s)" },
      { name: "Posts", description: "Community text and image posts" },
      { name: "Comments", description: "Comments on videos, clips, and posts" },
      { name: "Likes", description: "Toggle and inspect likes on content" },
      { name: "SavedVideos", description: "Saved videos and clips bookmark library" },
      { name: "Follows", description: "Follow and unfollow users" },
      { name: "Conversations", description: "Direct and group chat conversations" },
      { name: "Messages", description: "Messages inside conversations" },
      { name: "Games", description: "Mini-games, scores, and leaderboards" },
      { name: "Notifications", description: "User notifications and unread counts" },
      { name: "Reports", description: "Content and user abuse reporting" },
      { name: "Admin", description: "Moderation and administration endpoints" },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        ErrorResponse: {
          type: "object",
          properties: {
            message: { type: "string", example: "Validation or server error message" },
          },
        },
        Pagination: {
          type: "object",
          properties: {
            total: { type: "integer", example: 24 },
            page: { type: "integer", example: 1 },
            limit: { type: "integer", example: 10 },
            totalPages: { type: "integer", example: 3 },
            hasNextPage: { type: "boolean", example: true },
            hasPrevPage: { type: "boolean", example: false },
          },
        },
        UserSummary: {
          type: "object",
          properties: {
            _id: { type: "string", example: "65f1a2b3c4d5e6f7a8b9c0d1" },
            name: { type: "string", example: "Sara Student" },
            username: { type: "string", example: "sara_student" },
            email: { type: "string", format: "email", example: "sara@educlip.io" },
            role: {
              type: "string",
              enum: ["user", "creator", "student", "instructor", "admin", "superadmin"],
              example: "user",
            },
            profileImage: { type: "string", nullable: true },
            bio: { type: "string", example: "Curious learner" },
            address: { type: "string", example: "Austin, TX" },
            isBanned: { type: "boolean", example: false },
          },
        },
        AuthResponse: {
          type: "object",
          properties: {
            message: { type: "string", example: "Login successful" },
            token: { type: "string" },
            user: { $ref: "#/components/schemas/UserSummary" },
          },
        },
        Video: {
          type: "object",
          properties: {
            _id: { type: "string" },
            title: { type: "string", example: "Derivatives Explained Visually" },
            description: { type: "string" },
            videoUrl: { type: "string", format: "uri" },
            thumbnail: { type: "string", format: "uri", nullable: true },
            subject: { type: "string", example: "Mathematics", nullable: true },
            category: { type: "string", example: "Education", nullable: true },
            type: { type: "string", enum: ["video", "reel"], example: "video" },
            duration: { type: "integer", nullable: true, example: 120 },
            views: { type: "integer", example: 42 },
            likesCount: { type: "integer", example: 5 },
            commentsCount: { type: "integer", example: 2 },
            isLiked: { type: "boolean", example: false },
            isSaved: { type: "boolean", example: false },
            author: { $ref: "#/components/schemas/UserSummary" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Clip: {
          type: "object",
          properties: {
            _id: { type: "string" },
            videoUrl: { type: "string", format: "uri" },
            thumbnail: { type: "string", format: "uri", nullable: true },
            caption: { type: "string", example: "60-second Physics trick! #science" },
            duration: { type: "integer", nullable: true, example: 22 },
            category: { type: "string", example: "Science" },
            tags: { type: "array", items: { type: "string" } },
            views: { type: "integer", example: 100 },
            shares: { type: "integer", example: 4 },
            likesCount: { type: "integer", example: 12 },
            commentsCount: { type: "integer", example: 3 },
            savesCount: { type: "integer", example: 7 },
            isLiked: { type: "boolean" },
            isSaved: { type: "boolean" },
            owner: { $ref: "#/components/schemas/UserSummary" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Post: {
          type: "object",
          properties: {
            _id: { type: "string" },
            text: { type: "string" },
            imageUrl: { type: "string", format: "uri", nullable: true },
            author: { $ref: "#/components/schemas/UserSummary" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Comment: {
          type: "object",
          properties: {
            _id: { type: "string" },
            text: { type: "string" },
            user: { $ref: "#/components/schemas/UserSummary" },
            clip: { type: "string", nullable: true },
            video: { type: "string", nullable: true },
            post: { type: "string", nullable: true },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Game: {
          type: "object",
          properties: {
            _id: { type: "string" },
            title: { type: "string" },
            description: { type: "string", nullable: true },
            thumbnail: { type: "string", format: "uri", nullable: true },
            gameUrl: { type: "string", format: "uri" },
            category: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Notification: {
          type: "object",
          properties: {
            _id: { type: "string" },
            user: { type: "string" },
            actor: { $ref: "#/components/schemas/UserSummary" },
            type: { type: "string", example: "like" },
            message: { type: "string" },
            isRead: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Report: {
          type: "object",
          properties: {
            _id: { type: "string" },
            targetType: { type: "string", enum: ["user", "video", "clip", "post", "comment"] },
            targetId: { type: "string" },
            reason: { type: "string" },
            description: { type: "string", nullable: true },
            status: { type: "string", enum: ["pending", "reviewed", "resolved", "dismissed"] },
            moderatorNote: { type: "string", nullable: true },
            createdAt: { type: "string", format: "date-time" },
          },
        },
      },
    },
  },
  apis: [
    path.join(__dirname, "..", "server.js").replace(/\\/g, "/"),
    path.join(__dirname, "..", "routes", "*Route.js").replace(/\\/g, "/"),
  ],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
