const express = require("express");
const rateLimit = require("express-rate-limit");
const controller = require("../controllers/authController");
const validate = require("../middleware/validate");
const requireAuth = require("../middleware/requireAuth");
const { register, login } = require("../validators/authValidator");
const asyncHandler = require("../utils/asyncHandler");
const config = require("../config/env");

const router = express.Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skip: () => config.nodeEnv === "test",
  standardHeaders: "draft-7",
  legacyHeaders: false,
});
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  skip: () => config.nodeEnv === "test",
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

router.post(
  "/register",
  registerLimiter,
  validate(register),
  asyncHandler(controller.register)
);
router.post("/login", loginLimiter, validate(login), asyncHandler(controller.login));
router.post("/logout", requireAuth, controller.logout);
router.get("/me", requireAuth, asyncHandler(controller.getCurrentUser));

module.exports = router;
