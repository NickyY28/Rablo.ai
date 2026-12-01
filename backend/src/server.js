require("dotenv").config();

const mongoose = require("mongoose");
const app = require("./app");

const port = process.env.PORT || 5000;

async function startServer() {
  const { MONGODB_URI, JWT_SECRET } = process.env;

  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is required");
  }

  if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is required");
  }

  await mongoose.connect(MONGODB_URI);
  app.listen(port, () => {
    console.log(`API server listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error("Server startup failed:", error.message);
  process.exit(1);
});
