import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  Clock3,
  MessageSquareText,
} from "lucide-react";
import api from "../api/axiosInstance";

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

    if (dueDate < today) return { label: "Overdue", style: "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300" };
    if (dueDate === today) return { label: "Due today", style: "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-300" };
    return { label: "Coming up", style: "bg-lime-green/20 text-app-text" };
  }

  const interviewDay = eventDateKey(reminder);
  if (interviewDay === localDateKey(new Date())) {
    return { label: "Today", style: "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-300" };
  }
  return { label: "Coming up", style: "bg-lime-green/20 text-app-text" };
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
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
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
    <section className="my-auto w-full py-12 sm:py-16" aria-labelledby="calendar-title">
      <header className="border-b border-app-muted/20 pb-8">
        <p className="mb-3 text-sm font-medium uppercase tracking-[0.16em] text-app-muted">
          Interviews and follow-ups
        </p>
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 id="calendar-title" className="text-4xl font-semibold tracking-tight sm:text-5xl">
              Calendar
            </h1>
            <p className="mt-4 max-w-2xl leading-7 text-app-muted">
              See interview dates at a glance and keep follow-ups from slipping through.
            </p>
          </div>
          <Link
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-lime-green px-5 py-3 text-sm font-semibold text-midnight-black transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
            to="/applications"
          >
            Manage applications <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </header>

      {isLoading && (
        <p className="mt-8 text-app-muted" role="status" aria-live="polite">
          Loading calendar…
        </p>
      )}

      {!isLoading && error && (
        <div className="mt-8" role="alert">
          <p className="text-app-muted">{error}</p>
          {error === "Please log in to view your calendar." && (
            <Link className="mt-3 inline-block font-semibold underline underline-offset-4" to="/login">
              Go to log in
            </Link>
          )}
        </div>
      )}

      {!isLoading && !error && (
        <div className="mt-8 grid items-start 2xl:grid-cols-[minmax(0,1.55fr)_minmax(18rem,0.75fr)]" style={{ columnGap: "4rem", rowGap: "4rem" }}>
          <section className="min-w-0 rounded-2xl border border-app-muted/20 bg-app-surface p-3 sm:p-6" aria-label={`${monthTitle} calendar`}>
            <div className="flex flex-wrap items-center justify-between gap-3 px-2 pb-4 sm:px-1">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">{monthTitle}</h2>
                <p className="mt-1 text-sm text-app-muted">
                  {monthEventCount} scheduled {monthEventCount === 1 ? "item" : "items"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={showCurrentMonth}
                  className="rounded-full border border-app-muted/25 px-3 py-2 text-sm font-medium hover:bg-app-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  aria-label="Previous month"
                  className="flex size-10 items-center justify-center rounded-full border border-app-muted/25 hover:bg-app-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
                >
                  <ArrowLeft size={17} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  aria-label="Next month"
                  className="flex size-10 items-center justify-center rounded-full border border-app-muted/25 hover:bg-app-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
                >
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mx-2 grid grid-cols-7 border-b border-app-muted/20 pb-2 text-center text-xs font-semibold uppercase tracking-wide text-app-muted sm:text-sm" style={MONTH_GRID_STYLE}>
              {WEEKDAYS.map((weekday) => <div className="py-2" key={weekday}>{weekday}</div>)}
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="w-full min-w-0" style={{ containerType: "inline-size" }}>
                <div className="calendar-day-grid grid grid-cols-7 gap-2 rounded-2xl bg-app-muted/25 p-2" role="grid" aria-label={monthTitle} style={MONTH_GRID_STYLE}>
                  {calendarCells.map((cell, index) => {
                    if (!cell) {
                      return <div className="rounded-lg border border-app-muted/25 bg-app-surface" key={`empty-${index}`} aria-hidden="true" />;
                    }

                    const dayEvents = eventsByDate.get(cell.dateKey) ?? [];
                    const isToday = cell.dateKey === localDateKey(new Date());
                    const isWeekend = cell.date.getDay() === 0 || cell.date.getDay() === 6;
                    const hasInterview = dayEvents.some((event) => event.type === "Interview");
                    const hasFollowUp = dayEvents.some((event) => event.type === "Follow-up");

                    const dayStyle = isToday
                      ? "border-lime-green bg-lime-green/15 ring-2 ring-inset ring-lime-green"
                      : hasInterview
                        ? "border-lime-green/60 bg-lime-green/10"
                        : hasFollowUp
                          ? "border-amber-400/60 bg-amber-100/60 dark:bg-amber-950/20"
                          : isWeekend
                            ? "border-app-muted/25 bg-app-background/35"
                            : "border-app-muted/25 bg-app-surface";

                    return (
                      <div className={`calendar-day-cell min-h-0 min-w-0 rounded-lg border p-1.5 transition-colors sm:p-2 ${dayStyle}`} role="gridcell" key={cell.dateKey}>
                        <button
                          type="button"
                          disabled={dayEvents.length === 0}
                          onClick={() => setSelectedEventId(dayEvents[0]?.id)}
                          aria-label={`${cell.date.toLocaleDateString(undefined, { dateStyle: "full" })}${dayEvents.length ? `, ${dayEvents.length} scheduled ${dayEvents.length === 1 ? "item" : "items"}. Select to view details.` : ", no scheduled items"}`}
                          aria-pressed={Boolean(selectedEvent && eventDateKey(selectedEvent) === cell.dateKey)}
                          className={`calendar-day-button flex h-full w-full flex-col rounded-md p-1 text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-lime-green sm:p-1.5 ${dayEvents.length ? "cursor-pointer" : "cursor-default"} disabled:opacity-100`}
                        >
                          <span className={`calendar-day-number flex size-5 items-center justify-center rounded-full text-[10px] font-semibold sm:size-8 sm:text-sm ${isToday ? "bg-lime-green text-midnight-black" : "text-app-muted"}`}>
                            {cell.dayNumber}
                          </span>
                          {dayEvents.length > 0 && (
                            <span className="mt-auto flex gap-1 pb-1 pl-1" aria-hidden="true">
                              {hasInterview && <span className="size-2 rounded-full bg-lime-green" />}
                              {hasFollowUp && <span className="size-2 rounded-full bg-amber-400" />}
                              {dayEvents.length > 2 && <span className="text-[10px] font-medium leading-none text-app-muted">+{dayEvents.length - 2}</span>}
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 px-2 pt-4 text-xs text-app-muted sm:text-sm">
              <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full bg-lime-green" aria-hidden="true" /> Interview</span>
              <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full bg-amber-400" aria-hidden="true" /> Follow-up</span>
            </div>

            {selectedEvent && (
              <article className="mt-5 rounded-xl border border-app-muted/20 bg-app-background p-4 sm:p-5" aria-live="polite">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-lime-green">{selectedEvent.type}</p>
                    <h3 className="mt-1 text-lg font-semibold">{selectedEvent.company}</h3>
                    <p className="mt-1 text-sm text-app-muted">{selectedEvent.title}</p>
                  </div>
                  <Link className="inline-flex items-center gap-1 text-sm font-semibold underline underline-offset-4 hover:text-lime-green" to={`/applications/${selectedEvent.applicationId}/edit`}>
                    Edit details <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
                <p className="mt-4 flex items-center gap-2 text-sm"><Clock3 size={16} className="text-app-muted" aria-hidden="true" />{formatEventDate(selectedEvent)}{selectedEvent.timeZone ? ` (${selectedEvent.timeZone})` : ""}</p>
                {selectedEvent.notes && <p className="mt-3 flex items-start gap-2 text-sm leading-6 text-app-muted"><MessageSquareText size={16} className="mt-1 shrink-0" aria-hidden="true" />{selectedEvent.notes}</p>}
              </article>
            )}
          </section>

          <aside className="rounded-2xl border border-app-muted/20 bg-app-surface p-5 sm:p-6" aria-labelledby="reminders-title">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-lime-green/15 text-lime-green">
                <BellRing size={20} aria-hidden="true" />
              </span>
              <div>
                <h2 id="reminders-title" className="text-xl font-semibold">Reminders</h2>
                <p className="mt-1 text-sm text-app-muted">Overdue follow-ups and dates coming up in the next 7 days.</p>
              </div>
            </div>

            <div className="mt-4 border-b border-app-muted/15 pb-4">
              {notificationPermission === "granted" ? (
                <p className="text-sm font-medium text-lime-green" role="status">
                  Browser reminders are enabled while JobTrack is open.
                </p>
              ) : notificationPermission === "denied" ? (
                <p className="text-sm text-app-muted">
                  Notifications are blocked in your browser settings.
                </p>
              ) : notificationPermission === "unsupported" ? (
                <p className="text-sm text-app-muted">
                  This browser does not support notifications.
                </p>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="max-w-md text-sm text-app-muted">
                    Get a reminder 30 minutes before each interview and on the day a follow-up is due.
                  </p>
                  <button
                    className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-app-muted/25 px-4 py-2 text-sm font-semibold transition-colors hover:bg-app-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
                    type="button"
                    onClick={enableBrowserNotifications}
                  >
                    <BellRing size={16} aria-hidden="true" />
                    Enable notifications
                  </button>
                </div>
              )}
            </div>

            {reminders.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-app-muted/30 p-4">
                <p className="text-sm leading-6 text-app-muted">You’re all caught up. Add interview or follow-up dates to an application to see reminders here.</p>
                <Link className="mt-3 inline-flex items-center gap-1 text-sm font-semibold underline underline-offset-4" to="/applications">
                  Set a reminder <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <ul className="mt-5 space-y-3">
                {reminders.map((reminder) => {
                  const timing = reminderTiming(reminder);

                  return (
                    <li className="rounded-xl border border-app-muted/15 p-3" key={reminder.id}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wide text-app-muted">{reminder.type}</span>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${timing.style}`}>{timing.label}</span>
                      </div>
                      <p className="mt-2 font-semibold">{reminder.company}</p>
                      <p className="mt-0.5 text-sm text-app-muted">{reminder.title}</p>
                      <p className="mt-2 text-xs text-app-muted">{formatEventDate(reminder)}</p>
                      <Link className="mt-3 inline-flex items-center gap-1 text-sm font-semibold underline underline-offset-4 hover:text-lime-green" to={`/applications/${reminder.applicationId}/edit`}>
                        Update date <ArrowRight size={13} aria-hidden="true" />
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
