const app = require("./app");
const connectDB = require("./config/db");
const config = require("./config/env");
const migrateUsers = require("./config/migrateUsers");

async function start() {
  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    throw new Error("Set JWT_SECRET to a random value of at least 32 characters in server/.env.");
  }
  if (config.authCookieSameSite === "none" && !config.authCookieSecure) {
    throw new Error("AUTH_COOKIE_SECURE must be true when AUTH_COOKIE_SAME_SITE is none.");
  }
  await connectDB();
  await migrateUsers();
  app.listen(config.port, () => {
    console.log(`Incident Tracker API listening on port ${config.port}`);
  });
}

start().catch((error) => {
  console.error("Unable to start Incident Tracker API:", error.message);
  process.exitCode = 1;
});
