import express from "express";
import cors from "cors";
import preferenceController from "./controllers/preference.controller.ts";
import mapsController from "./controllers/maps.controller.ts";
import tripController from "./controllers/trip.controller.ts";
import planController from "./controllers/plan.controller.ts";
import { apiRateLimiter, aiRateLimiter } from "./middleware/rateLimit.middleware.ts";
import { errorHandler } from "./middleware/error.middleware.ts";

const app = express();

app.disable("x-powered-by");

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173"
}));

app.use(express.json({ limit: "100kb" }));
app.use("/api", apiRateLimiter);

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "NavAI API is running"
  });
});

// AI planning rate limit
app.post("/api/plan", aiRateLimiter);

// Controllers
app.use("/api/preferences", preferenceController);
app.use("/api/maps", mapsController);
app.use("/api/trips", tripController);
app.use("/api/plan", planController);

// Unknown endpoints
app.use((req, res) => {
  res.status(404).json({
    status: "error",
    message: "Endpoint not found"
  });
});

// Global error handler
app.use(errorHandler);

export default app;