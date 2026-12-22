import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Activity,
  BriefcaseBusiness,
  CalendarDays,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router";
import api from "../api/axiosInstance";
import CommandPalette from "../components/CommandPalette";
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

function BrandMark() {
  return (
    <span className="flex size-7 items-center justify-center rounded-lg bg-app-accent text-app-accent-fg">
      <svg
        width="15"
        height="15"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <rect x="2" y="3" width="12" height="2.2" rx="1" fill="currentColor" />
        <rect x="2" y="7" width="8.5" height="2.2" rx="1" fill="currentColor" />
        <rect x="2" y="11" width="5.5" height="2.2" rx="1" fill="currentColor" />
        <circle cx="12.5" cy="11.5" r="2" fill="var(--app-brand)" />
      </svg>
    </span>
  );
}

function AppLayout() {
  const theme = useSelector((state) => state.theme.mode);
  const authStatus = useSelector((state) => state.auth.status);
  const authError = useSelector((state) => state.auth.error);
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isLogoutConfirmationOpen, setIsLogoutConfirmationOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [isNavigationOpen, setIsNavigationOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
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

  const handleThemeToggle = useCallback(() => {
    const nextTheme = theme === "dark" ? "light" : "dark";

    document.documentElement.dataset.theme = nextTheme;
    dispatch(toggleTheme());

    try {
      window.localStorage.setItem("jobtrack-theme", nextTheme);
    } catch {
      // The switch still works for this visit if storage is unavailable.
    }
  }, [dispatch, theme]);

  useEffect(() => {
    if (authStatus !== "authenticated") return undefined;

    function handleGlobalKeyDown(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsCommandPaletteOpen((open) => !open);
      }
    }

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [authStatus]);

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

  const navLinkClass = ({ isActive }) =>
    `group flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand ${
      isActive
        ? "bg-app-surface-subtle font-medium text-app-text"
        : "text-app-muted hover:bg-app-surface-subtle/70 hover:text-app-text"
    }`;

  const renderNavItems = (onNavigate) => (
    <ul className="space-y-1">
      <li>
        <NavLink to="/dashboard" onClick={onNavigate} className={navLinkClass}>
          {({ isActive }) => (
            <>
              <LayoutDashboard
                size={16}
                className={isActive ? "text-app-brand" : "text-app-muted group-hover:text-app-text"}
                aria-hidden="true"
              />
              Dashboard
            </>
          )}
        </NavLink>
      </li>
      <li>
        <NavLink to="/applications" onClick={onNavigate} className={navLinkClass}>
          {({ isActive }) => (
            <>
              <BriefcaseBusiness
                size={16}
                className={isActive ? "text-app-brand" : "text-app-muted group-hover:text-app-text"}
                aria-hidden="true"
              />
              Applications
            </>
          )}
        </NavLink>
      </li>
      <li>
        <NavLink to="/calendar" onClick={onNavigate} className={navLinkClass}>
          {({ isActive }) => (
            <>
              <CalendarDays
                size={16}
                className={isActive ? "text-app-brand" : "text-app-muted group-hover:text-app-text"}
                aria-hidden="true"
              />
              <span>Calendar</span>
              {reminderCount > 0 && (
                <span
                  className="ml-auto rounded-md bg-app-background px-1.5 py-0.5 font-mono text-[11px] font-medium text-app-text ring-1 ring-app-border"
                  aria-label={`${reminderCount} reminders`}
                >
                  {reminderCount}
                </span>
              )}
            </>
          )}
        </NavLink>
      </li>
      <li>
        <NavLink to="/insights" onClick={onNavigate} className={navLinkClass}>
          {({ isActive }) => (
            <>
              <Activity
                size={16}
                className={isActive ? "text-app-brand" : "text-app-muted group-hover:text-app-text"}
                aria-hidden="true"
              />
              Insights
            </>
          )}
        </NavLink>
      </li>
      <li>
        <NavLink to="/profile" onClick={onNavigate} className={navLinkClass}>
          {({ isActive }) => (
            <>
              <UserRound
                size={16}
                className={isActive ? "text-app-brand" : "text-app-muted group-hover:text-app-text"}
                aria-hidden="true"
              />
              Profile
            </>
          )}
        </NavLink>
      </li>
    </ul>
  );

  const themeToggleButton = (
    <button
      type="button"
      role="switch"
      aria-checked={theme === "dark"}
      aria-label="Dark mode"
      title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      onClick={handleThemeToggle}
      className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-app-border bg-app-background text-app-muted transition-colors hover:bg-app-surface-subtle hover:text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
    >
      {theme === "dark" ? (
        <Sun size={15} aria-hidden="true" />
      ) : (
        <Moon size={15} aria-hidden="true" />
      )}
    </button>
  );

  return (
    <div className="min-h-screen bg-app-background text-app-text">
      {isLogoutConfirmationOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-confirmation-title"
            aria-describedby="logout-confirmation-description"
            className="glass-modal w-full max-w-sm rounded-2xl border border-app-border p-6 text-app-text"
            onKeyDown={(event) => {
              if (event.key === "Escape" && !isLoggingOut) {
                setIsLogoutConfirmationOpen(false);
              }
            }}
          >
            <h2 id="logout-confirmation-title" className="text-base font-semibold">
              Log out of JobTrack?
            </h2>
            <p
              id="logout-confirmation-description"
              className="mt-2 text-sm leading-6 text-app-muted"
            >
              You can sign back in whenever you’re ready.
            </p>

            {logoutError && (
              <p
                role="alert"
                aria-live="polite"
                className="mt-3 text-sm text-red-600 dark:text-red-400"
              >
                {logoutError}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                autoFocus
                disabled={isLoggingOut}
                onClick={() => setIsLogoutConfirmationOpen(false)}
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-app-border px-3.5 text-sm font-medium transition-colors hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:cursor-wait disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-app-accent px-3.5 text-sm font-medium text-app-accent-fg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:cursor-wait disabled:opacity-70"
              >
                {isLoggingOut && (
                  <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
                )}
                {isLoggingOut ? "Logging out…" : "Log out"}
              </button>
            </div>
          </section>
        </div>
      )}

      {authStatus === "authenticated" && isCommandPaletteOpen && (
        <CommandPalette
          onClose={() => setIsCommandPaletteOpen(false)}
          theme={theme}
          onToggleTheme={handleThemeToggle}
        />
      )}

      {authStatus === "authenticated" ? (
        <div className="flex min-h-screen flex-col md:flex-row">
          {/* Desktop sidebar */}
          <aside className="glass-panel hidden w-60 shrink-0 flex-col border-r border-app-border md:sticky md:top-0 md:flex md:h-screen">
            <div className="flex h-14 items-center justify-between border-b border-app-border px-4">
              <Link to="/dashboard" className="flex items-center gap-2.5">
                <BrandMark />
                <span className="text-sm font-semibold tracking-tight">JobTrack</span>
              </Link>
              {themeToggleButton}
            </div>

            <div className="space-y-2 p-3">
              <Link
                to="/applications/new"
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-app-accent px-3 text-sm font-medium text-app-accent-fg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
              >
                <Plus size={15} aria-hidden="true" />
                New application
              </Link>
              <button
                type="button"
                onClick={() => setIsCommandPaletteOpen(true)}
                className="flex h-8 w-full cursor-pointer items-center justify-between rounded-lg border border-app-border bg-app-background/50 px-2.5 text-xs text-app-muted transition-colors hover:bg-app-surface-subtle hover:text-app-text"
              >
                <span className="flex items-center gap-2">
                  <Search size={13} aria-hidden="true" />
                  Quick search…
                </span>
                <kbd className="font-mono text-[10px] opacity-80">⌘K</kbd>
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-1" aria-label="Main navigation">
              {renderNavItems(undefined)}
            </nav>

            <div className="border-t border-app-border p-3">
              {user && (
                <div className="mb-2 px-2">
                  <p className="truncate text-xs font-medium text-app-text">
                    {user.name || "Signed in"}
                  </p>
                  {user.email && (
                    <p className="truncate text-xs text-app-muted">{user.email}</p>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setLogoutError("");
                  setIsLogoutConfirmationOpen(true);
                }}
                disabled={isLoggingOut}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-app-muted transition-colors hover:bg-app-surface-subtle hover:text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60"
              >
                <LogOut size={15} aria-hidden="true" />
                {isLoggingOut ? "Logging out…" : "Log out"}
              </button>
            </div>
          </aside>

          {/* Mobile topbar */}
          <header className="glass-panel sticky top-0 z-30 flex h-14 items-center justify-between border-b border-app-border px-4 md:hidden">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-app-border text-app-muted transition-colors hover:bg-app-surface-subtle hover:text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
                aria-label={isNavigationOpen ? "Close navigation" : "Open navigation"}
                aria-expanded={isNavigationOpen}
                aria-controls="primary-navigation"
                onClick={() => setIsNavigationOpen((open) => !open)}
              >
                {isNavigationOpen ? (
                  <X size={17} aria-hidden="true" />
                ) : (
                  <Menu size={17} aria-hidden="true" />
                )}
              </button>
              <Link to="/dashboard" className="flex items-center gap-2">
                <BrandMark />
                <span className="text-sm font-semibold tracking-tight">JobTrack</span>
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsCommandPaletteOpen(true)}
                aria-label="Open command palette"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-app-border text-app-muted transition-colors hover:bg-app-surface-subtle hover:text-app-text"
              >
                <Search size={15} aria-hidden="true" />
              </button>
              <Link
                to="/applications/new"
                aria-label="New application"
                className="inline-flex size-8 items-center justify-center rounded-lg bg-app-accent text-app-accent-fg"
              >
                <Plus size={16} aria-hidden="true" />
              </Link>
              {themeToggleButton}
            </div>
          </header>

          {/* Mobile navigation drawer */}
          {isNavigationOpen && (
            <div className="border-b border-app-border bg-app-surface px-4 py-3 md:hidden" id="primary-navigation">
              <nav aria-label="Main navigation">
                {renderNavItems(() => setIsNavigationOpen(false))}
              </nav>
              <div className="mt-3 border-t border-app-border pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsNavigationOpen(false);
                    setLogoutError("");
                    setIsLogoutConfirmationOpen(true);
                  }}
                  disabled={isLoggingOut}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-app-muted transition-colors hover:bg-app-surface-subtle hover:text-app-text"
                >
                  <LogOut size={15} aria-hidden="true" />
                  Log out
                </button>
              </div>
            </div>
          )}

          <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
            <div className="mx-auto w-full max-w-5xl">
              <Outlet />
            </div>
          </main>
        </div>
      ) : (
        <div className="flex min-h-screen flex-col">
          <header className="glass-panel sticky top-0 z-30 border-b border-app-border">
            <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
              <Link to="/" className="flex items-center gap-2.5">
                <BrandMark />
                <span className="text-sm font-semibold tracking-tight">JobTrack</span>
              </Link>

              <div className="flex items-center gap-2.5">
                {themeToggleButton}
                <Link
                  to="/login"
                  className="inline-flex h-8 items-center rounded-lg px-3 text-sm font-medium text-app-muted transition-colors hover:text-app-text"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-8 items-center rounded-lg bg-app-accent px-3 text-sm font-medium text-app-accent-fg transition-opacity hover:opacity-90"
                >
                  Sign up
                </Link>
              </div>
            </div>
          </header>

          <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-10 sm:px-6 sm:py-14">
            {authStatus === "error" ? (
              <section className="my-auto w-full max-w-md" aria-labelledby="session-error-title">
                <h1 id="session-error-title" className="text-xl font-semibold">
                  We couldn’t check your sign-in
                </h1>
                <p role="alert" className="mt-2 text-sm text-app-muted">
                  {authError}
                </p>
                <button
                  type="button"
                  onClick={checkSession}
                  className="mt-5 inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-app-accent px-4 text-sm font-medium text-app-accent-fg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
                >
                  Try again
                </button>
              </section>
            ) : (
              <Outlet />
            )}
          </main>
        </div>
      )}
    </div>
  );
}

export default AppLayout;
