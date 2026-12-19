const jwt = require("jsonwebtoken");
const config = require("../config/env");

function signAuthToken(userId) {
  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 characters.");
  }
  return jwt.sign({}, config.jwtSecret, {
    subject: userId.toString(),
    expiresIn: config.authTokenLifetime,
  });
}

function authCookieOptions() {
  return {
    httpOnly: true,
    secure: config.authCookieSecure,
    sameSite: config.authCookieSameSite,
    maxAge: config.authCookieMaxAgeMs,
    path: "/api",
  };
}

module.exports = { signAuthToken, authCookieOptions };
