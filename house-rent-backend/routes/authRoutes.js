// routes/authRoutes.js
// Maps HTTP verbs + paths → controller functions.
// Routes are thin — they only declare which middleware/controller handles each path.

const express = require("express");
const router = express.Router();
const {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  toggleSaveListing,
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

// Public routes
router.post("/register", register);
router.post("/login", login);

// Protected routes (require valid JWT)
router.get("/me", protect, getMe);
router.put("/update-profile", protect, updateProfile);
router.put("/change-password", protect, changePassword);
router.put("/save-listing/:houseId", protect, toggleSaveListing);

module.exports = router;
