import { useEffect, useState } from "react";
import Login from "./components/Login.jsx";
import SessionTracker from "./components/SessionTracker.jsx";
import SessionSummary from "./components/SessionSummary.jsx";
import { emptyKpis } from "./kpis.js";
import { getCurrentUser, signInWithGoogle, signOut } from "./api.js";

export default function App() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState("");

  const [stage, setStage] = useState("idle"); // idle | tracking | summary
  const [kpis, setKpis] = useState(emptyKpis());
  const [startedAt, setStartedAt] = useState(null);
  const [endedAt, setEndedAt] = useState(null);

  useEffect(() => {
    getCurrentUser()
      .then(({ user }) => setUser(user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function handleSignedIn(credential) {
    setAuthError("");
    try {
      const { user } = await signInWithGoogle(credential);
      setUser(user);
    } catch (err) {
      setAuthError(err.message || "Sign-in failed.");
    }
  }

  async function handleSignOut() {
    await signOut().catch(() => {});
    setUser(null);
    setStage("idle");
  }

  function startSession() {
    setKpis(emptyKpis());
    setStartedAt(Date.now());
    setEndedAt(null);
    setStage("tracking");
  }

  function endSession() {
    setEndedAt(Date.now());
    setStage("summary");
  }

  function resetToIdle() {
    setKpis(emptyKpis());
    setStartedAt(null);
    setEndedAt(null);
    setStage("idle");
  }

  return (
    <div className="app-shell">
      <div className="header">
        <div className="brand">
          <span className="brand-dot" />
          CC Counter
        </div>
        {user && (
          <div className="user-pill">
            <img src={user.picture} alt="" referrerPolicy="no-referrer" />
            <span>{user.name}</span>
            <button type="button" className="btn-link" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        )}
      </div>

      <div className="center-column">
        {loading ? (
          <p className="subtitle">Loading…</p>
        ) : !user ? (
          <>
            {authError && <div className="error-banner">{authError}</div>}
            <Login onSignedIn={handleSignedIn} onError={setAuthError} />
          </>
        ) : stage === "idle" ? (
          <div className="card">
            <h2>Ready when you are</h2>
            <p className="subtitle">Start a session to begin logging dials, connects, and appointments.</p>
            <div className="actions-row">
              <button type="button" className="btn-primary" onClick={startSession}>
                Start Session
              </button>
            </div>
          </div>
        ) : stage === "tracking" ? (
          <SessionTracker kpis={kpis} setKpis={setKpis} startedAt={startedAt} onEndSession={endSession} />
        ) : (
          <SessionSummary
            kpis={kpis}
            startedAt={startedAt}
            endedAt={endedAt}
            onResume={() => setStage("tracking")}
            onDone={resetToIdle}
          />
        )}
      </div>

      <p className="footer-note">Signed in with Google · Data is only saved when you submit a session.</p>
    </div>
  );
}
