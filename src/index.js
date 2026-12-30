import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
// import chalk from "chalk"; // Removed optional dependency
import routes from "./routes/index.js";

// Initialize express app FIRST
const app = express();

if (process.env.NODE_ENV !== "production") {
  dotenv.config();
}

app.use(express.json());

app.use(
  cors({
    origin: ["http://localhost:5173", "https://your-frontend-domain.vercel.app"], // Add your production frontend domain here
    credentials: true,
  })
);

// Define Root Route BEFORE /api to ensure it works even if DB fails
app.get("/", (req, res) => {
  res.status(200).send("Backend is running successfully! (Root Path)");
});

const ENV = process.env;

const connectDB = async () => {
  if (!ENV.DB_USER || !ENV.DB_PASSWORD || !ENV.DB_NAME) {
    throw new Error("Missing required MongoDB environment variables.");
  }

  await mongoose.connect(
    `mongodb+srv://${ENV.DB_USER}:${ENV.DB_PASSWORD}@irshadcluster.w5dqwxs.mongodb.net/${ENV.DB_NAME}?retryWrites=true&w=majority&appName=IrshadCluster`
  );
  console.log("Connected to MongoDB.");
};

const databaseConnection = connectDB().then(
  () => true,
  (error) => {
    console.error("MongoDB connection failed:", error.message);
    return false;
  }
);

app.use("/api", async (_req, res, next) => {
  if (!(await databaseConnection)) {
    return res.status(503).json({
      message: "Database unavailable. Check MongoDB configuration and connectivity.",
    });
  }
  next();
});
app.use("/api", routes);

// ✅ Export for Vercel serverless function
export default app;

// ✅ Local server (only runs locally, not on Vercel)
if (process.env.NODE_ENV !== "production") {
  databaseConnection.then((connected) => {
    if (!connected) {
      console.error("Backend startup aborted because MongoDB is unavailable.");
      process.exitCode = 1;
      return;
    }

    app.listen(5000, () => {
      console.log("Server is running on port 5000");
    });
  });
}
