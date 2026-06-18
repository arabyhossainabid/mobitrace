import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import apiRouter from "./routes/index.js";

// Initialize environment configuration
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Core API Router mounting
app.use("/api/v1", apiRouter);

// Base health check
app.get("/health", (req, res) => {
  res.json({ 
    status: "green", 
    time: new Date(), 
    message: "MobiTrace core systems operational." 
  });
});

// Error Handling Middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || "Something went wrong in the server" });
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`🚀 MobiTrace Server is running on port ${PORT}`);
});

export default app;
