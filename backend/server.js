import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./src/routes/auth.js";
import sessionRoutes from "./src/routes/sessions.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const REQUIRED_ENV = ["GOOGLE_CLIENT_ID", "SESSION_SECRET"];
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

// In production, serve the built frontend from the same origin so
// auth cookies and API calls never cross domains.
const frontendDist = path.join(__dirname, "..", "frontend", "dist");
app.use(express.static(frontendDist));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(frontendDist, "index.html"), (err) => {
    if (err) next();
  });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`[cc-counter] API listening on http://localhost:${PORT}`);
});
