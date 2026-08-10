import jwt from "jsonwebtoken";

export function requireAuth(req, res, next) {
  const token = req.cookies?.session;

  if (!token) {
    return res.status(401).json({ error: "Not signed in." });
  }

  try {
    req.user = jwt.verify(token, process.env.SESSION_SECRET);
    return next();
  } catch {
    return res.status(401).json({ error: "Session expired. Please sign in again." });
  }
}
