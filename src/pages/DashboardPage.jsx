import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router";
import { Plus } from "lucide-react";
import api from "../api/axiosInstance";
import { formatInTimeZone } from "date-fns-tz";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const STATUS_BADGE_STYLES = {
  Saved:
    "bg-zinc-100 text-zinc-700 ring-1 ring-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700",
  Applied:
    "bg-sky-50 text-sky-700 ring-1 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800/60",
  Screening:
    "bg-violet-50 text-violet-700 ring-1 ring-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:ring-violet-800/60",
  Interview:
    "bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/60",
  Offer:
    "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/60",
  Rejected:
    "bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800/60",
  Withdrawn:
    "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-800/70 dark:text-zinc-400 dark:ring-zinc-700",
};

const STATUS_DOT_COLORS = {
  Saved: "bg-zinc-400 dark:bg-zinc-500",
  Applied: "bg-sky-500",
  Screening: "bg-violet-500",
  Interview: "bg-amber-500",
  Offer: "bg-emerald-500",
  Rejected: "bg-rose-500",
  Withdrawn: "bg-zinc-400 dark:bg-zinc-600",
};

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(date);
}

function formatInterviewDate(application) {
  if (!application.interviewAt || !application.interviewTimeZone) return "";

  return `${formatInTimeZone(
    application.interviewAt,
    application.interviewTimeZone,
    "MMM d, yyyy 'at' h:mm a",
  )} (${application.interviewTimeZone})`;
}

function formatFollowUpDate(value) {
  return value ? new Date(value).toISOString().slice(0, 10) : "";
}

