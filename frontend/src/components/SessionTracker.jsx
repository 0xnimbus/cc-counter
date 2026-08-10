import { useEffect, useState } from "react";
import KpiCounter from "./KpiCounter.jsx";
import { KPI_DEFS } from "../kpis.js";

function formatElapsed(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const mm = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const ss = String(totalSeconds % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export default function SessionTracker({ kpis, setKpis, startedAt, onEndSession }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const increment = (key) => setKpis((prev) => ({ ...prev, [key]: prev[key] + 1 }));
  const decrement = (key) =>
    setKpis((prev) => ({ ...prev, [key]: Math.max(0, prev[key] - 1) }));

  return (
    <div className="card card-wide">
      <div className="session-header">
        <div>
          <h2>Session in progress</h2>
          <p className="subtitle" style={{ marginBottom: 0 }}>
            Tap + as each call happens. Nothing is saved until you end the session.
          </p>
        </div>
        <div className="timer">{formatElapsed(now - startedAt)}</div>
      </div>

      <div className="kpi-grid">
        {KPI_DEFS.map(({ key, label }) => (
          <KpiCounter
            key={key}
            label={label}
            count={kpis[key]}
            onIncrement={() => increment(key)}
            onDecrement={() => decrement(key)}
          />
        ))}
      </div>

      <div className="actions-row">
        <button type="button" className="btn-primary" onClick={onEndSession}>
          End Session
        </button>
      </div>
    </div>
  );
}
