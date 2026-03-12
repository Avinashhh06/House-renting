// server.js
// Entry point for the Express application.
// Responsibilities:
//   1. Load environment variables
//   2. Connect to MongoDB
//   3. Configure Express middleware (CORS, JSON parsing, etc.)
//   4. Mount route modules
//   5. Apply error handling middleware (always last)
//   6. Start listening

const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

// ── Load env vars ─────────────────────────────────────────────────────────────
dotenv.config();

// ── Connect to MongoDB ────────────────────────────────────────────────────────
connectDB();

const app = express();

// ── Core Middleware ───────────────────────────────────────────────────────────
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));        // Parse JSON bodies
app.use(express.urlencoded({ extended: true })); // Parse form data

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "House Rent API is running 🏠",
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// ── Mount Routes ──────────────────────────────────────────────────────────────
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/houses", require("./routes/houseRoutes"));

// ── Error Middleware (must be LAST) ───────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── Start Server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════════╗
  ║   🏠 House Rent API                      ║
  ║   Server running on port ${PORT}            ║
  ║   Environment: ${process.env.NODE_ENV || "development"}           ║
  ╚══════════════════════════════════════════╝
  `);
});
