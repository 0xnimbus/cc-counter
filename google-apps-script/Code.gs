/**
 * CC Counter — Sheets bridge.
 *
 * Paste this into the Apps Script editor attached to your Google Sheet
 * (Extensions > Apps Script), replace SHARED_SECRET below, then deploy it
 * as a Web App (see README.md for the full walkthrough). The backend POSTs
 * session rows here instead of talking to the Sheets API directly, so no
 * Google Cloud project or service account is needed.
 */

// Must match GOOGLE_APPS_SCRIPT_SECRET in backend/.env.
// Generate one with: node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
const SHARED_SECRET = "replace-with-a-long-random-string";

// The tab within this spreadsheet that rows get appended to.
const SHEET_NAME = "Sheet1";

// Written automatically as row 1 the first time this sheet receives data.
// Keep this in the same order as the row array the backend sends
// (backend/src/routes/sessions.js).
const HEADER_ROW = [
  "Submitted At",
  "Name",
  "Username",
  "Session Start",
  "Session End",
  "Duration",
  "DNA",
  "Call 1",
  "Call 2",
  "Call 3",
  "Emailed",
  "Declined",
  "Meeting Booked",
  "Texted",
];

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);

    if (!SHARED_SECRET || payload.secret !== SHARED_SECRET) {
      return jsonResponse({ error: "Unauthorized" });
    }
    if (!Array.isArray(payload.row)) {
      return jsonResponse({ error: "Missing row." });
    }

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) {
      return jsonResponse({ error: `Sheet tab "${SHEET_NAME}" not found.` });
    }

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADER_ROW);
    }

    sheet.appendRow(payload.row);
    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ error: String(err) });
  }
}

function jsonResponse(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(
    ContentService.MimeType.JSON
  );
}
