// controllers/houseController.js
// All house listing logic lives here. The controller builds Mongoose queries
// from request data and returns structured JSON — it never touches routing.
//
// Key functions:
//   getAllHouses   → public, paginated, searchable, filterable
//   getHouseById   → public, increments view count
//   createHouse    → owner only, with image upload
//   updateHouse    → owner only (their own listing)
//   deleteHouse    → owner only (removes images from Cloudinary too)
//   getOwnerHouses → dashboard — all listings by the logged-in owner

const asyncHandler = require("express-async-handler");
const House = require("../models/House");
const { cloudinary } = require("../config/cloudinary");

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get all houses (public, with search & filter)
// @route   GET /api/houses
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const getAllHouses = asyncHandler(async (req, res) => {
  const {
    keyword,        // full-text search
    city,
    type,
    furnished,
    minPrice,
    maxPrice,
    bedrooms,
    amenities,      // comma-separated: "wifi,parking,ac"
    sort,           // newest | price_asc | price_desc | popular
    page = 1,
    limit = 12,
  } = req.query;

  // ── Build filter object ───────────────────────────────────────────────────
  const filter = { isActive: true, status: "available" };

  if (keyword) {
    filter.$text = { $search: keyword };
  }

  if (city) filter["location.city"] = { $regex: city, $options: "i" };
  if (type) filter.type = type;
  if (furnished) filter.furnished = furnished;
  if (bedrooms) filter.bedrooms = Number(bedrooms);

  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  // Filter by multiple amenities: e.g. amenities=wifi,parking
  if (amenities) {
    const amenityList = amenities.split(",");
    amenityList.forEach((amenity) => {
      filter[`amenities.${amenity.trim()}`] = true;
    });
  }

  // ── Sort ──────────────────────────────────────────────────────────────────
  let sortOption = { createdAt: -1 }; // default: newest first
  if (sort === "price_asc") sortOption = { price: 1 };
  if (sort === "price_desc") sortOption = { price: -1 };
  if (sort === "popular") sortOption = { views: -1 };

  // ── Pagination ────────────────────────────────────────────────────────────
  const skip = (Number(page) - 1) * Number(limit);
  const total = await House.countDocuments(filter);

  const houses = await House.find(filter)
    .populate("owner", "name email phone avatar")
    .sort(sortOption)
    .skip(skip)
    .limit(Number(limit));

  res.json({
    success: true,
    count: houses.length,
    total,
    pages: Math.ceil(total / Number(limit)),
    currentPage: Number(page),
    data: houses,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get single house by ID
// @route   GET /api/houses/:id
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const getHouseById = asyncHandler(async (req, res) => {
  const house = await House.findById(req.params.id).populate(
    "owner",
    "name email phone avatar createdAt"
  );

  if (!house || !house.isActive) {
    res.status(404);
    throw new Error("House listing not found");
  }

  // Increment view count (fire-and-forget, don't await)
  House.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }).exec();

  res.json({ success: true, data: house });
});

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Create a new house listing
// @route   POST /api/houses
// @access  Private (owner only)
// ─────────────────────────────────────────────────────────────────────────────
const createHouse = asyncHandler(async (req, res) => {
  const {
    title, description, price, type, bedrooms, bathrooms, area,
    furnished, address, city, state, zipCode,
    parking, wifi, ac, gym, pool, security, petFriendly, powerBackup,
  } = req.body;

  // Images uploaded via Multer + Cloudinary are available in req.files
  const images = req.files
    ? req.files.map((file) => ({
        url: file.path,            // Cloudinary URL
        public_id: file.filename,  // Cloudinary public_id for deletion
      }))
    : [];

  const house = await House.create({
    title,
    description,
    price,
    type,
    bedrooms,
    bathrooms,
    area,
    furnished,
    location: { address, city: city?.toLowerCase(), state, zipCode },
    amenities: {
      parking: parking === "true",
      wifi: wifi === "true",
      ac: ac === "true",
      gym: gym === "true",
      pool: pool === "true",
      security: security === "true",
      petFriendly: petFriendly === "true",
      powerBackup: powerBackup === "true",
    },
    images,
    owner: req.user._id, // from protect middleware
  });

  res.status(201).json({
    success: true,
    message: "House listing created successfully",
    data: house,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Update a house listing
// @route   PUT /api/houses/:id
// @access  Private (owner of this listing only)
// ─────────────────────────────────────────────────────────────────────────────
const updateHouse = asyncHandler(async (req, res) => {
  let house = await House.findById(req.params.id);

  if (!house) {
    res.status(404);
    throw new Error("House not found");
  }

  // Ensure only the owner can update
  if (house.owner.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("Not authorized to update this listing");
  }

  // Handle new images if uploaded
  if (req.files && req.files.length > 0) {
    const newImages = req.files.map((file) => ({
      url: file.path,
      public_id: file.filename,
    }));
    req.body.images = [...(house.images || []), ...newImages];
  }

  // Update location sub-document correctly
  if (req.body.city || req.body.address || req.body.state) {
    req.body.location = {
      ...house.location.toObject(),
      address: req.body.address || house.location.address,
      city: req.body.city?.toLowerCase() || house.location.city,
      state: req.body.state || house.location.state,
    };
  }

  house = await House.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  res.json({
    success: true,
    message: "Listing updated successfully",
    data: house,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Delete a house listing
// @route   DELETE /api/houses/:id
// @access  Private (owner only)
// ─────────────────────────────────────────────────────────────────────────────
const deleteHouse = asyncHandler(async (req, res) => {
  const house = await House.findById(req.params.id);

  if (!house) {
    res.status(404);
    throw new Error("House not found");
  }

  if (house.owner.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("Not authorized to delete this listing");
  }

  // Delete all images from Cloudinary before removing the DB record
  if (house.images && house.images.length > 0) {
    const deletePromises = house.images.map((img) =>
      cloudinary.uploader.destroy(img.public_id)
    );
    await Promise.all(deletePromises);
  }

  await house.deleteOne();

  res.json({
    success: true,
    message: "Listing deleted successfully",
    data: {},
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get all listings by the logged-in owner (dashboard)
// @route   GET /api/houses/my-listings
// @access  Private (owner)
// ─────────────────────────────────────────────────────────────────────────────
const getOwnerHouses = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  const filter = { owner: req.user._id };
  if (status) filter.status = status;

  const total = await House.countDocuments(filter);
  const houses = await House.find(filter)
    .sort({ createdAt: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit));

  // Dashboard stats
  const stats = await House.aggregate([
    { $match: { owner: req.user._id } },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        totalViews: { $sum: "$views" },
      },
    },
  ]);

  res.json({
    success: true,
    total,
    pages: Math.ceil(total / Number(limit)),
    currentPage: Number(page),
    stats,
    data: houses,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Delete a specific image from a listing
// @route   DELETE /api/houses/:id/images/:public_id
// @access  Private (owner only)
// ─────────────────────────────────────────────────────────────────────────────
const deleteHouseImage = asyncHandler(async (req, res) => {
  const house = await House.findById(req.params.id);

  if (!house || house.owner.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("Not authorized");
  }

  const publicId = decodeURIComponent(req.params.public_id);

  // Remove from Cloudinary
  await cloudinary.uploader.destroy(publicId);

  // Remove from the images array in DB
  house.images = house.images.filter((img) => img.public_id !== publicId);
  await house.save();

  res.json({ success: true, message: "Image deleted", data: house });
});

module.exports = {
  getAllHouses,
  getHouseById,
  createHouse,
  updateHouse,
  deleteHouse,
  getOwnerHouses,
  deleteHouseImage,
};
