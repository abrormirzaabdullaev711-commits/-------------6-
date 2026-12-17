const mongoose = require("mongoose");

let memoryServer = null;
let usingInMemory = false;

function isLocalMongoUri(uri = "") {
  return /^mongodb:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/i.test(uri.trim());
}

function isPlaceholderMongoUri(uri = "") {
  return /USERNAME:PASSWORD|<username>|<password>|<cluster-url>/i.test(uri);
}

async function startInMemoryMongo() {
  const { MongoMemoryServer } = require("mongodb-memory-server");
  if (!memoryServer) {
    memoryServer = await MongoMemoryServer.create();
  }
  usingInMemory = true;
  return memoryServer.getUri();
}

/**
 * Connect to MongoDB using MONGODB_URI (MongoDB Atlas in production, or local MongoDB in development).
 * Falls back to mongodb-memory-server only in non-production environments.
 */
async function connectDB(uriOverride) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const isProduction = process.env.NODE_ENV === "production";
  const rawEnvUri = (process.env.MONGODB_URI || "").trim();
  const hasValidEnvUri = Boolean(rawEnvUri) && !isPlaceholderMongoUri(rawEnvUri);
  let mongoUri = uriOverride || (hasValidEnvUri ? rawEnvUri : "");

  mongoose.set("strictQuery", true);

  if (isProduction) {
    if (!mongoUri) {
      throw new Error(
        "MONGODB_URI must be set to a valid MongoDB Atlas connection string in production."
      );
    }
    if (isLocalMongoUri(mongoUri)) {
      throw new Error(
        "Local MongoDB cannot be used in production. Configure MONGODB_URI with MongoDB Atlas."
      );
    }

    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
    usingInMemory = false;
    return mongoose.connection;
  }

  if (process.env.USE_IN_MEMORY_DB === "true" && !uriOverride) {
    mongoUri = await startInMemoryMongo();
    await mongoose.connect(mongoUri);
    return mongoose.connection;
  }

  const devUri = mongoUri || "mongodb://127.0.0.1:27017/playfulEdu";

  try {
    await mongoose.connect(devUri, {
      serverSelectionTimeoutMS: isLocalMongoUri(devUri) ? 3000 : 10000,
    });
    usingInMemory = false;
    return mongoose.connection;
  } catch (err) {
    const canFallback = !uriOverride && isLocalMongoUri(devUri);

    if (!canFallback) {
      throw err;
    }

    console.warn(
      `Local MongoDB not reachable at ${devUri} (${err.message}). Falling back to in-memory MongoDB for development.`
    );
    const memUri = await startInMemoryMongo();
    await mongoose.connect(memUri);
    return mongoose.connection;
  }
}

function isUsingInMemoryDB() {
  return usingInMemory;
}

/**
 * Disconnect Mongoose and stop any in-memory MongoDB server.
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  usingInMemory = false;
}

/**
 * Return human-readable Mongoose connection status for health checks.
 */
function getConnectionStatus() {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return states[mongoose.connection.readyState] || "unknown";
}

module.exports = {
  connectDB,
  disconnectDB,
  getConnectionStatus,
  isUsingInMemoryDB,
};
