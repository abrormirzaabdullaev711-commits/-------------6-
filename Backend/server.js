const path = require("path");
const http = require("http");
const express = require("express");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

const { connectDB, disconnectDB, getConnectionStatus, getDialect } = require("./config/db");
const { seedDatabase } = require("./utils/seed");
const swaggerSpec = require("./swagger/swagger");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const userRoutes = require("./routes/userRoute");
const videoRoutes = require("./routes/videoRoute");
const clipRoutes = require("./routes/clipRoute");
const savedVideoRoutes = require("./routes/savedVideoRoute");
const commentRoutes = require("./routes/commentRoute");
const quizRoutes = require("./routes/quizRoute");
const gameRoutes = require("./routes/gameRoute");

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3333;

const configuredOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((s) => s.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const isLocalDevOrigin = (origin) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);

const corsOrigin = (origin, callback) => {
  if (!origin) return callback(null, true);
  if (configuredOrigins.includes("*")) return callback(null, true);
  if (configuredOrigins.includes(origin)) return callback(null, true);
  if (process.env.NODE_ENV !== "production" && isLocalDevOrigin(origin)) {
    return callback(null, true);
  }
  return callback(new Error("Not allowed by CORS"));
};

app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/api-docs.json", (req, res) => {
  res.json(swaggerSpec);
});
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customSiteTitle: "playfulEdu API Docs",
    swaggerOptions: {
      defaultModelsExpandDepth: -1,
    },
  })
);

/**
 * @swagger
 * /:
 *   get:
 *     summary: playfulEdu API root metadata
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Backend metadata
 */
app.get("/", (req, res) => {
  res.json({
    name: "playfulEdu",
    message: "playfulEdu Backend API is running (7 models, 7 controllers, 7 routes, 7 validations)",
    health: "/api/health",
    docs: "/api-docs",
  });
});

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Check playfulEdu API and SQL database health status
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Healthy
 *       503:
 *         description: Degraded
 */
app.get("/api/health", (req, res) => {
  const dbStatus = getConnectionStatus();
  const isHealthy = dbStatus === "connected";
  return res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? "ok" : "degraded",
    service: "playfulEdu",
    database: dbStatus,
    dialect: getDialect(),
    timestamp: new Date().toISOString(),
  });
});

// 7 PlayfulEdu API Routes
app.use("/api/auth", userRoutes);
app.use("/api/users", userRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/clips", clipRoutes);
app.use("/api/savedVideos", savedVideoRoutes);
app.use("/api/saved", savedVideoRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/quizzes", quizRoutes);
app.use("/api/games", gameRoutes);

app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  await connectDB();

  if (process.env.NODE_ENV !== "test") {
    await seedDatabase({ onlyIfEmpty: true });
  }

  return new Promise((resolve, reject) => {
    const onError = (err) => {
      server.off("listening", onListening);
      reject(err);
    };
    const onListening = () => {
      server.off("error", onError);
      console.log(`playfulEdu server running on http://localhost:${PORT}`);
      resolve(server);
    };
    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(PORT);
  });
};

if (require.main === module) {
  startServer().catch((err) => {
    console.error("Failed to start playfulEdu server:", err.message);
    process.exit(1);
  });
}

module.exports = { app, server, startServer, disconnectDB };
