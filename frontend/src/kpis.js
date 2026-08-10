export const KPI_DEFS = [
  { key: "dials", label: "Dials" },
  { key: "connects", label: "Connects" },
  { key: "voicemails", label: "Voicemails" },
  { key: "appointmentsSet", label: "Appointments Set" },
  { key: "notInterested", label: "Not Interested" },
  { key: "followUps", label: "Follow-ups Scheduled" },
];

export function emptyKpis() {
  return Object.fromEntries(KPI_DEFS.map((k) => [k.key, 0]));
}
