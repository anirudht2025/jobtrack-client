import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  CalendarPlus,
  Clock3,
  Download,
  MessageSquareText,
} from "lucide-react";
import api from "../api/axiosInstance";
import {
  buildGoogleCalendarUrl,
  downloadInterviewIcs,
} from "../utils/calendarExport";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_GRID_STYLE = {
  display: "grid",
  gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
};

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function eventDateKey(event) {
  return event.type === "Follow-up"
    ? String(event.date).slice(0, 10)
    : localDateKey(new Date(event.date));
}

function formatEventDate(event) {
  if (event.type === "Follow-up") {
    const [year, month, day] = eventDateKey(event).split("-").map(Number);
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "full",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(year, month - 1, day, 12)));
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "full",
    timeStyle: "short",
    ...(event.timeZone ? { timeZone: event.timeZone } : {}),
  }).format(new Date(event.date));
}

function reminderTiming(reminder) {
  if (reminder.type === "Follow-up") {
    const today = localDateKey(new Date());
    const dueDate = eventDateKey(reminder);

    if (dueDate < today) {
      return {
        label: "Overdue",
        style:
          "bg-red-50 text-red-700 ring-1 ring-red-200 dark:bg-red-950/60 dark:text-red-300 dark:ring-red-800/60",
      };
    }
    if (dueDate === today) {
      return {
        label: "Due today",
        style:
          "bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/60",
      };
    }
    return {
      label: "Coming up",
      style:
        "bg-teal-50 text-teal-800 ring-1 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800/60",
    };
  }

  const interviewDay = eventDateKey(reminder);
  if (interviewDay === localDateKey(new Date())) {
    return {
      label: "Today",
      style:
        "bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/60",
    };
  }
  return {
    label: "Coming up",
    style:
      "bg-teal-50 text-teal-800 ring-1 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800/60",
  };
}

