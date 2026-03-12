// utils/generateToken.js
// Helper to sign a JWT with the user's MongoDB _id as the payload.
// The token is returned to the client and sent back as
// "Authorization: Bearer <token>" on subsequent requests.

const jwt = require("jsonwebtoken");

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || "30d",
  });
};

module.exports = generateToken;
