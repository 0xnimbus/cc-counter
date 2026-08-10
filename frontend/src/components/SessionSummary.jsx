import { useState } from "react";
import { KPI_DEFS } from "../kpis.js";
import { submitSession } from "../api.js";

function formatDuration(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const mm = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const ss = String(totalSeconds % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export default function SessionSummary({ kpis, startedAt, endedAt, onResume, onDone }) {
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit() {
    setSubmitting(true);
    setError("");
    try {
      await submitSession({
        kpis,
        startedAt: new Date(startedAt).toISOString(),
        endedAt: new Date(endedAt).toISOString(),
      });
      setSubmitted(true);
    } catch (err) {
      setError(err.message || "Something went wrong submitting your session.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card">
      <h2>Session summary</h2>
      <p className="subtitle">Duration: {formatDuration(endedAt - startedAt)}</p>

      {error && <div className="error-banner">{error}</div>}
      {submitted && <div className="success-banner">Saved to Google Sheets. Nice work!</div>}

      <table className="summary-table">
        <tbody>
          {KPI_DEFS.map(({ key, label }) => (
            <tr key={key}>
              <td>{label}</td>
              <td>{kpis[key]}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {submitted ? (
        <div className="actions-row">
          <button type="button" className="btn-primary" onClick={onDone}>
            Start New Session
          </button>
        </div>
      ) : (
        <div className="actions-row">
          <button type="button" className="btn-secondary" onClick={onResume} disabled={submitting}>
            Back to session
          </button>
          <button type="button" className="btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Submitting…" : "Submit to Google Sheets"}
          </button>
        </div>
      )}
    </div>
  );
}