function formatActivityTick(value) {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatActivityTooltip(value) {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return `${new Intl.DateTimeFormat(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date)} UTC`;
}

function DashboardPage() {
  const user = useSelector((state) => state.auth.user);
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      try {
        const response = await api.get("/api/dashboard/summary", {
          signal: controller.signal,
        });

        setSummary(response.data);
      } catch (requestError) {
        if (controller.signal.aborted) return;

        setError(
          requestError.response?.status === 401
            ? "Please log in to view your dashboard."
            : "Unable to load your dashboard. Please try again.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadDashboard();

    return () => controller.abort();
  }, []);

  const recentApplications = summary?.recentApplications ?? [];
  const upcomingItems = summary?.upcomingItems ?? [];
  const activityTrend = summary?.activityTrend ?? [];
  const hasActivity = activityTrend.some((day) => day.count > 0);

  return (
    <section className="w-full" aria-labelledby="dashboard-title">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-app-border pb-4">
        <h1
          id="dashboard-title"
          className="text-xl font-semibold tracking-tight"
        >
          {user?.name ? `Welcome back, ${user.name}` : "Dashboard"}
        </h1>

        <Link
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-app-accent px-3.5 text-sm font-medium text-app-accent-fg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
          to="/applications/new"
        >
          <Plus size={15} aria-hidden="true" />
          Add application
        </Link>
      </header>

      {isLoading && (
        <p className="mt-6 text-sm text-app-muted" role="status" aria-live="polite">
          Loading your dashboard…
        </p>
      )}

      {!isLoading && error && (
        <div className="mt-6 rounded-xl border border-app-border bg-app-surface p-5" role="alert">
          <p className="text-sm text-app-muted">{error}</p>
          {error === "Please log in to view your dashboard." && (
            <Link
              className="mt-3 inline-block text-sm font-medium text-app-text underline underline-offset-4"
              to="/login"
            >
              Go to log in
            </Link>
          )}
        </div>
      )}

      {!isLoading && !error && summary && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-6 lg:grid-cols-[minmax(15rem,0.75fr)_minmax(0,1.25fr)]">
            <section
              className="glass-panel flex flex-col justify-between rounded-xl border border-app-border p-5"
              aria-labelledby="total-applications-title"
            >
              <div>
                <h2
                  id="total-applications-title"
                  className="text-sm font-medium text-app-muted"
                >
                  Total applications
                </h2>
                <p className="mt-3 font-mono text-4xl font-semibold tracking-tight tabular-nums">
                  {summary.totalApplications}
                </p>
              </div>
              <Link
                className="mt-6 inline-block w-fit text-sm font-medium text-app-text underline decoration-app-border underline-offset-4 hover:text-app-brand"
                to="/applications"
              >
                View all applications
              </Link>
            </section>

            <section
              className="glass-panel rounded-xl border border-app-border p-5"
              aria-labelledby="status-breakdown-title"
            >
              <div className="flex items-center justify-between gap-3">
                <h2
                  id="status-breakdown-title"
                  className="text-sm font-medium text-app-muted"
                >
                  Pipeline by status
                </h2>
                {summary.totalApplications > 0 && (
                  <span className="font-mono text-xs text-app-muted">
                    {summary.totalApplications} total
                  </span>
                )}
              </div>

              {summary.totalApplications === 0 ? (
                <p className="mt-4 text-sm text-app-muted">No applications yet.</p>
              ) : (
                <div className="mt-4 space-y-4">
                  <div
                    className="flex h-2 w-full overflow-hidden rounded-full bg-app-surface-subtle"
                    aria-hidden="true"
                  >
                    {summary.statusDistribution
                      .filter((item) => item.count > 0)
                      .map((item) => {
                        const width = (item.count / summary.totalApplications) * 100;
                        return (
                          <div
                            key={item.status}
                            className={`h-full transition-all duration-300 first:rounded-l-full last:rounded-r-full ${
                              STATUS_DOT_COLORS[item.status] ?? "bg-app-brand"
                            }`}
                            style={{ width: `${width}%` }}
                            title={`${item.status}: ${item.count}`}
                          />
                        );
                      })}
                  </div>

                  <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {summary.statusDistribution.map((item) => {
                      const pct = Math.round(
                        (item.count / summary.totalApplications) * 100,
                      );
                      const isEmpty = item.count === 0;

                      return (
                        <li key={item.status}>
                          <Link
                            to={`/applications?status=${encodeURIComponent(item.status)}`}
                            className={`block rounded-lg border px-3 py-2.5 transition-all hover:border-app-brand/50 hover:bg-app-surface-subtle ${
                              isEmpty
                                ? "border-app-border/60 bg-app-background/40 opacity-60 hover:opacity-100"
                                : "border-app-border bg-app-background/60"
                            }`}
                          >
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`size-2 shrink-0 rounded-full ${
                                  STATUS_DOT_COLORS[item.status] ?? "bg-app-brand"
                                }`}
                                aria-hidden="true"
                              />
                              <span className="truncate text-xs font-medium text-app-muted">
                                {item.status}
                              </span>
                            </div>
                            <div className="mt-1.5 flex items-baseline justify-between gap-2">
                              <span className="font-mono text-lg font-semibold tabular-nums text-app-text">
                                {item.count}
                              </span>
                              {!isEmpty && (
                                <span className="font-mono text-[11px] tabular-nums text-app-muted">
                                  {pct}%
                                </span>
                              )}
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </section>
          </div>

          <section
            className="glass-panel rounded-xl border border-app-border p-5"
            aria-labelledby="activity-trend-title"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="activity-trend-title" className="text-sm font-semibold">
                Activity
              </h2>
              <p className="font-mono text-xs text-app-muted">
                Last 30 days · UTC
              </p>
            </div>

            {!hasActivity ? (
              <p className="mt-4 text-sm text-app-muted">
                No activity in the last 30 days.
              </p>
            ) : (
              <div className="mt-4 h-64 w-full min-w-0 text-app-muted">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={activityTrend}
                    accessibilityLayer
                    margin={{ top: 10, right: 10, bottom: 4, left: 0 }}
                  >
                    <CartesianGrid
                      stroke="var(--app-border)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      tickFormatter={formatActivityTick}
                      tick={{ fill: "currentColor", fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={24}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "currentColor", fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                      width={32}
                    />
                    <Tooltip
                      labelFormatter={formatActivityTooltip}
                      formatter={(value) => [value, "Applications"]}
                      contentStyle={{
                        backgroundColor: "var(--app-surface)",
                        borderColor: "var(--app-border)",
                        borderRadius: "0.5rem",
                        color: "var(--app-text)",
                        fontSize: "0.8125rem",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke="var(--app-brand)"
                      strokeWidth={2.25}
                      dot={false}
                      activeDot={{ r: 4, fill: "var(--app-brand)" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section
              className="glass-panel rounded-xl border border-app-border p-5"
              aria-labelledby="upcoming-title"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="upcoming-title" className="text-base font-semibold">
                  Upcoming dates
                </h2>
                <Link
                  className="text-xs font-medium text-app-muted underline decoration-app-border underline-offset-4 hover:text-app-text"
                  to="/calendar"
                >
                  Open calendar
                </Link>
              </div>

              {upcomingItems.length === 0 ? (
                <p className="mt-4 text-sm text-app-muted">
                  No upcoming dates.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-app-border">
                  {upcomingItems.map((item) => (
                    <li
                      className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                      key={item.id}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {item.type}: {item.company}
                        </p>
                        <p className="truncate text-xs text-app-muted">
                          {item.title}
                        </p>
                      </div>
                      <p className="shrink-0 font-mono text-xs text-app-muted sm:text-right">
                        {item.type === "Interview"
                          ? formatInterviewDate({
                              interviewAt: item.date,
                              interviewTimeZone: item.timeZone,
                            })
                          : formatFollowUpDate(item.date)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section
              className="glass-panel rounded-xl border border-app-border p-5"
              aria-labelledby="recent-applications-title"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2
                  id="recent-applications-title"
                  className="text-base font-semibold"
                >
                  Recent applications
                </h2>
                {recentApplications.length > 0 && (
                  <Link
                    className="text-xs font-medium text-app-muted underline decoration-app-border underline-offset-4 hover:text-app-text"
                    to="/applications"
                  >
                    View all
                  </Link>
                )}
              </div>

              {recentApplications.length === 0 ? (
                <p className="mt-4 text-sm text-app-muted">
                  No recent applications.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-app-border">
                  {recentApplications.map((application) => (
                    <li
                      className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                      key={application.id}
                    >
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-medium">
                          {application.company}
                        </h3>
                        <p className="truncate text-xs text-app-muted">
                          {application.title}
                        </p>
                        {application.interviewAt && (
                          <p className="mt-1 text-xs text-app-muted">
                            Interview: {formatInterviewDate(application)}
                          </p>
                        )}
                        {application.followUpDate && (
                          <p className="mt-0.5 text-xs text-app-muted">
                            Follow-up: {formatFollowUpDate(application.followUpDate)}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs text-app-muted sm:justify-end">
                        <span
                          className={`rounded-md px-2 py-0.5 font-medium ${
                            STATUS_BADGE_STYLES[application.status] ??
                            "bg-app-surface-subtle text-app-text ring-1 ring-app-border"
                          }`}
                        >
                          {application.status}
                        </span>
                        <time className="font-mono" dateTime={application.createdAt}>
                          {formatDate(application.createdAt)}
                        </time>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </section>
  );
}

export default DashboardPage;
