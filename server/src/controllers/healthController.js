const mongoose = require("mongoose");

function getHealth(req, res) {
  return res.json({
    status: "ok",
    uptime: process.uptime(),
    db: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
}

module.exports = { getHealth };
