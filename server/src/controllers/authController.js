const bcrypt = require("bcryptjs");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const config = require("../config/env");
const { authCookieOptions, signAuthToken } = require("../utils/authToken");

const dummyPasswordHash = bcrypt.hashSync("not-a-real-account-password", 12);

function sendSession(res, user, statusCode = 200) {
  const token = signAuthToken(user._id);
  res.cookie(config.authCookieName, token, authCookieOptions());
  return res.status(statusCode).json({ success: true, data: { user } });
}

async function register(req, res) {
  const existingUser = await User.exists({ username: req.body.username });
  if (existingUser) throw new AppError("That username is already taken.", 409);

  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const user = await User.create({
    username: req.body.username,
    name: req.body.username,
    passwordHash,
  });
  return sendSession(res, user, 201);
}

async function login(req, res) {
  const user = await User.findOne({ username: req.body.username }).select("+passwordHash");
  const passwordMatches = await bcrypt.compare(
    req.body.password,
    user ? user.passwordHash : dummyPasswordHash
  );

  if (!user || !passwordMatches) {
    throw new AppError("Invalid username or password.", 401);
  }

  return sendSession(res, user);
}

function logout(req, res) {
  res.clearCookie(config.authCookieName, {
    ...authCookieOptions(),
    maxAge: undefined,
  });
  return res.json({ success: true, data: { message: "Signed out successfully." } });
}

function getCurrentUser(req, res) {
  return res.json({ success: true, data: { user: req.user } });
}

module.exports = { register, login, logout, getCurrentUser };
