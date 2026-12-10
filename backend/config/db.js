import mongoose from "mongoose";
import logger from "../utils/logger.js";

export default async function connectDB() {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    logger.info("MongoDB connected", { host: conn.connection.host });
  } catch (err) {
    logger.error("MongoDB connection failed", { message: err.message, stack: err.stack });
    process.exit(1);
  }
}
