import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Activity,
  BriefcaseBusiness,
  CalendarDays,
  Menu,
  LayoutDashboard,
  LoaderCircle,
  Moon,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router";
import api from "../api/axiosInstance";
import {
  sessionCheckFailed,
  sessionCheckStarted,
  sessionMissing,
  sessionRestored,
} from "../features/auth/authSlice";
import { toggleTheme } from "../features/theme/themeSlice";

const SENT_REMINDERS_KEY = "jobtrack-sent-browser-reminders";

function getInitialNotificationPermission() {
  return typeof window !== "undefined" && "Notification" in window
    ? Notification.permission
    : "unsupported";
}

function loadSentReminderKeys() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(SENT_REMINDERS_KEY) || "[]");
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}

function getDueReminderNotification(reminder, now) {
  if (reminder.type === "Interview") {
    const interviewAt = new Date(reminder.date);
    const notifyAt = new Date(interviewAt.getTime() - 30 * 60 * 1000);

    if (now < notifyAt || now >= interviewAt) return null;

    const time = new Intl.DateTimeFormat(undefined, {
      timeStyle: "short",
      ...(reminder.timeZone ? { timeZone: reminder.timeZone } : {}),
    }).format(interviewAt);

    return {
      key: `interview:${reminder.id}`,
      title: "Interview reminder",
      body: `${reminder.company} · ${reminder.title} starts at ${time}`,
    };
  }

  if (reminder.type === "Follow-up") {
    const dueDate = String(reminder.date).slice(0, 10);
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    if (dueDate > today) return null;

    const [year, month, day] = (dueDate < today ? today : dueDate).split("-").map(Number);
    const notifyAt = new Date(year, month - 1, day, 9, 0, 0, 0);
    if (now < notifyAt) return null;

    const isOverdue = dueDate < today;
    return {
      key: `follow-up:${reminder.id}:${isOverdue ? today : dueDate}`,
      title: isOverdue ? "Follow-up is overdue" : "Follow-up due today",
      body: `${reminder.company} · ${reminder.title}`,
    };
  }

  return null;
}

