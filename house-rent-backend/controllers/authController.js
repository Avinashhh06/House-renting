// controllers/authController.js
// Handles all authentication logic: register, login, get profile, update profile.
// Controllers receive (req, res) from routes — they contain ONLY business logic,
// no routing concerns. asyncHandler wraps each function so async errors are
// automatically passed to the global error middleware.

const asyncHandler = require("express-async-handler");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    res.status(400);
    throw new Error("Email is already registered");
  }

  // Create user — password is hashed by the pre-save hook in the model
  const user = await User.create({ name, email, password, phone, role });

  res.status(201).json({
    success: true,
    message: "Account created successfully",
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
      token: generateToken(user._id),
    },
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error("Please provide email and password");
  }

  // .select("+password") is needed because password has select:false in schema
  const user = await User.findOne({ email }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    res.status(401);
    throw new Error("Invalid email or password");
  }

  res.json({
    success: true,
    message: "Logged in successfully",
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
      token: generateToken(user._id),
    },
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const getMe = asyncHandler(async (req, res) => {
  // req.user is attached by the protect middleware
  const user = await User.findById(req.user._id).populate("savedListings", "title price location images");

  res.json({
    success: true,
    data: user,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Update user profile
// @route   PUT /api/auth/update-profile
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;

  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { name, phone },
    { new: true, runValidators: true }
  );

  res.json({
    success: true,
    message: "Profile updated",
    data: updatedUser,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select("+password");

  if (!(await user.comparePassword(currentPassword))) {
    res.status(400);
    throw new Error("Current password is incorrect");
  }

  user.password = newPassword;
  await user.save(); // pre-save hook will hash the new password

  res.json({
    success: true,
    message: "Password changed successfully",
    data: { token: generateToken(user._id) },
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Save / unsave a listing (toggle)
// @route   PUT /api/auth/save-listing/:houseId
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const toggleSaveListing = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const houseId = req.params.houseId;

  const isSaved = user.savedListings.includes(houseId);

  if (isSaved) {
    user.savedListings = user.savedListings.filter(
      (id) => id.toString() !== houseId
    );
  } else {
    user.savedListings.push(houseId);
  }

  await user.save();

  res.json({
    success: true,
    message: isSaved ? "Listing removed from saved" : "Listing saved",
    data: { saved: !isSaved },
  });
});

module.exports = { register, login, getMe, updateProfile, changePassword, toggleSaveListing };
