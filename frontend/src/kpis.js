export const KPI_DEFS = [
  { key: "dna", label: "DNA" },
  { key: "call1", label: "Call 1" },
  { key: "call2", label: "Call 2" },
  { key: "call3", label: "Call 3" },
  { key: "emailed", label: "Emailed" },
  { key: "declined", label: "Declined" },
  { key: "meetingBooked", label: "Meeting Booked" },
  { key: "texted", label: "Texted" },
];

export function emptyKpis() {
  return Object.fromEntries(KPI_DEFS.map((k) => [k.key, 0]));
}
