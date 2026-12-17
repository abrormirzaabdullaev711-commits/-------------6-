const fs = require("fs");
const path = require("path");
const { Sequelize } = require("sequelize");

let sequelize = null;
let connectionStatus = "disconnected";
let usingInMemory = false;
let activeDialect = "sqlite";
let reinitModelsFn = null;

function isPlaceholderUri(uri = "") {
  return /USERNAME:PASSWORD|<username>|<password>|<cluster-url>|replace_with/i.test(uri);
}

function hasPostgresEnv() {
  const rawUrl = (process.env.DATABASE_URL || "").trim();
  if (rawUrl && !isPlaceholderUri(rawUrl) && /^postgres(ql)?:\/\//i.test(rawUrl)) {
    return true;
  }
  return Boolean((process.env.DB_HOST || "").trim() && (process.env.DB_NAME || "").trim());
}

function isLocalPostgresHost(uriOrHost = "") {
  return /(@|\/\/|^)(127\.0\.0\.1|localhost)(:|\/|$)/i.test(uriOrHost.trim());
}

function buildPostgresSequelize(uriOverride) {
  const rawUrl = (uriOverride || process.env.DATABASE_URL || "").trim();
  const useSsl =
    process.env.DB_SSL === "true" ||
    /sslmode=require/i.test(rawUrl) ||
    (process.env.NODE_ENV === "production" && !isLocalPostgresHost(rawUrl || process.env.DB_HOST || ""));

  const dialectOptions = {
    connectTimeout: process.env.NODE_ENV === "production" ? 10000 : 3000,
  };
  if (useSsl) {
    dialectOptions.ssl = {
      require: true,
      rejectUnauthorized: false,
    };
  }

  const commonOptions = {
    dialect: "postgres",
    logging: false,
    dialectOptions,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  };

  if (rawUrl) {
    return new Sequelize(rawUrl, commonOptions);
  }

  return new Sequelize(
    process.env.DB_NAME || "playfuledu",
    process.env.DB_USER || "postgres",
    process.env.DB_PASSWORD || "",
    {
      ...commonOptions,
      host: process.env.DB_HOST || "127.0.0.1",
      port: Number(process.env.DB_PORT || 5432),
    }
  );
}

function buildSqliteSequelize(storageOverride) {
  const inMemory =
    storageOverride === ":memory:" ||
    process.env.NODE_ENV === "test" ||
    process.env.USE_IN_MEMORY_DB === "true";

  const storagePath = inMemory
    ? ":memory:"
    : storageOverride ||
      (process.env.SQLITE_STORAGE || "").trim() ||
      path.join(__dirname, "..", "data", "playfuledu.sqlite");

  if (storagePath !== ":memory:") {
    fs.mkdirSync(path.dirname(storagePath), { recursive: true });
  }

  return {
    storagePath,
    inMemory,
    instance: new Sequelize({
      dialect: "sqlite",
      storage: storagePath,
      logging: false,
    }),
  };
}

function createInitialSequelize() {
  const isProd = process.env.NODE_ENV === "production";
  const isTest = process.env.NODE_ENV === "test" || process.env.USE_IN_MEMORY_DB === "true";

  if (isTest) {
    const { instance } = buildSqliteSequelize(":memory:");
    usingInMemory = true;
    activeDialect = "sqlite";
    return instance;
  }

  if (isProd || hasPostgresEnv()) {
    usingInMemory = false;
    activeDialect = "postgres";
    return buildPostgresSequelize();
  }

  const { instance, inMemory } = buildSqliteSequelize();
  usingInMemory = inMemory;
  activeDialect = "sqlite";
  return instance;
}

sequelize = createInitialSequelize();

function registerModelInitializer(fn) {
  reinitModelsFn = fn;
}

function switchSequelizeInstance(newInstance, dialect, inMemoryFlag) {
  sequelize = newInstance;
  activeDialect = dialect;
  usingInMemory = inMemoryFlag;
  if (typeof reinitModelsFn === "function") {
    reinitModelsFn(sequelize);
  }
}

function getSequelize() {
  return sequelize;
}

/**
 * Connect to PostgreSQL (via DATABASE_URL or DB_* env vars).
 * In non-production, falls back to SQLite (or :memory: in test mode) when PostgreSQL is not configured or unreachable.
 */
async function connectDB(uriOverride) {
  if (connectionStatus === "connected" && !uriOverride) {
    return sequelize;
  }

  connectionStatus = "connecting";
  const isProduction = process.env.NODE_ENV === "production";
  const isTest = process.env.NODE_ENV === "test" || process.env.USE_IN_MEMORY_DB === "true";

  if (uriOverride) {
    if (uriOverride === ":memory:" || uriOverride.endsWith(".sqlite") || uriOverride.endsWith(".db")) {
      const { instance, inMemory } = buildSqliteSequelize(uriOverride);
      switchSequelizeInstance(instance, "sqlite", inMemory);
    } else {
      switchSequelizeInstance(buildPostgresSequelize(uriOverride), "postgres", false);
    }
  } else if (isTest && activeDialect !== "sqlite") {
    const { instance } = buildSqliteSequelize(":memory:");
    switchSequelizeInstance(instance, "sqlite", true);
  }

  if (isProduction && activeDialect !== "postgres") {
    connectionStatus = "disconnected";
    throw new Error(
      "DATABASE_URL or DB_HOST/DB_NAME must be configured for PostgreSQL in production."
    );
  }

  try {
    await sequelize.authenticate();
  } catch (err) {
    const canFallback = !isProduction && !uriOverride && activeDialect === "postgres";
    if (!canFallback) {
      connectionStatus = "disconnected";
      throw err;
    }

    console.warn(
      `PostgreSQL not reachable (${err.message}). Falling back to SQLite for development.`
    );
    try {
      await sequelize.close();
    } catch {
      // ignore close errors on failed connection
    }

    const { instance, inMemory } = buildSqliteSequelize();
    switchSequelizeInstance(instance, "sqlite", inMemory);
    await sequelize.authenticate();
  }

  if (activeDialect === "sqlite") {
    await sequelize.query("PRAGMA foreign_keys = ON;");
  }

  await sequelize.sync();
  connectionStatus = "connected";
  return sequelize;
}

async function disconnectDB() {
  if (sequelize) {
    try {
      await sequelize.close();
    } catch {
      // ignore close errors
    }
  }
  connectionStatus = "disconnected";
  usingInMemory = false;
}

function getConnectionStatus() {
  return connectionStatus;
}

function isUsingInMemoryDB() {
  return usingInMemory;
}

function getDialect() {
  return activeDialect;
}

module.exports = {
  get sequelize() {
    return sequelize;
  },
  getSequelize,
  registerModelInitializer,
  connectDB,
  disconnectDB,
  getConnectionStatus,
  isUsingInMemoryDB,
  getDialect,
};
