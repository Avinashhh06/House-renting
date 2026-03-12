// middleware/authMiddleware.js
// Two middleware functions:
//   protect  → verifies JWT and attaches req.user (required on protected routes)
//   authorize → checks user role (e.g. only "owner" can create listings)

const jwt = require("jsonwebtoken");
const asyncHandler = require("express-async-handler");
const User = require("../models/User");

// ── protect ──────────────────────────────────────────────────────────────────
// Reads the Bearer token from Authorization header, verifies it,
// fetches the user from DB (without password), attaches to req.user
const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    res.status(401);
    throw new Error("Not authorized — no token provided");
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Attach user to request (exclude password)
    req.user = await User.findById(decoded.id).select("-password");

    if (!req.user) {
      res.status(401);
      throw new Error("User belonging to this token no longer exists");
    }

    next();
  } catch (error) {
    res.status(401);
    throw new Error("Not authorized — invalid token");
  }
});

// ── authorize ─────────────────────────────────────────────────────────────────
// Factory function: authorize("owner") returns a middleware that
// only allows users with that role to proceed
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      res.status(403);
      throw new Error(
        `Role '${req.user.role}' is not allowed to access this route`
      );
    }
    next();
  };
};

module.exports = { protect, authorize };
