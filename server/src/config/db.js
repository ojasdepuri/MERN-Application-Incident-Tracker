const mongoose = require("mongoose");
const config = require("./env");

async function connectDB(uri = config.mongoUri) {
  await mongoose.connect(uri);
  return mongoose.connection;
}

module.exports = connectDB;
