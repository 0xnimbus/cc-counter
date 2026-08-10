import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.js";
import sessionRoutes from "./routes/sessions.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const REQUIRED_ENV = ["SESSION_SECRET"];
const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.warn(
    `[cc-counter] Warning: missing env vars: ${missing.join(", ")}. See backend/.env.example.`
  );
}

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/sessions", sessionRoutes);

// Only relevant for single-process deployments (e.g. Render/Railway) where
// this backend also serves the built frontend from the same origin. On
// Vercel the frontend is its own project/deployment and frontend/dist won't
// exist here, so this is a harmless no-op.
const frontendDist = path.join(__dirname, "..", "..", "frontend", "dist");
app.use(express.static(frontendDist));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(frontendDist, "index.html"), (err) => {
    if (err) next();
  });
});

export default app;
