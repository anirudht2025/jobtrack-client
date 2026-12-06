import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router";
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
    <section className="my-auto w-full py-16" aria-labelledby="dashboard-title">
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-app-muted/20 pb-8">
        <div>
          <p className="mb-3 text-sm font-medium uppercase tracking-[0.16em] text-app-muted">
            Your job search
          </p>
          <h1
            id="dashboard-title"
            className="text-5xl font-semibold tracking-tight sm:text-6xl"
          >
            Dashboard
          </h1>
          {user?.name && (
            <p className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
              Hi, {user.name}
            </p>
          )}
          <p className="mt-4 leading-7 text-app-muted">
            A clear view of your application progress.
          </p>
        </div>

        <Link
          className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-lime-green px-6 py-3 text-sm font-semibold text-midnight-black transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
          to="/applications/new"
        >
          Add an application
        </Link>
      </header>

      {isLoading && (
        <p className="mt-8 text-app-muted" role="status" aria-live="polite">
          Loading your dashboard…
        </p>
      )}

      {!isLoading && error && (
        <div className="mt-8" role="alert">
          <p className="text-app-muted">{error}</p>
          {error === "Please log in to view your dashboard." && (
            <Link
              className="mt-3 inline-block font-semibold text-app-text underline underline-offset-4"
              to="/login"
            >
              Go to log in
            </Link>
          )}
        </div>
      )}

      {!isLoading && !error && summary && (
        <>
          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(15rem,0.8fr)_minmax(0,1.2fr)]">
            <section
              className="rounded-2xl border border-app-muted/20 bg-app-surface p-6 sm:p-8"
              aria-labelledby="total-applications-title"
            >
              <h2
                id="total-applications-title"
                className="text-base font-medium text-app-muted"
              >
                Total applications
              </h2>
              <p className="mt-4 text-5xl font-semibold tracking-tight tabular-nums">
                {summary.totalApplications}
              </p>
              <Link
                className="mt-6 inline-block text-sm font-semibold text-app-text underline underline-offset-4 hover:text-lime-green"
                to="/applications"
              >
                View applications
              </Link>
            </section>

            <section aria-labelledby="status-breakdown-title">
              <div className="flex items-baseline justify-between gap-4 border-b border-app-muted/20 pb-4">
                <h2
                  id="status-breakdown-title"
                  className="text-2xl font-semibold"
                >
                  Applications by status
                </h2>
              </div>

              {summary.totalApplications === 0 ? (
                <div className="py-6">
                  <p className="text-app-muted">
                    Your status breakdown will appear after you add an
                    application.
                  </p>
                  <Link
                    className="mt-4 inline-block font-semibold text-app-text underline underline-offset-4"
                    to="/applications/new"
                  >
                    Add your first application
                  </Link>
                </div>
              ) : (
                <ul className="mt-2 divide-y divide-app-muted/15">
                  {summary.statusDistribution.map((item) => (
                    <li
                      className="flex items-center justify-between gap-4 py-4"
                      key={item.status}
                    >
                      <span>{item.status}</span>
                      <span className="font-semibold tabular-nums">
                        {item.count}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section
            className="mt-10 border-t border-app-muted/20 pt-8"
            aria-labelledby="upcoming-title"
          >
            <h2 id="upcoming-title" className="text-2xl font-semibold">
              Upcoming interviews and follow-ups
            </h2>

            {upcomingItems.length === 0 ? (
              <p className="mt-4 text-app-muted">
                No upcoming interviews or follow-ups. Add dates to an application
                to see them here.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-app-muted/15">
                {upcomingItems.map((item) => (
                  <li
                    className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                    key={item.id}
                  >
                    <div>
                      <p className="font-medium">
                        {item.type}: {item.company}
                      </p>
                      <p className="mt-1 text-sm text-app-muted">{item.title}</p>
                    </div>
                    <p className="text-sm text-app-muted sm:text-right">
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
            className="mt-10 border-t border-app-muted/20 pt-8"
            aria-labelledby="activity-trend-title"
          >
            <h2 id="activity-trend-title" className="text-2xl font-semibold">
              Application activity
            </h2>
            <p className="mt-2 text-sm text-app-muted">
              Applications added per day · last 30 days · UTC
            </p>

            {!hasActivity ? (
              <p className="mt-6 text-app-muted">
                No applications were added during this 30-day period.
              </p>
            ) : (
              <div className="mt-5 h-72 w-full min-w-0 text-app-muted">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={activityTrend}
                    accessibilityLayer
                    margin={{ top: 12, right: 12, bottom: 4, left: 4 }}
                  >
                    <CartesianGrid
                      stroke="currentColor"
                      strokeOpacity={0.18}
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
                      width={36}
                    />
                    <Tooltip
                      labelFormatter={formatActivityTooltip}
                      formatter={(value) => [value, "Applications"]}
                      contentStyle={{
                        backgroundColor: "var(--color-app-surface)",
                        borderColor: "var(--color-app-muted)",
                        borderRadius: "0.75rem",
                        color: "var(--color-app-text)",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke="var(--color-lime-green)"
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <section
            className="mt-10 border-t border-app-muted/20 pt-8"
            aria-labelledby="recent-applications-title"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2
                id="recent-applications-title"
                className="text-2xl font-semibold"
              >
                Recent applications
              </h2>
              {recentApplications.length > 0 && (
                <Link
                  className="text-sm font-medium text-app-text underline underline-offset-4 hover:text-lime-green"
                  to="/applications"
                >
                  View all
                </Link>
              )}
            </div>

            {recentApplications.length === 0 ? (
              <p className="py-6 text-app-muted">
                No applications to show yet.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-app-muted/15">
                {recentApplications.map((application) => (
                  <li
                    className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
                    key={application.id}
                  >
                    <div className="min-w-0">
                      <h3 className="font-semibold">{application.company}</h3>
                      <p className="mt-1 text-sm text-app-muted">
                        {application.title}
                      </p>
                      {application.interviewAt && (
                        <p className="mt-2 text-sm text-app-muted">
                          Interview: {formatInterviewDate(application)}
                        </p>
                      )}
                      {application.followUpDate && (
                        <p className="mt-1 text-sm text-app-muted">
                          Follow-up: {formatFollowUpDate(application.followUpDate)}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-app-muted sm:justify-end">
                      <span>{application.status}</span>
                      <span aria-hidden="true">·</span>
                      <span>{application.platform}</span>
                      <time dateTime={application.createdAt}>
                        {formatDate(application.createdAt)}
                      </time>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </section>
  );
}

export default DashboardPage;
