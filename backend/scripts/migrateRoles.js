// One-time script: changes every user with the old role "user" to "employee".
// Run it once with:  node scripts/migrateRoles.js
import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";

await connectDB();

const result = await User.updateMany({ role: "user" }, { $set: { role: "employee" } });
console.log(`Updated ${result.modifiedCount} user(s) from "user" to "employee".`);

await mongoose.disconnect();
process.exit(0);
