const env = require("./utils/env");
global.env = env;
const config = require("./config/config.inc");
var express = require("express");
const path = require("path");
const { errorHandler } = require("./middleware/responseHandler");
const security = require("./middleware/security");
const cors = require("cors");
const prisma = require("./lib/prisma");

var app = express();
app.use(
  cors({
    origin: ["http://localhost:3000", env("APP_URL")],
    credentials: true,
    exposedHeaders: ["x-access-token"],
  }),
);

const port = env("PORT");
async function connectDB() {
  try {
    await prisma.$connect();
    console.log("✅ Database connected successfully!");
  } catch (error) {
    console.error("❌ Database connection failed:", error);
    process.exit(1);
  }
}

app.use(security);
app.use("/public", express.static(path.join(__dirname, "public")));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

app.use((req, res, next) => {
  req.prisma = prisma;
  next();
});
(async () => {
  try {
    await connectDB();
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
})();

// app.use("/users", require("./routes/user.route"));
app.use("/categories", require("./routes/category.route"));
app.use("/products", require("./routes/product.route"));
app.use("/areas", require("./routes/area.route"));
app.use("/reservations", require("./routes/reservation.route"));
app.use((req, res, next) => {
  return res.status(404).json({
    status: 404,
    message: "API route not found",
  });
});

app.use(errorHandler);
app.listen(port, function () {
  console.log(`Server running on port ${port}`);
});

// Graceful shutdown
process.on("SIGINT", async () => {
  await prisma.$disconnect();
  console.log("Database disconnected");
  process.exit(0);
});

module.exports = { prisma };
