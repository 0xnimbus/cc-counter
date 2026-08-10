import { useEffect, useRef } from "react";

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export default function Login({ onSignedIn, onError }) {
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!CLIENT_ID) {
      onError("Missing VITE_GOOGLE_CLIENT_ID. See frontend/.env.example.");
      return;
    }

    function init() {
      if (!window.google?.accounts?.id || !buttonRef.current) return;

      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: (response) => onSignedIn(response.credential),
      });

      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: "outline",
        size: "large",
        shape: "pill",
        text: "signin_with",
      });
    }

    if (window.google?.accounts?.id) {
      init();
    } else {
      const script = document.querySelector('script[src*="accounts.google.com/gsi/client"]');
      script?.addEventListener("load", init);
      return () => script?.removeEventListener("load", init);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="card center-column-card">
      <h1>CC Counter</h1>
      <p className="subtitle">Track your cold-call KPIs and send them straight to Google Sheets.</p>
      <div ref={buttonRef} />
    </div>
  );
}