function AppLayout() {
  const theme = useSelector((state) => state.theme.mode);
  const authStatus = useSelector((state) => state.auth.status);
  const authError = useSelector((state) => state.auth.error);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isLogoutConfirmationOpen, setIsLogoutConfirmationOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [isNavigationOpen, setIsNavigationOpen] = useState(false);
  const [reminderCount, setReminderCount] = useState(0);
  const [reminders, setReminders] = useState([]);
  const [notificationPermission, setNotificationPermission] = useState(
    getInitialNotificationPermission,
  );
  const sentReminderKeys = useRef(loadSentReminderKeys());
  const sessionCheckController = useRef(null);

  const checkSession = useCallback(async () => {
    sessionCheckController.current?.abort();
    const controller = new AbortController();
    sessionCheckController.current = controller;

    dispatch(sessionCheckStarted());

    try {
      const response = await api.get("/api/auth/me", {
        signal: controller.signal,
        // Render's free service can take about a minute to wake after inactivity.
        timeout: 90000,
      });
      dispatch(sessionRestored(response.data.user));
    } catch (error) {
      if (controller.signal.aborted) return;

      if (error.response?.status === 401) {
        dispatch(sessionMissing());
        return;
      }

      dispatch(
        sessionCheckFailed(
          error.code === "ECONNABORTED"
            ? "The server is taking longer than expected to wake. Please try again."
            : "Could not check your sign-in status. Check your connection and try again.",
        ),
      );
    }
  }, [dispatch]);

  useEffect(() => {
    checkSession();
    return () => {
      sessionCheckController.current?.abort();
    };
  }, [checkSession]);

  useEffect(() => {
    if (authStatus !== "authenticated") return undefined;

    const controller = new AbortController();
    let isActive = true;

    function loadReminders() {
      api
        .get("/api/calendar/reminders", { signal: controller.signal })
        .then((response) => {
          if (!isActive) return;
          setReminders(response.data.reminders);
          setReminderCount(response.data.reminders.length);
        })
        .catch(() => {
          if (!controller.signal.aborted && isActive) {
            setReminders([]);
            setReminderCount(0);
          }
        });
    }

    loadReminders();
    const refreshTimer = window.setInterval(loadReminders, 5 * 60 * 1000);

    return () => {
      isActive = false;
      window.clearInterval(refreshTimer);
      controller.abort();
    };
  }, [authStatus]);

  useEffect(() => {
    function refreshPermission() {
      setNotificationPermission(getInitialNotificationPermission());
    }

    window.addEventListener("jobtrack-notification-permission", refreshPermission);
    return () =>
      window.removeEventListener("jobtrack-notification-permission", refreshPermission);
  }, []);

  useEffect(() => {
    if (authStatus !== "authenticated" || notificationPermission !== "granted") {
      return undefined;
    }

    function checkReminders() {
      const now = new Date();

      for (const reminder of reminders) {
        const notification = getDueReminderNotification(reminder, now);
        if (!notification || sentReminderKeys.current.has(notification.key)) continue;

        try {
          const browserNotification = new Notification(notification.title, {
            body: notification.body,
            tag: notification.key,
          });
          browserNotification.onclick = () => {
            window.focus();
            navigate(`/applications/${reminder.applicationId}/edit`);
            browserNotification.close();
          };

          sentReminderKeys.current.add(notification.key);
          window.localStorage.setItem(
            SENT_REMINDERS_KEY,
            JSON.stringify([...sentReminderKeys.current]),
          );
        } catch {
          // Keep checking while JobTrack stays open if the browser blocks a notification.
        }
      }
    }

    checkReminders();
    const notificationTimer = window.setInterval(checkReminders, 60 * 1000);
    window.addEventListener("focus", checkReminders);

    return () => {
      window.clearInterval(notificationTimer);
      window.removeEventListener("focus", checkReminders);
    };
  }, [authStatus, navigate, notificationPermission, reminders]);

  function handleThemeToggle() {
    const nextTheme = theme === "dark" ? "light" : "dark";

    document.documentElement.dataset.theme = nextTheme;
    dispatch(toggleTheme());

    try {
      window.localStorage.setItem("jobtrack-theme", nextTheme);
    } catch {
      // The switch still works for this visit if storage is unavailable.
    }
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    setLogoutError("");

    try {
      await api.post("/api/auth/logout");
      dispatch(sessionMissing());
      setIsLogoutConfirmationOpen(false);
      navigate("/login", { replace: true });
    } catch {
      setLogoutError("Could not log out right now. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-app-background px-3 py-6 text-app-text sm:px-10 sm:py-12">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-6xl flex-col sm:min-h-[calc(100vh-6rem)]">
        <header className="flex items-center justify-between gap-0 sm:gap-4">
          <div className="flex items-center gap-1.5 sm:gap-3">
            {authStatus === "authenticated" && (
              <button
                type="button"
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl text-app-muted transition-colors hover:bg-app-surface hover:text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green sm:size-10"
                aria-label={isNavigationOpen ? "Close navigation" : "Open navigation"}
                aria-expanded={isNavigationOpen}
                aria-controls="primary-navigation"
                onClick={() => setIsNavigationOpen((open) => !open)}
              >
                {isNavigationOpen ? (
                  <X size={20} aria-hidden="true" />
                ) : (
                  <Menu size={20} aria-hidden="true" />
                )}
              </button>
            )}
            <span
              className="h-3 w-3 rounded-full bg-lime-green"
              aria-hidden="true"
            />
            <span className="text-sm font-semibold tracking-tight sm:text-lg">
              JobTrack
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            {authStatus === "authenticated" && (
              <button
                type="button"
                onClick={() => {
                  setLogoutError("");
                  setIsLogoutConfirmationOpen(true);
                }}
                disabled={isLoggingOut}
                className="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full bg-lime-green px-3 py-2 text-xs font-semibold text-midnight-black transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:cursor-wait disabled:opacity-70 sm:px-4 sm:text-sm"
              >
                {isLoggingOut && (
                  <LoaderCircle
                    size={16}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                )}
                {isLoggingOut ? "Logging out…" : "Log out"}
              </button>
            )}

            <button
              type="button"
              role="switch"
              aria-checked={theme === "dark"}
              aria-label="Dark mode"
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              onClick={handleThemeToggle}
              className="relative inline-flex h-9 w-16 shrink-0 items-center rounded-full bg-charcoal p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green sm:h-10 sm:w-18"
            >
              <span
                className={`absolute left-1 top-1 size-7 rounded-full bg-lime-green shadow-sm transition-transform duration-200 ease-out motion-reduce:transition-none sm:size-8 ${
                  theme === "light" ? "translate-x-0" : "translate-x-7 sm:translate-x-8"
                }`}
                aria-hidden="true"
              />

              <Sun
                className={`absolute left-2.5 top-1/2 z-10 size-4 -translate-y-1/2 sm:left-3 ${
                  theme === "light" ? "text-midnight-black" : "text-pure-white"
                }`}
                aria-hidden="true"
              />

              <Moon
                className={`absolute right-2.5 top-1/2 z-10 size-4 -translate-y-1/2 sm:right-3 ${
                  theme === "dark" ? "text-midnight-black" : "text-pure-white"
                }`}
                aria-hidden="true"
              />
            </button>
          </div>
        </header>

        {isLogoutConfirmationOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="logout-confirmation-title"
              aria-describedby="logout-confirmation-description"
              className="w-full max-w-md rounded-2xl border border-app-muted/20 bg-app-background p-6 text-app-text shadow-2xl sm:p-8"
              onKeyDown={(event) => {
                if (event.key === "Escape" && !isLoggingOut) {
                  setIsLogoutConfirmationOpen(false);
                }
              }}
            >
              <h2 id="logout-confirmation-title" className="text-xl font-semibold">
                Log out of JobTrack?
              </h2>
              <p
                id="logout-confirmation-description"
                className="mt-3 leading-6 text-app-muted"
              >
                You can sign back in whenever you’re ready.
              </p>

              {logoutError && (
                <p
                  role="alert"
                  aria-live="polite"
                  className="mt-4 text-sm text-red-700 dark:text-red-300"
                >
                  {logoutError}
                </p>
              )}

              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  autoFocus
                  disabled={isLoggingOut}
                  onClick={() => setIsLogoutConfirmationOpen(false)}
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-app-muted/30 px-5 py-2 text-sm font-semibold transition-colors hover:bg-app-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:cursor-wait disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-lime-green px-5 py-2 text-sm font-semibold text-midnight-black transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:cursor-wait disabled:opacity-70"
                >
                  {isLoggingOut && (
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  {isLoggingOut ? "Logging out…" : "Log out"}
                </button>
              </div>
            </section>
          </div>
        )}

        <div
          className={`flex flex-1 flex-col gap-6 ${
            authStatus === "authenticated" ? "mt-8 md:flex-row md:gap-10" : ""
          }`}
        >
          {authStatus === "authenticated" && isNavigationOpen && (
            <aside className="shrink-0 md:w-56" id="primary-navigation">
              <nav aria-label="Main navigation">
                <ul className="flex flex-col gap-1 border-b border-app-muted/20 pb-3 md:border-b-0 md:border-r md:pb-0 md:pr-5">
                  <li>
                    <NavLink
                      to="/dashboard"
                      onClick={() => setIsNavigationOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green ${
                          isActive
                            ? "bg-lime-green text-midnight-black"
                            : "text-app-muted hover:bg-app-surface hover:text-app-text"
                        }`
                      }
                    >
                      <LayoutDashboard size={18} aria-hidden="true" />
                      Dashboard
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/applications"
                      onClick={() => setIsNavigationOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green ${
                          isActive
                            ? "bg-lime-green text-midnight-black"
                            : "text-app-muted hover:bg-app-surface hover:text-app-text"
                        }`
                      }
                    >
                      <BriefcaseBusiness size={18} aria-hidden="true" />
                      Applications
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/calendar"
                      onClick={() => setIsNavigationOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green ${
                          isActive
                            ? "bg-lime-green text-midnight-black"
                            : "text-app-muted hover:bg-app-surface hover:text-app-text"
                        }`
                      }
                    >
                      <CalendarDays size={18} aria-hidden="true" />
                      Calendar
                      {reminderCount > 0 && (
                        <span className="ml-auto min-w-6 rounded-full bg-app-background px-2 py-0.5 text-center text-xs font-semibold text-app-text" aria-label={`${reminderCount} reminders`}>
                          {reminderCount}
                        </span>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/insights"
                      onClick={() => setIsNavigationOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green ${
                          isActive
                            ? "bg-lime-green text-midnight-black"
                            : "text-app-muted hover:bg-app-surface hover:text-app-text"
                        }`
                      }
                    >
                      <Activity size={18} aria-hidden="true" />
                      Insights
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/profile"
                      onClick={() => setIsNavigationOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green ${
                          isActive
                            ? "bg-lime-green text-midnight-black"
                            : "text-app-muted hover:bg-app-surface hover:text-app-text"
                        }`
                      }
                    >
                      <UserRound size={18} aria-hidden="true" />
                      Profile
                    </NavLink>
                  </li>
                </ul>
              </nav>
            </aside>
          )}

          <main className="flex min-w-0 flex-1 flex-col">
            {authStatus === "error" ? (
              <section className="my-auto w-full max-w-xl py-16" aria-labelledby="session-error-title">
                <h1 id="session-error-title" className="text-2xl font-semibold">We couldn’t check your sign-in</h1>
                <p role="alert" className="mt-3 text-app-muted">
                  {authError}
                </p>
                <button
                  type="button"
                  onClick={checkSession}
                  className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-lime-green px-5 py-2 text-sm font-semibold text-midnight-black transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
                >
                  Try again
                </button>
              </section>
            ) : (
              <Outlet />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

export default AppLayout;
