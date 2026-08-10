// Sends session rows to a Google Apps Script Web App bound to the target
// sheet, instead of talking to the Sheets API directly. This avoids needing
// a Google Cloud project, enabled APIs, or a service account key — the
// script itself holds the permission to edit the sheet.
export async function appendSessionRow(row) {
  const url = process.env.GOOGLE_APPS_SCRIPT_URL;
  const secret = process.env.GOOGLE_APPS_SCRIPT_SECRET;

  if (!url) {
    throw new Error("GOOGLE_APPS_SCRIPT_URL is not configured.");
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret, row }),
    redirect: "follow",
  });

  let body = null;
  try {
    body = await res.json();
  } catch {
    // Apps Script sometimes returns non-JSON on auth/redirect failures;
    // the !res.ok / !body?.ok check below still surfaces a useful error.
  }

  if (!res.ok || !body?.ok) {
    throw new Error(body?.error || `Apps Script request failed (${res.status})`);
  }
}
