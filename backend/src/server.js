import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { authRouter } from "./routes/auth.js";
import { adminRouter } from "./routes/admin.js";
import { storesRouter } from "./routes/stores.js";
import { ownerRouter } from "./routes/owner.js";

const app = express();
const port = process.env.PORT || 4000;

app.use(helmet());
const allowedOrigins = new Set([
  ...(process.env.CORS_ORIGIN || "").split(",").map((origin) => origin.trim()).filter(Boolean),
  "http://localhost:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174"
]);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin) || /^http:\/\/192\.168\.\d+\.\d+:517\d$/.test(origin)) {
      return callback(null, true);
    }
    callback(new Error("Origin not allowed by CORS."));
  }
}));
app.use(express.json());
app.use(morgan("dev"));

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/stores", storesRouter);
app.use("/api/owner", ownerRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "Unexpected server error." });
});

app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
});
