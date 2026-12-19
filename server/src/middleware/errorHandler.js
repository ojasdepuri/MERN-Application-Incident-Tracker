const config = require("../config/env");

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let statusCode = error.statusCode || 500;
  let message = error.message || "Internal server error";
  let errors = error.errors;

  if (error.name === "ValidationError") {
    statusCode = 400;
    message = "Request validation failed";
    errors = Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  } else if (error.name === "CastError") {
    statusCode = 400;
    message = "Invalid resource identifier";
  } else if (error.code === 11000) {
    statusCode = 409;
    message = "A record with that value already exists";
    errors = Object.keys(error.keyValue || {}).map((field) => ({
      field,
      message: `${field} must be unique`,
    }));
  }

  if (statusCode >= 500 && config.nodeEnv === "production") {
    message = "Internal server error";
    errors = undefined;
  }

  const response = { success: false, message };
  if (errors) response.errors = errors;
  if (config.nodeEnv !== "production" && statusCode >= 500) {
    console.error(error);
  }
  return res.status(statusCode).json(response);
}

module.exports = errorHandler;
