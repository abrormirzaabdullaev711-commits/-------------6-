const path = require("path");
const swaggerJsdoc = require("swagger-jsdoc");

const port = process.env.PORT || 3333;

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "playfulEdu API",
      version: "1.0.0",
      description:
        "playfulEdu backend API (7 models, 7 controllers, 7 routes, 7 validations): Users & Auth, Videos, Clips, SavedVideos, Comments, Quizzes, and Games (with Chess).",
    },
    servers: [
      { url: "/", description: "Current server" },
      { url: `http://localhost:${port}`, description: "Local server" },
    ],
    tags: [
      { name: "Health", description: "Service and database health" },
      { name: "Users", description: "Authentication, profiles, and XP/Chess leaderboards" },
      { name: "Videos", description: "Educational video lessons" },
      { name: "Clips", description: "Short playful study clips" },
      { name: "SavedVideos", description: "Bookmarked lessons and clips" },
      { name: "Comments", description: "Discussions on videos, clips, and games" },
      { name: "Quizzes", description: "Interactive quizzes with XP rewards" },
      { name: "Games", description: "Chess arena, brain games, and score leaderboards" },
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
        User: {
          type: "object",
          properties: {
            _id: { type: "string" },
            name: { type: "string" },
            username: { type: "string" },
            email: { type: "string" },
            role: { type: "string" },
            xp: { type: "integer" },
            level: { type: "integer" },
            chessRating: { type: "integer" },
            badges: { type: "array", items: { type: "string" } },
          },
        },
        Video: {
          type: "object",
          properties: {
            _id: { type: "string" },
            title: { type: "string" },
            description: { type: "string" },
            videoUrl: { type: "string" },
            thumbnail: { type: "string" },
            subject: { type: "string" },
            level: { type: "string" },
            views: { type: "integer" },
            likesCount: { type: "integer" },
          },
        },
        Clip: {
          type: "object",
          properties: {
            _id: { type: "string" },
            caption: { type: "string" },
            videoUrl: { type: "string" },
            thumbnail: { type: "string" },
            category: { type: "string" },
            views: { type: "integer" },
            likesCount: { type: "integer" },
          },
        },
      },
    },
  },
  apis: [
    path.join(__dirname, "..", "server.js").replace(/\\/g, "/"),
    path.join(__dirname, "..", "routes", "userRoute.js").replace(/\\/g, "/"),
    path.join(__dirname, "..", "routes", "videoRoute.js").replace(/\\/g, "/"),
    path.join(__dirname, "..", "routes", "clipRoute.js").replace(/\\/g, "/"),
    path.join(__dirname, "..", "routes", "savedVideoRoute.js").replace(/\\/g, "/"),
    path.join(__dirname, "..", "routes", "commentRoute.js").replace(/\\/g, "/"),
    path.join(__dirname, "..", "routes", "quizRoute.js").replace(/\\/g, "/"),
    path.join(__dirname, "..", "routes", "gameRoute.js").replace(/\\/g, "/"),
  ],
};

module.exports = swaggerJsdoc(options);
