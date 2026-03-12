// models/House.js
// Core listing schema. Each house belongs to one owner (User).
// Supports rich filtering: type, city, price range, bedrooms, etc.
// Images are stored as an array of Cloudinary URL objects.

const mongoose = require("mongoose");

const houseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    price: {
      type: Number,
      required: [true, "Rent price is required"],
      min: [0, "Price cannot be negative"],
    },
    type: {
      type: String,
      enum: ["apartment", "house", "villa", "studio", "room", "commercial"],
      required: [true, "Property type is required"],
    },
    status: {
      type: String,
      enum: ["available", "rented", "unavailable"],
      default: "available",
    },

    // ── Location ─────────────────────────────────────────────────────────────
    location: {
      address: { type: String, required: [true, "Address is required"] },
      city: {
        type: String,
        required: [true, "City is required"],
        lowercase: true,
        trim: true,
      },
      state: { type: String, trim: true },
      zipCode: { type: String, trim: true },
      country: { type: String, default: "India" },
    },

    // ── Property Details ──────────────────────────────────────────────────────
    bedrooms: {
      type: Number,
      required: [true, "Number of bedrooms is required"],
      min: 0,
    },
    bathrooms: {
      type: Number,
      required: [true, "Number of bathrooms is required"],
      min: 0,
    },
    area: {
      type: Number, // in square feet
      min: 0,
    },
    furnished: {
      type: String,
      enum: ["furnished", "semi-furnished", "unfurnished"],
      default: "unfurnished",
    },

    // ── Amenities ─────────────────────────────────────────────────────────────
    amenities: {
      parking: { type: Boolean, default: false },
      wifi: { type: Boolean, default: false },
      ac: { type: Boolean, default: false },
      gym: { type: Boolean, default: false },
      pool: { type: Boolean, default: false },
      security: { type: Boolean, default: false },
      petFriendly: { type: Boolean, default: false },
      powerBackup: { type: Boolean, default: false },
    },

    // ── Images ────────────────────────────────────────────────────────────────
    // Each image has a Cloudinary URL and its public_id (needed for deletion)
    images: [
      {
        url: { type: String, required: true },
        public_id: { type: String, required: true },
      },
    ],

    // ── Relationships ─────────────────────────────────────────────────────────
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // ── Engagement ────────────────────────────────────────────────────────────
    views: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
  }
);

// ── Index for fast search/filter queries ────────────────────────────────────
houseSchema.index({ "location.city": 1, price: 1, type: 1 });
houseSchema.index({ owner: 1 });
houseSchema.index({ title: "text", description: "text", "location.city": "text" });

module.exports = mongoose.model("House", houseSchema);
