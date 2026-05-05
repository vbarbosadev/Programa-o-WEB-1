const path = require("path");

require("dotenv").config();

const rootDir = path.resolve(__dirname, "..", "..");

module.exports = {
  port: Number(process.env.PORT || 3000),
  jwtSecret: process.env.JWT_SECRET || "studyhub-dev-secret",
  db: {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 5433),
    database: process.env.DB_NAME || "studyhub",
    user: process.env.DB_USER || "studyhub_user",
    password: process.env.DB_PASSWORD || "studyhub_pass"
  },
  frontendDir: path.join(rootDir, "frontend")
};
