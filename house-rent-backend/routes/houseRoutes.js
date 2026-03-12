// routes/houseRoutes.js
// House listing routes. Public routes come first, then protected.
// upload.array("images", 10) → Multer middleware handles up to 10 image files
// before the controller runs, attaching them to req.files.

const express = require("express");
const router = express.Router();
const {
  getAllHouses,
  getHouseById,
  createHouse,
  updateHouse,
  deleteHouse,
  getOwnerHouses,
  deleteHouseImage,
} = require("../controllers/houseController");
const { protect, authorize } = require("../middleware/authMiddleware");
const { upload } = require("../config/cloudinary");

// ── Public routes ─────────────────────────────────────────────────────────────
router.get("/", getAllHouses);

// ── Private routes ────────────────────────────────────────────────────────────
// Dashboard — must come BEFORE /:id to avoid "my-listings" being treated as an id
router.get("/my-listings", protect, authorize("owner"), getOwnerHouses);

// CRUD for listings
router.post(
  "/",
  protect,
  authorize("owner"),
  upload.array("images", 10),
  createHouse
);

router.get("/:id", getHouseById);

router.put(
  "/:id",
  protect,
  authorize("owner"),
  upload.array("images", 10),
  updateHouse
);

router.delete("/:id", protect, authorize("owner"), deleteHouse);

// Delete a single image from a listing
router.delete(
  "/:id/images/:public_id",
  protect,
  authorize("owner"),
  deleteHouseImage
);

module.exports = router;
