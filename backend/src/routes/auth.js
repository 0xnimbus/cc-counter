import { Router } from "express";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 12 * 60 * 60 * 1000, // 12 hours
};

// Exchange a Google ID token (from Google Identity Services on the frontend)
// for our own signed session cookie.
router.post("/google", async (req, res) => {
  const { credential } = req.body;

  if (!credential) {
    return res.status(400).json({ error: "Missing credential." });
  }

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();

    const user = {
      id: payload.sub,
      name: payload.name,
      email: payload.email,
      picture: payload.picture,
    };

    const sessionToken = jwt.sign(user, process.env.SESSION_SECRET, { expiresIn: "12h" });
    res.cookie("session", sessionToken, COOKIE_OPTIONS);
    return res.json({ user });
  } catch (err) {
    console.error("Google token verification failed:", err.message);
    return res.status(401).json({ error: "Could not verify Google sign-in." });
  }
});

router.get("/me", requireAuth, (req, res) => {
  const { id, name, email, picture } = req.user;
  res.json({ user: { id, name, email, picture } });
});

router.post("/logout", (req, res) => {
  res.clearCookie("session", COOKIE_OPTIONS);
  res.json({ ok: true });
});

export default router;
