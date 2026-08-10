import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { requireAuth } from "../middleware/requireAuth.js";
import { findByUsername, createUser } from "../services/users.js";

const router = Router();

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 12 * 60 * 60 * 1000, // 12 hours
};

function issueSession(res, user) {
  const payload = { id: user.id, name: user.name, username: user.username };
  const token = jwt.sign(payload, process.env.SESSION_SECRET, { expiresIn: "12h" });
  res.cookie("session", token, COOKIE_OPTIONS);
  return payload;
}

router.post("/register", async (req, res) => {
  const { name, username, password } = req.body;

  if (!name?.trim() || !username?.trim() || !password) {
    return res.status(400).json({ error: "Name, username, and password are required." });
  }
  if (username.trim().length < 3) {
    return res.status(400).json({ error: "Username must be at least 3 characters." });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters." });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUser({ name, username, passwordHash });
    const sessionUser = issueSession(res, user);
    return res.status(201).json({ user: sessionUser });
  } catch (err) {
    return res.status(409).json({ error: err.message || "Could not create account." });
  }
});

router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username?.trim() || !password) {
    return res.status(400).json({ error: "Username and password are required." });
  }

  const user = await findByUsername(username);
  if (!user) {
    return res.status(401).json({ error: "Invalid username or password." });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: "Invalid username or password." });
  }

  const sessionUser = issueSession(res, user);
  return res.json({ user: sessionUser });
});

router.get("/me", requireAuth, (req, res) => {
  const { id, name, username } = req.user;
  res.json({ user: { id, name, username } });
});

router.post("/logout", (req, res) => {
  res.clearCookie("session", COOKIE_OPTIONS);
  res.json({ ok: true });
});

export default router;
