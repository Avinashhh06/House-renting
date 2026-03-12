// config/db.js
// Responsible for establishing the MongoDB connection via Mongoose.
// Called once at server startup. Exits process on failure to prevent
// the app from running without a database connection.

const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Error: ${error.message}`);
    process.exit(1); // Exit with failure
  }
};

module.exports = connectDB;
