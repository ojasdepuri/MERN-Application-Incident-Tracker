const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const config = require("../config/env");

async function requireAuth(req, res, next) {
  const token = req.cookies && req.cookies[config.authCookieName];
  if (!token) return next(new AppError("Please sign in to continue.", 401));
  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    return next(new Error("JWT_SECRET must be configured with at least 32 characters."));
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(payload.sub).select("_id username name");
    if (!user) return next(new AppError("Please sign in to continue.", 401));
    req.user = user;
    return next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return next(new AppError("Your session has expired. Please sign in again.", 401));
    }
    return next(error);
  }
}

module.exports = requireAuth;