function CalendarPage() {
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [events, setEvents] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notificationPermission, setNotificationPermission] = useState(() =>
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported",
  );

  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const monthTitle = visibleMonth.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  useEffect(() => {
    const controller = new AbortController();

    api
      .get("/api/calendar", {
        params: { year, month: month + 1 },
        signal: controller.signal,
      })
      .then((response) => {
        setEvents(response.data.events);
        setReminders(response.data.reminders);
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setError(
            requestError.response?.status === 401
              ? "Please log in to view your calendar."
              : "Unable to load your calendar. Please try again.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [year, month]);

  const eventsByDate = useMemo(() => {
    const grouped = new Map();
    const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}-`;

    for (const event of events) {
      const dateKey = eventDateKey(event);
      if (!dateKey.startsWith(monthPrefix)) continue;
      const dayEvents = grouped.get(dateKey) ?? [];
      grouped.set(dateKey, [...dayEvents, { ...event, dateKey }]);
    }

    return grouped;
  }, [events, month, year]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const count = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

    return Array.from({ length: count }, (_, index) => {
      const dayNumber = index - firstWeekday + 1;
      if (dayNumber < 1 || dayNumber > daysInMonth) return null;
      const date = new Date(year, month, dayNumber);
      return { date, dateKey: localDateKey(date), dayNumber };
    });
  }, [month, year]);

  const selectedEvent = events.find((event) => event.id === selectedEventId);
  const monthEventCount = [...eventsByDate.values()].reduce(
    (total, dayEvents) => total + dayEvents.length,
    0,
  );

  function changeMonth(amount) {
    setIsLoading(true);
    setError("");
    setSelectedEventId("");
    setVisibleMonth(
      (current) => new Date(current.getFullYear(), current.getMonth() + amount, 1),
    );
  }

  function showCurrentMonth() {
    const now = new Date();
    if (year !== now.getFullYear() || month !== now.getMonth()) {
      setIsLoading(true);
      setError("");
      setSelectedEventId("");
      setVisibleMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    }
  }

  async function enableBrowserNotifications() {
    if (!("Notification" in window)) {
      setNotificationPermission("unsupported");
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      window.dispatchEvent(new Event("jobtrack-notification-permission"));
    } catch {
      setNotificationPermission("denied");
    }
  }

  return (
    <section className="w-full" aria-labelledby="calendar-title">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-app-border pb-4">
        <h1 id="calendar-title" className="text-xl font-semibold tracking-tight">
          Calendar
        </h1>
        <Link
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-app-border bg-app-surface px-3.5 text-sm font-medium transition-colors hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
          to="/applications"
        >
          Applications <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </header>

      {isLoading && (
        <p className="mt-6 text-sm text-app-muted" role="status" aria-live="polite">
          Loading calendar…
        </p>
      )}

      {!isLoading && error && (
        <div className="mt-6 rounded-xl border border-app-border bg-app-surface p-5" role="alert">
          <p className="text-sm text-app-muted">{error}</p>
          {error === "Please log in to view your calendar." && (
            <Link className="mt-3 inline-block text-sm font-medium underline underline-offset-4" to="/login">
              Go to log in
            </Link>
          )}
        </div>
      )}

      {!isLoading && !error && (
        <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
          <section className="glass-panel min-w-0 rounded-xl border border-app-border p-4 sm:p-5" aria-label={`${monthTitle} calendar`}>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">{monthTitle}</h2>
                <p className="mt-0.5 text-xs text-app-muted">
                  {monthEventCount} scheduled {monthEventCount === 1 ? "item" : "items"}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={showCurrentMonth}
                  className="h-8 cursor-pointer rounded-lg border border-app-border px-3 text-xs font-medium transition-colors hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  aria-label="Previous month"
                  className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-app-border transition-colors hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  aria-label="Next month"
                  className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-app-border transition-colors hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
                >
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 border-b border-app-border pb-2 text-center text-xs font-medium text-app-muted" style={MONTH_GRID_STYLE}>
              {WEEKDAYS.map((weekday) => <div className="py-1.5" key={weekday}>{weekday}</div>)}
            </div>

            <div className="overflow-x-auto pt-2">
              <div className="w-full min-w-0" style={{ containerType: "inline-size" }}>
                <div className="calendar-day-grid grid grid-cols-7 gap-1.5 rounded-xl bg-app-surface-subtle p-1.5" role="grid" aria-label={monthTitle} style={MONTH_GRID_STYLE}>
                  {calendarCells.map((cell, index) => {
                    if (!cell) {
                      return <div className="rounded-lg border border-transparent bg-app-background/40" key={`empty-${index}`} aria-hidden="true" />;
                    }

                    const dayEvents = eventsByDate.get(cell.dateKey) ?? [];
                    const isToday = cell.dateKey === localDateKey(new Date());
                    const isWeekend = cell.date.getDay() === 0 || cell.date.getDay() === 6;
                    const hasInterview = dayEvents.some((event) => event.type === "Interview");
                    const hasFollowUp = dayEvents.some((event) => event.type === "Follow-up");

                    const dayStyle = isToday
                      ? "border-app-brand bg-app-brand/10 ring-1 ring-inset ring-app-brand"
                      : hasInterview
                        ? "border-app-brand/50 bg-app-surface"
                        : hasFollowUp
                          ? "border-amber-400/60 bg-amber-50/70 dark:bg-amber-950/20"
                          : isWeekend
                            ? "border-app-border/60 bg-app-background/60"
                            : "border-app-border bg-app-surface";

                    return (
                      <div className={`calendar-day-cell min-h-0 min-w-0 rounded-lg border p-1 transition-colors sm:p-1.5 ${dayStyle}`} role="gridcell" key={cell.dateKey}>
                        <button
                          type="button"
                          disabled={dayEvents.length === 0}
                          onClick={() => setSelectedEventId(dayEvents[0]?.id)}
                          aria-label={`${cell.date.toLocaleDateString(undefined, { dateStyle: "full" })}${dayEvents.length ? `, ${dayEvents.length} scheduled ${dayEvents.length === 1 ? "item" : "items"}. Select to view details.` : ", no scheduled items"}`}
                          aria-pressed={Boolean(selectedEvent && eventDateKey(selectedEvent) === cell.dateKey)}
                          className={`calendar-day-button flex h-full w-full flex-col rounded-md p-1 text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-app-brand ${dayEvents.length ? "cursor-pointer" : "cursor-default"} disabled:opacity-100`}
                        >
                          <span className={`calendar-day-number flex size-5 items-center justify-center rounded-md font-mono text-[10px] font-medium sm:size-6 sm:text-xs ${isToday ? "bg-app-accent text-app-accent-fg" : "text-app-muted"}`}>
                            {cell.dayNumber}
                          </span>
                          {dayEvents.length > 0 && (
                            <span className="mt-auto flex items-center gap-1 pb-0.5 pl-0.5" aria-hidden="true">
                              {hasInterview && <span className="size-1.5 rounded-full bg-app-brand" />}
                              {hasFollowUp && <span className="size-1.5 rounded-full bg-amber-500" />}
                              {dayEvents.length > 2 && <span className="font-mono text-[10px] leading-none text-app-muted">+{dayEvents.length - 2}</span>}
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-3 text-xs text-app-muted">
              <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-app-brand" aria-hidden="true" /> Interview</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-amber-500" aria-hidden="true" /> Follow-up</span>
            </div>

            {selectedEvent && (
              <article className="mt-4 rounded-lg border border-app-border bg-app-background p-4" aria-live="polite">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-app-brand">{selectedEvent.type}</p>
                    <h3 className="mt-0.5 text-base font-semibold">{selectedEvent.company}</h3>
                    <p className="text-sm text-app-muted">{selectedEvent.title}</p>
                  </div>
                  <Link className="inline-flex items-center gap-1 text-xs font-medium underline decoration-app-border underline-offset-4 hover:text-app-brand" to={`/applications/${selectedEvent.applicationId}/edit`}>
                    Edit details <ArrowRight size={12} aria-hidden="true" />
                  </Link>
                </div>
                <p className="mt-3 flex items-center gap-2 text-xs text-app-text">
                  <Clock3 size={14} className="text-app-muted" aria-hidden="true" />
                  {formatEventDate(selectedEvent)}{selectedEvent.timeZone ? ` (${selectedEvent.timeZone})` : ""}
                </p>
                {selectedEvent.notes && (
                  <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-app-muted">
                    <MessageSquareText size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                    {selectedEvent.notes}
                  </p>
                )}
                {selectedEvent.type === "Interview" && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-app-border pt-3">
                    <a
                      href={buildGoogleCalendarUrl({
                        company: selectedEvent.company,
                        title: selectedEvent.title,
                        interviewAt: selectedEvent.date,
                        notes: selectedEvent.notes,
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-app-border bg-app-surface px-2.5 text-xs font-medium text-app-text transition-colors hover:bg-app-surface-subtle"
                    >
                      <CalendarPlus size={13} aria-hidden="true" />
                      Add to Google Calendar
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        downloadInterviewIcs({
                          id: selectedEvent.applicationId,
                          company: selectedEvent.company,
                          title: selectedEvent.title,
                          interviewAt: selectedEvent.date,
                          notes: selectedEvent.notes,
                        })
                      }
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-app-border bg-app-surface px-2.5 text-xs font-medium text-app-text transition-colors hover:bg-app-surface-subtle"
                    >
                      <Download size={13} aria-hidden="true" />
                      Download .ics
                    </button>
                  </div>
                )}
              </article>
            )}
          </section>

          <aside className="glass-panel rounded-xl border border-app-border p-5" aria-labelledby="reminders-title">
            <div className="flex items-center gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-app-surface-subtle text-app-brand">
                <BellRing size={15} aria-hidden="true" />
              </span>
              <h2 id="reminders-title" className="text-sm font-semibold">Reminders</h2>
            </div>

            <div className="mt-3.5 border-b border-app-border pb-3.5">
              {notificationPermission === "granted" ? (
                <p className="text-xs font-medium text-app-brand" role="status">
                  Browser reminders enabled
                </p>
              ) : notificationPermission === "denied" ? (
                <p className="text-xs text-app-muted">
                  Notifications blocked in browser settings.
                </p>
              ) : notificationPermission === "unsupported" ? (
                <p className="text-xs text-app-muted">
                  Browser notifications unsupported.
                </p>
              ) : (
                <button
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-app-border px-3 text-xs font-medium transition-colors hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
                  type="button"
                  onClick={enableBrowserNotifications}
                >
                  <BellRing size={13} aria-hidden="true" />
                  Enable browser notifications
                </button>
              )}
            </div>

            {reminders.length === 0 ? (
              <p className="mt-4 text-xs text-app-muted">
                No upcoming reminders.
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {reminders.map((reminder) => {
                  const timing = reminderTiming(reminder);

                  return (
                    <li className="rounded-lg border border-app-border bg-app-background/50 p-3" key={reminder.id}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-app-muted">{reminder.type}</span>
                        <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${timing.style}`}>{timing.label}</span>
                      </div>
                      <p className="mt-1.5 text-sm font-medium">{reminder.company}</p>
                      <p className="text-xs text-app-muted">{reminder.title}</p>
                      <p className="mt-1.5 font-mono text-[11px] text-app-muted">{formatEventDate(reminder)}</p>
                      <Link className="mt-2 inline-flex items-center gap-1 text-xs font-medium underline decoration-app-border underline-offset-4 hover:text-app-brand" to={`/applications/${reminder.applicationId}/edit`}>
                        Update date <ArrowRight size={12} aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}

export default CalendarPage;
