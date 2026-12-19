module.exports = {
  testEnvironment: "node",
  testMatch: ["**/tests/**/*.test.js"],
  testTimeout: 900000,
  clearMocks: true,
  collectCoverageFrom: ["src/**/*.js", "!src/server.js"],
};
