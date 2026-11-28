const path = require("path");
const http = require("http");
const express = require("express");
const cors = require("cors");
const { Server } = require("socket.io");
const swaggerUi = require("swagger-ui-express");
require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

const { connectDB, disconnectDB, getConnectionStatus, isUsingInMemoryDB } = require("./config/db");
const { Conversation } = require("./models");
const { verifyToken } = require("./utils/jwt");
const { seedDatabase } = require("./utils/seed");
const swaggerSpec = require("./swagger/swagger");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoute");
const userRoutes = require("./routes/userRoute");
const clipRoutes = require("./routes/clipRoute");
const videoRoutes = require("./routes/videoRoute");
const reelRoutes = require("./routes/reelRoute");
const postRoutes = require("./routes/postRoute");
const commentRoutes = require("./routes/commentRoute");
const likeRoutes = require("./routes/likeRoute");
const savedVideoRoutes = require("./routes/savedVideoRoute");
const followRoutes = require("./routes/followRoute");
const conversationRoutes = require("./routes/conversationRoute");
const messageRoutes = require("./routes/messageRoute");
const gameRoutes = require("./routes/gameRoute");
const notificationRoutes = require("./routes/notificationRoute");
const reportRoutes = require("./routes/reportRoute");
const adminRoutes = require("./routes/adminRoute");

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

const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    credentials: true,
  },
});

app.set("io", io);

// Socket.IO authentication & conversation room guard
io.use((socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return next(new Error("Authentication token required"));
    }

    const decoded = verifyToken(token);
    socket.userId = decoded.id;
    return next();
  } catch {
    return next(new Error("Invalid authentication token"));
  }
});

io.on("connection", (socket) => {
  socket.join(`user:${socket.userId}`);

  socket.on("join_conversation", async (conversationId) => {
    try {
      if (typeof conversationId !== "string" || !/^[0-9a-fA-F]{24}$/.test(conversationId)) {
        return;
      }

      const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: socket.userId,
      }).select("_id");

      if (conversation) {
        socket.join(`conversation:${conversationId}`);
      }
    } catch {
      // Ignore invalid join attempts
    }
  });

  socket.on("leave_conversation", (conversationId) => {
    if (typeof conversationId === "string" && /^[0-9a-fA-F]{24}$/.test(conversationId)) {
      socket.leave(`conversation:${conversationId}`);
    }
  });

  socket.on("typing", (conversationId) => {
    if (typeof conversationId === "string" && /^[0-9a-fA-F]{24}$/.test(conversationId)) {
      socket.to(`conversation:${conversationId}`).emit("typing", {
        conversationId,
        userId: socket.userId,
      });
    }
  });

  socket.on("stop_typing", (conversationId) => {
    if (typeof conversationId === "string" && /^[0-9a-fA-F]{24}$/.test(conversationId)) {
      socket.to(`conversation:${conversationId}`).emit("stop_typing", {
        conversationId,
        userId: socket.userId,
      });
    }
  });
});

// Middleware
app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

// Swagger documentation
app.get("/api-docs.json", (req, res) => {
  res.json(swaggerSpec);
});
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customSiteTitle: "EduClip / Vibe API Docs",
  })
);

/**
 * @swagger
 * /:
 *   get:
 *     summary: Root API info
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Backend service metadata and documentation links
 */
// Health check
app.get("/", (req, res) => {
  res.json({
    message: "Vibe Social Media Backend API is running (MongoDB + Mongoose)",
    health: "/api/health",
    docs: "/api-docs",
  });
});

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Check API and MongoDB health status
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service and database are healthy
 *       503:
 *         description: Service is degraded (database disconnected)
 */
app.get("/api/health", (req, res) => {
  const dbStatus = getConnectionStatus();
  const isHealthy = dbStatus === "connected";
  return res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? "ok" : "degraded",
    service: "vibe-backend",
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

// Register API routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/clips", clipRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/reels", reelRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/likes", likeRoutes);
app.use("/api/savedVideos", savedVideoRoutes);
app.use("/api/saved", savedVideoRoutes);
app.use("/api", followRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/games", gameRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/admin", adminRoutes);

// 404 and centralized error handling
app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  await connectDB();

  if (
    process.env.SEED_ON_STARTUP === "true" ||
    (process.env.NODE_ENV !== "production" && process.env.USE_IN_MEMORY_DB === "true") ||
    (process.env.NODE_ENV !== "test" && process.env.NODE_ENV !== "production" && isUsingInMemoryDB())
  ) {
    await seedDatabase({ onlyIfEmpty: true });
  }

  return new Promise((resolve, reject) => {
    const onError = (err) => {
      server.off("listening", onListening);
      reject(err);
    };
    const onListening = () => {
      server.off("error", onError);
      console.log(`Vibe server running on http://localhost:${PORT}`);
      resolve(server);
    };
    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(PORT);
  });
};

if (require.main === module) {
  startServer().catch((err) => {
    console.error("Failed to start Vibe server:", err.message);
    process.exit(1);
  });
}

module.exports = { app, server, io, startServer, disconnectDB };
