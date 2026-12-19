const dotenv = require("dotenv");

dotenv.config();

module.exports = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/incident-tracker",
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX) || 200,
  jwtSecret: process.env.JWT_SECRET,
  authCookieName: process.env.AUTH_COOKIE_NAME || "incident_tracker_session",
  authCookieSecure:
    process.env.AUTH_COOKIE_SECURE === undefined
      ? process.env.NODE_ENV === "production"
      : process.env.AUTH_COOKIE_SECURE === "true",
  authCookieSameSite: process.env.AUTH_COOKIE_SAME_SITE || "lax",
  authTokenLifetime: "7d",
  authCookieMaxAgeMs: 7 * 24 * 60 * 60 * 1000,
};
