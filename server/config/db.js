// Fix for Node.js v18+ DNS resolution issue with MongoDB Atlas SRV records on Windows
require('dns').setDefaultResultOrder('ipv4first');

const mongoose = require('mongoose');

const logger = require('./logger');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    logger.info(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    logger.error(`MongoDB Connection Error: ${error.message}`);
    process.exit(1); // Stop the server if DB connection fails
  }
};

module.exports = connectDB;
