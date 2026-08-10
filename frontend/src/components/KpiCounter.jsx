export default function KpiCounter({ label, count, onIncrement, onDecrement }) {
  return (
    <div className="kpi-card">
      <span className="kpi-label">{label}</span>
      <span className="kpi-count">{count}</span>
      <div className="kpi-buttons">
        <button type="button" className="minus" onClick={onDecrement} disabled={count === 0} aria-label={`Decrease ${label}`}>
          −
        </button>
        <button type="button" onClick={onIncrement} aria-label={`Increase ${label}`}>
          +
        </button>
      </div>
    </div>
  );
}
