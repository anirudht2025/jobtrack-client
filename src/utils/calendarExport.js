function toUtcCompact(date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function escapeIcsText(value) {
  return String(value || "")
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

export function buildGoogleCalendarUrl({ company, title, interviewAt, notes }) {
  if (!interviewAt) return "";
  const start = new Date(interviewAt);
  if (Number.isNaN(start.getTime())) return "";

  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Interview: ${company} — ${title}`,
    dates: `${toUtcCompact(start)}/${toUtcCompact(end)}`,
  });

  if (notes) {
    params.set("details", notes);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadInterviewIcs({ id, company, title, interviewAt, notes }) {
  if (!interviewAt) return;
  const start = new Date(interviewAt);
  if (Number.isNaN(start.getTime())) return;

  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const uid = `${id || Date.now()}@jobtrack`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//JobTrack//Interview//EN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${toUtcCompact(new Date())}`,
    `DTSTART:${toUtcCompact(start)}`,
    `DTEND:${toUtcCompact(end)}`,
    `SUMMARY:${escapeIcsText(`Interview: ${company} — ${title}`)}`,
    ...(notes ? [`DESCRIPTION:${escapeIcsText(notes)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  const blob = new Blob([lines.join("\r\n")], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${company.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-interview.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
