const escapeText = (text) =>
  text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

const compact = (date) => date.toISOString().replace(/[-:]|\.\d+/g, "");

// An all-day event, in the format every calendar app can open.
export const dueDateEvent = ({ _id, title, dueDate }, now = new Date()) => {
  const start = new Date(`${dueDate}T00:00:00Z`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NatSet//Due dates//EN",
    "BEGIN:VEVENT",
    `UID:${_id}@natset`,
    `DTSTAMP:${compact(now)}`,
    `DTSTART;VALUE=DATE:${compact(start).slice(0, 8)}`,
    `DTEND;VALUE=DATE:${compact(end).slice(0, 8)}`,
    `SUMMARY:${escapeText(`Due: ${title}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
};

export const downloadDueDate = (project) => {
  const url = URL.createObjectURL(
    new Blob([dueDateEvent(project)], { type: "text/calendar" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "natset-due-date.ics";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
