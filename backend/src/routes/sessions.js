import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { appendSessionRow } from "../services/sheets.js";

const router = Router();

const KPI_FIELDS = [
  "dna",
  "call1",
  "call2",
  "call3",
  "emailed",
  "declined",
  "meetingBooked",
  "texted",
];

function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

router.post("/", requireAuth, async (req, res) => {
  const { kpis, startedAt, endedAt } = req.body;

  if (!kpis || typeof kpis !== "object") {
    return res.status(400).json({ error: "Missing kpis." });
  }
  if (!startedAt || !endedAt) {
    return res.status(400).json({ error: "Missing startedAt/endedAt." });
  }

  const start = new Date(startedAt);
  const end = new Date(endedAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return res.status(400).json({ error: "Invalid startedAt/endedAt." });
  }

  const counts = KPI_FIELDS.map((field) => {
    const value = Number(kpis[field]);
    return Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
  });

  const durationSeconds = Math.max(0, (end.getTime() - start.getTime()) / 1000);

  const row = [
    new Date().toISOString(),
    req.user.name,
    req.user.username,
    start.toISOString(),
    end.toISOString(),
    formatDuration(durationSeconds),
    ...counts,
  ];

  try {
    await appendSessionRow(row);
    return res.json({ ok: true });
  } catch (err) {
    console.error("Failed to append session to Google Sheets:", err.message);
    return res.status(502).json({ error: "Could not save session to Google Sheets." });
  }
});

export default router;
