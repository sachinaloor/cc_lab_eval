require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("./middleware/rateLimitMiddleware");
const logger = require("./utils/logger");
const globalErrorHandler = require("./controllers/errorController");
const AppError = require("./utils/AppError");

const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const roomRoutes = require("./routes/roomRoutes");
const examRoutes = require("./routes/examRoutes");
const seatingRoutes = require("./routes/seatingRoutes");
const statsRoutes = require("./routes/statsRoutes");

const app = express();
const PORT = Number(process.env.PORT) || 4000;

// Security Middleware
app.use(helmet());
app.use(rateLimit);

// Logging Middleware
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined", { stream: { write: message => logger.info(message.trim()) } }));
}

// CORS setup
const rawOrigins = process.env.CORS_ORIGIN || "http://localhost:5000,http://localhost:3000";
const ALLOWED_ORIGINS = rawOrigins.split(",").map(s => s.trim()).filter(Boolean);
const isDev = process.env.NODE_ENV !== "production";

function allowOrigin(origin, callback) {
  if (!origin) return callback(null, true);
  if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
  if (isDev && ALLOWED_ORIGINS.length === 0) return callback(null, true);
  callback(new Error("CORS: Origin not allowed"));
}

app.use(cors({ origin: allowOrigin, credentials: true }));
app.use(express.json({ limit: "1mb" }));

// Health check
app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// Prometheus Metrics
const client = require('prom-client');
const collectDefaultMetrics = client.collectDefaultMetrics;
collectDefaultMetrics({ register: client.register });

app.get('/metrics', async (req, res) => {
  res.setHeader('Content-Type', client.register.contentType);
  res.send(await client.register.metrics());
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/seating", seatingRoutes);
// Note: seatingRoutes handles both /generate and / (allocations)
// Ideally split these, but for now keeping compatibility.
// /api/seating/generate -> POST
// /api/seating/ -> GET allocations

app.use("/api", statsRoutes);
// statsRoutes handles /stats and /reports/*

// 404 Handler
app.use((req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

// Global Error Handler
app.use(globalErrorHandler);

app.listen(PORT, () => logger.info(`API listening on port ${PORT}`));

