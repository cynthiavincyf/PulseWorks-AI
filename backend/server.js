import "dotenv/config";
import connectDB from "./config/db.js";
import { server } from "./app.js";
import logger from "./utils/logger.js";

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  server.listen(PORT, () => logger.info(`Server running on port ${PORT}`));
});
