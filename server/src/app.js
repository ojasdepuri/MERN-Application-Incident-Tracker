const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const config = require("./config/env");
const incidentRoutes = require("./routes/incidentRoutes");
const statsRoutes = require("./routes/statsRoutes");
const webhookRoutes = require("./routes/webhookRoutes");
const healthRoutes = require("./routes/healthRoutes");
const authRoutes = require("./routes/authRoutes");
const requireAuth = require("./middleware/requireAuth");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(helmet());
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
if (config.nodeEnv !== "test") {
  app.use(morgan(config.nodeEnv === "production" ? "combined" : "dev"));
}
app.use(
  "/api",
  rateLimit({
    windowMs: config.rateLimitWindowMs,
    limit: config.rateLimitMax,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  })
);
app.use("/api/incidents/stats", requireAuth, statsRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/incidents", requireAuth, incidentRoutes);
app.use("/api/webhooks", requireAuth, webhookRoutes);
app.use("/api/health", healthRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
