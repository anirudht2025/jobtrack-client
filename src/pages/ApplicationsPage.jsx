import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  CalendarPlus,
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  Kanban,
  List,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import api from "../api/axiosInstance";
import { formatInTimeZone } from "date-fns-tz";
import {
  buildGoogleCalendarUrl,
  downloadInterviewIcs,
} from "../utils/calendarExport";

const EMPTY_FILTERS = {
  search: "",
  status: "",
  platform: "",
  sortBy: "createdAt",
  sortOrder: "desc",
};

const APPLICATION_STATUSES = [
  "Saved",
  "Applied",
  "Screening",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
];

const JOB_PLATFORMS = [
  "LinkedIn",
  "Naukri",
  "Indeed",
  "Glassdoor",
  "Foundit",
  "Monster",
  "Company Website",
  "Other",
];

const STATUS_STYLES = {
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

const controlClass =
  "h-9 w-full rounded-lg border border-app-border bg-app-background px-3 text-sm text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand";
const selectClass = `${controlClass} appearance-none pr-8`;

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

function getFollowUpStatus(application) {
  if (
    !application.followUpDate ||
    application.status === "Rejected" ||
    application.status === "Withdrawn"
  ) {
    return null;
  }

  const today = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  const todayValue = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  const followUpValue = formatFollowUpDate(application.followUpDate);

  if (followUpValue < todayValue) return "Overdue";
  if (followUpValue === todayValue) return "Due today";
  return null;
}

function escapeCsvCell(value) {
  const stringValue = value == null ? "" : String(value);
  if (/[",\n\r]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
}

function exportApplicationsCsv(applications) {
  const headers = [
    "Company",
    "Job Title",
    "Status",
    "Platform",
    "Location",
    "Employment Type",
    "Work Mode",
    "Salary",
    "Resume Used",
    "Date Saved",
    "Date Applied",
    "Follow-up Date",
    "Interview At",
    "Interview Time Zone",
    "Job URL",
    "Notes",
  ];

  const rows = applications.map((app) => [
    app.company,
    app.title,
    app.status,
    app.platform,
    app.location ?? "",
    app.employmentType ?? "",
    app.workMode ?? "",
    app.salary ?? "",
    app.resumeUsed?.roleTitle ?? "",
    formatFollowUpDate(app.savedDate),
    formatFollowUpDate(app.appliedDate),
    formatFollowUpDate(app.followUpDate),
    app.interviewAt ?? "",
    app.interviewTimeZone ?? "",
    app.originalUrl ?? "",
    app.notes ?? "",
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "jobtrack-applications.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function parseFiltersFromParams(searchParams) {
  return {
    search: searchParams.get("search") || "",
    status: searchParams.get("status") || "",
    platform: searchParams.get("platform") || "",
    sortBy: searchParams.get("sortBy") || "createdAt",
    sortOrder: searchParams.get("sortOrder") || "desc",
  };
}

function buildSearchParams(filters, page) {
  const next = new URLSearchParams();
  if (filters.search) next.set("search", filters.search);
  if (filters.status) next.set("status", filters.status);
  if (filters.platform) next.set("platform", filters.platform);
  if (filters.sortBy && filters.sortBy !== "createdAt") next.set("sortBy", filters.sortBy);
  if (filters.sortOrder && filters.sortOrder !== "desc") next.set("sortOrder", filters.sortOrder);
  if (page > 1) next.set("page", String(page));
  return next;
}

function ApplicationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [formFilters, setFormFilters] = useState(() =>
    parseFiltersFromParams(searchParams),
  );
  const filters = parseFiltersFromParams(searchParams);
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const [viewMode, setViewMode] = useState("list");
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [actionFeedback, setActionFeedback] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadApplications() {
      setIsLoading(true);
      setError(null);

      const params = {
        page: viewMode === "board" ? 1 : page,
        limit: viewMode === "board" ? 50 : 20,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      };

      if (filters.search) params.search = filters.search;
      if (filters.status) params.status = filters.status;
      if (filters.platform) params.platform = filters.platform;

      try {
        const response = await api.get("/api/applications", {
          params,
          signal: controller.signal,
        });

        setApplications(response.data.applications);
        setPagination(response.data.pagination);
      } catch (requestError) {
        if (controller.signal.aborted) return;

        setError(
          requestError.response?.status === 401
            ? "Please log in to view your applications."
            : "Unable to load applications. Please try again.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadApplications();

    return () => controller.abort();
  }, [
    filters.platform,
    filters.search,
    filters.sortBy,
    filters.sortOrder,
    filters.status,
    page,
    viewMode,
  ]);

  function handleFilterChange(event) {
    const { name, value } = event.target;

    setFormFilters((currentFilters) => {
      const nextFilters = {
        ...currentFilters,
        [name]: value,
      };

      if (name !== "search") {
        setSearchParams(
          buildSearchParams(
            { ...nextFilters, search: nextFilters.search.trim() },
            1,
          ),
        );
      }

      return nextFilters;
    });
  }

  function handleFilterSubmit(event) {
    event.preventDefault();

    setSearchParams(
      buildSearchParams(
        { ...formFilters, search: formFilters.search.trim() },
        1,
      ),
    );
  }

  async function handleInlineStatusChange(application, nextStatus) {
    if (nextStatus === application.status) return;

    setActionFeedback(null);
    setUpdatingStatusId(application.id);

    try {
      const response = await api.patch(`/api/applications/${application.id}`, {
        status: nextStatus,
      });

      setApplications((current) =>
        current.map((item) =>
          item.id === application.id ? response.data.application : item,
        ),
      );
      setActionFeedback({
        type: "success",
        message: `${application.company} moved to ${nextStatus}.`,
      });
    } catch (requestError) {
      setActionFeedback({
        type: "error",
        message:
          requestError.response?.data?.error ||
          "Unable to update status. Please try again.",
      });
    } finally {
      setUpdatingStatusId(null);
    }
  }

  async function handleDeleteApplication(application) {
    setActionFeedback(null);
    setDeletingId(application.id);

    try {
      await api.delete(`/api/applications/${application.id}`);

      const remainingApplications = applications.filter(
        (item) => item.id !== application.id,
      );

      setApplications(remainingApplications);

      setPagination((current) => {
        if (!current) return current;

        const total = Math.max(0, current.total - 1);

        return {
          ...current,
          total,
          totalPages: Math.ceil(total / current.limit),
        };
      });

      if (remainingApplications.length === 0 && page > 1) {
        setSearchParams(buildSearchParams(filters, page - 1));
      }

      setActionFeedback({
        type: "success",
        message: "Application deleted.",
      });
      setPendingDelete(null);
    } catch (requestError) {
      setActionFeedback({
        type: "error",
        message:
          requestError.response?.data?.error ||
          "Unable to delete this application. Please try again.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  function clearFilters() {
    setFormFilters(EMPTY_FILTERS);
    setSearchParams(new URLSearchParams());
  }

  const hasActiveFilters = Boolean(
    filters.search || filters.status || filters.platform,
  );

  return (
    <section className="w-full" aria-labelledby="applications-title">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-app-border pb-4">
        <h1
          id="applications-title"
          className="text-xl font-semibold tracking-tight"
        >
          Applications
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-lg border border-app-border bg-app-surface p-0.5"
            role="group"
            aria-label="View mode"
          >
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-pressed={viewMode === "list"}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                viewMode === "list"
                  ? "bg-app-surface-subtle text-app-text"
                  : "text-app-muted hover:text-app-text"
              }`}
            >
              <List size={14} aria-hidden="true" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("board")}
              aria-pressed={viewMode === "board"}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                viewMode === "board"
                  ? "bg-app-surface-subtle text-app-text"
                  : "text-app-muted hover:text-app-text"
              }`}
            >
              <Kanban size={14} aria-hidden="true" />
              Board
            </button>
          </div>

          {applications.length > 0 && (
            <button
              type="button"
              onClick={() => exportApplicationsCsv(applications)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-app-border bg-app-surface px-3 text-sm font-medium text-app-text transition-colors hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
            >
              <Download size={14} aria-hidden="true" />
              Export CSV
            </button>
          )}

          <Link
            to="/applications/new"
            className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-app-accent px-3.5 text-sm font-medium text-app-accent-fg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
          >
            <Plus size={15} aria-hidden="true" />
            Add application
          </Link>
        </div>
      </header>

      <form
        className="glass-panel mt-6 rounded-xl border border-app-border p-4"
        onSubmit={handleFilterSubmit}
      >
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <label className="sr-only" htmlFor="search">
              Search applications
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-app-muted"
              aria-hidden="true"
            />
            <input
              className={`${controlClass} pl-9`}
              id="search"
              name="search"
              type="search"
              placeholder="Search by company, job title, or location…"
              value={formFilters.search}
              onChange={handleFilterChange}
            />
          </div>

          <button
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-app-accent px-4 text-sm font-medium text-app-accent-fg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
            type="submit"
          >
            Search
          </button>
        </div>

        <fieldset className="mt-4 border-t border-app-border pt-4">
          <legend className="sr-only">Filter and sort</legend>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                className="mb-1 block text-xs font-medium text-app-muted"
                htmlFor="status"
              >
                Status
              </label>
              <div className="relative">
                <select
                  className={selectClass}
                  id="status"
                  name="status"
                  value={formFilters.status}
                  onChange={handleFilterChange}
                >
                  <option value="">All statuses</option>
                  {APPLICATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-app-muted"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <label
                className="mb-1 block text-xs font-medium text-app-muted"
                htmlFor="platform"
              >
                Platform
              </label>
              <div className="relative">
                <select
                  className={selectClass}
                  id="platform"
                  name="platform"
                  value={formFilters.platform}
                  onChange={handleFilterChange}
                >
                  <option value="">All platforms</option>
                  {JOB_PLATFORMS.map((platform) => (
                    <option key={platform} value={platform}>
                      {platform}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-app-muted"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <label
                className="mb-1 block text-xs font-medium text-app-muted"
                htmlFor="sortBy"
              >
                Sort by
              </label>
              <div className="relative">
                <select
                  className={selectClass}
                  id="sortBy"
                  name="sortBy"
                  value={formFilters.sortBy}
                  onChange={handleFilterChange}
                >
                  <option value="createdAt">Date added</option>
                  <option value="updatedAt">Recently updated</option>
                  <option value="company">Company</option>
                  <option value="title">Job title</option>
                  <option value="status">Status</option>
                  <option value="savedDate">Date saved</option>
                  <option value="appliedDate">Date applied</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-app-muted"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <label
                className="mb-1 block text-xs font-medium text-app-muted"
                htmlFor="sortOrder"
              >
                Order
              </label>
              <div className="relative">
                <select
                  className={selectClass}
                  id="sortOrder"
                  name="sortOrder"
                  value={formFilters.sortOrder}
                  onChange={handleFilterChange}
                >
                  <option value="desc">Newest first</option>
                  <option value="asc">Oldest first</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-app-muted"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="mt-3 flex items-center">
              <button
                className="cursor-pointer text-xs font-medium text-app-muted underline underline-offset-4 hover:text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
                type="button"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            </div>
          )}
        </fieldset>
      </form>

      {actionFeedback && (
        <p
          className={
            actionFeedback.type === "error"
              ? "mt-4 text-sm text-red-600 dark:text-red-400"
              : "mt-4 text-sm text-app-muted"
          }
          role={actionFeedback.type === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          {actionFeedback.message}
        </p>
      )}

      {isLoading && (
        <p className="mt-6 text-sm text-app-muted" role="status" aria-live="polite">
          Loading applications…
        </p>
      )}

      {!isLoading && error && (
        <div
          className="mt-6 rounded-xl border border-app-border bg-app-surface p-5"
          role="alert"
        >
          <p className="text-sm text-app-muted">{error}</p>
          {error === "Please log in to view your applications." && (
            <Link
              className="mt-3 inline-block text-sm font-medium text-app-text underline underline-offset-4"
              to="/login"
            >
              Go to log in
            </Link>
          )}
        </div>
      )}

      {!isLoading && !error && applications.length === 0 && (
        <div className="mt-6 rounded-xl border border-app-border bg-app-surface p-8 text-center">
          <h2 className="text-sm font-medium text-app-muted">
            {hasActiveFilters
              ? "No matching applications"
              : "No applications yet"}
          </h2>
          {hasActiveFilters ? (
            <button
              className="mt-3 inline-flex h-8 cursor-pointer items-center rounded-lg border border-app-border px-3 text-xs font-medium hover:bg-app-surface-subtle"
              type="button"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          ) : (
            <Link
              className="mt-3 inline-flex h-8 items-center rounded-lg bg-app-accent px-3 text-xs font-medium text-app-accent-fg hover:opacity-90"
              to="/applications/new"
            >
              Add application
            </Link>
          )}
        </div>
      )}

      {!isLoading && !error && applications.length > 0 && (
        <>
          <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-medium text-app-muted">
              <span className="font-mono text-app-text">{pagination.total}</span>{" "}
              {pagination.total === 1 ? "application" : "applications"}
              {viewMode === "board" && pagination.total > applications.length
                ? ` (showing top ${applications.length})`
                : ""}
            </h2>
            {hasActiveFilters && (
              <p className="text-xs text-app-muted">Filtered results</p>
            )}
          </div>

          {viewMode === "board" ? (
            <div className="mt-3 flex gap-4 overflow-x-auto pb-3">
              {APPLICATION_STATUSES.map((status) => {
                const columnApps = applications.filter(
                  (app) => app.status === status,
                );

                return (
                  <section
                    key={status}
                    className="flex w-68 shrink-0 flex-col rounded-xl border border-app-border bg-app-surface-subtle/50 p-3"
                    aria-label={`${status} column`}
                  >
                    <header className="mb-3 flex items-center justify-between gap-2 px-1">
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                          STATUS_STYLES[status]
                        }`}
                      >
                        {status}
                      </span>
                      <span className="font-mono text-xs text-app-muted">
                        {columnApps.length}
                      </span>
                    </header>

                    {columnApps.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-app-border px-3 py-6 text-center text-xs text-app-muted">
                        No roles
                      </p>
                    ) : (
                      <ul className="space-y-2.5">
                        {columnApps.map((application) => (
                          <li
                            key={application.id}
                            className="rounded-lg border border-app-border bg-app-surface p-3 shadow-2xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h3 className="truncate text-sm font-semibold">
                                  {application.company}
                                </h3>
                                <p className="truncate text-xs text-app-muted">
                                  {application.title}
                                </p>
                              </div>
                              <Link
                                className="shrink-0 text-xs font-medium text-app-muted underline decoration-app-border underline-offset-4 hover:text-app-text"
                                to={`/applications/${application.id}/edit`}
                              >
                                Edit
                              </Link>
                            </div>

                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-app-muted">
                              <span className="rounded bg-app-surface-subtle px-1.5 py-0.5">
                                {application.platform}
                              </span>
                              {application.workMode && (
                                <span className="rounded bg-app-surface-subtle px-1.5 py-0.5">
                                  {application.workMode}
                                </span>
                              )}
                            </div>

                            <div className="mt-3">
                              <label
                                className="sr-only"
                                htmlFor={`board-status-${application.id}`}
                              >
                                Change status for {application.company}
                              </label>
                              <select
                                id={`board-status-${application.id}`}
                                value={application.status}
                                disabled={updatingStatusId === application.id}
                                onChange={(event) =>
                                  handleInlineStatusChange(
                                    application,
                                    event.target.value,
                                  )
                                }
                                className="h-7 w-full cursor-pointer rounded-md border border-app-border bg-app-background px-2 text-xs text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60"
                              >
                                {APPLICATION_STATUSES.map((option) => (
                                  <option key={option} value={option}>
                                    {option}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                );
              })}
            </div>
          ) : (
            <>
              <ul className="mt-3 divide-y divide-app-border overflow-hidden rounded-xl border border-app-border bg-app-surface">
                {applications.map((application) => (
                  <li key={application.id} className="p-4 sm:p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-base font-semibold">
                            {application.company}
                          </h3>
                          <div className="relative">
                            <label
                              className="sr-only"
                              htmlFor={`status-${application.id}`}
                            >
                              Status for {application.company}
                            </label>
                            <select
                              id={`status-${application.id}`}
                              value={application.status}
                              disabled={updatingStatusId === application.id}
                              onChange={(event) =>
                                handleInlineStatusChange(
                                  application,
                                  event.target.value,
                                )
                              }
                              className={`cursor-pointer appearance-none rounded-md py-0.5 pl-2 pr-6 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60 ${
                                STATUS_STYLES[application.status] ??
                                "bg-app-surface-subtle text-app-text ring-1 ring-app-border"
                              }`}
                            >
                              {APPLICATION_STATUSES.map((status) => (
                                <option
                                  key={status}
                                  value={status}
                                  className="bg-app-surface text-app-text"
                                >
                                  {status}
                                </option>
                              ))}
                            </select>
                            <ChevronDown
                              className="pointer-events-none absolute right-1.5 top-1/2 size-3 -translate-y-1/2 opacity-70"
                              aria-hidden="true"
                            />
                          </div>
                          <span className="rounded-md bg-app-surface-subtle px-2 py-0.5 text-xs text-app-muted ring-1 ring-app-border">
                            {application.platform}
                          </span>
                        </div>

                        <p className="mt-1 text-sm text-app-muted">
                          {application.title}
                          {application.location ? ` · ${application.location}` : ""}
                          {application.workMode ? ` · ${application.workMode}` : ""}
                          {application.salary ? ` · ${application.salary}` : ""}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-app-muted">
                          {application.resumeUsed && (
                            <span className="inline-flex items-center gap-1.5">
                              <FileText size={13} aria-hidden="true" />
                              Resume: {application.resumeUsed.roleTitle}
                            </span>
                          )}
                          {application.interviewAt && (
                            <span className="inline-flex flex-wrap items-center gap-2">
                              <span>Interview: {formatInterviewDate(application)}</span>
                              <a
                                href={buildGoogleCalendarUrl(application)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded border border-app-border bg-app-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-app-text hover:border-app-brand/50"
                              >
                                <CalendarPlus size={11} aria-hidden="true" />
                                Google Cal
                              </a>
                              <button
                                type="button"
                                onClick={() => downloadInterviewIcs(application)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded border border-app-border bg-app-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-app-text hover:border-app-brand/50"
                              >
                                .ics
                              </button>
                            </span>
                          )}
                          {application.followUpDate && (
                            <span className="inline-flex items-center gap-2">
                              <span>
                                Follow-up: {formatFollowUpDate(application.followUpDate)}
                              </span>
                              {getFollowUpStatus(application) && (
                                <span
                                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
                                    getFollowUpStatus(application) === "Overdue"
                                      ? "bg-red-50 text-red-700 ring-1 ring-red-200 dark:bg-red-950/60 dark:text-red-300 dark:ring-red-800/60"
                                      : "bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/60"
                                  }`}
                                >
                                  {getFollowUpStatus(application)}
                                </span>
                              )}
                            </span>
                          )}
                        </div>

                        <details className="mt-3 max-w-sm">
                          <summary className="w-fit cursor-pointer text-xs font-medium text-app-muted underline decoration-app-border underline-offset-4 hover:text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand">
                            Status history
                          </summary>
                          {application.statusHistory?.length ? (
                            <ol className="mt-3 space-y-2.5 border-l border-app-border pl-3.5">
                              {application.statusHistory.map((entry, index) => (
                                <li
                                  className="relative"
                                  key={`${entry.status}-${entry.changedAt}-${index}`}
                                >
                                  <span
                                    className="absolute -left-[1.09rem] top-1.5 size-1.5 rounded-full bg-app-brand"
                                    aria-hidden="true"
                                  />
                                  <p className="text-xs font-medium text-app-text">
                                    {entry.status}
                                  </p>
                                  <time
                                    className="block text-[11px] text-app-muted"
                                    dateTime={entry.changedAt}
                                  >
                                    {new Date(entry.changedAt).toLocaleString(
                                      undefined,
                                      {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                      },
                                    )}
                                  </time>
                                </li>
                              ))}
                            </ol>
                          ) : (
                            <p className="mt-2 text-xs text-app-muted">
                              No status changes have been recorded yet.
                            </p>
                          )}
                        </details>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                        {application.originalUrl && (
                          <a
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-app-border px-2.5 text-xs font-medium text-app-text transition-colors hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
                            href={application.originalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            View job <ExternalLink size={12} aria-hidden="true" />
                          </a>
                        )}

                        <Link
                          className="inline-flex h-8 items-center rounded-lg border border-app-border px-2.5 text-xs font-medium text-app-text transition-colors hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
                          to={`/applications/${application.id}/edit`}
                        >
                          Edit
                        </Link>

                        <button
                          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-wait disabled:opacity-60 dark:text-red-400 dark:focus-visible:outline-red-400"
                          type="button"
                          disabled={deletingId !== null}
                          onClick={() => {
                            setActionFeedback(null);
                            setPendingDelete(application);
                          }}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          {deletingId === application.id ? "Deleting…" : "Delete"}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {pagination.totalPages > 1 && (
                <nav
                  className="mt-5 flex items-center justify-between gap-4"
                  aria-label="Application pages"
                >
                  <button
                    className="h-9 cursor-pointer rounded-lg border border-app-border bg-app-surface px-3.5 text-sm font-medium transition-colors hover:bg-app-surface-subtle disabled:cursor-not-allowed disabled:opacity-50"
                    type="button"
                    disabled={page <= 1}
                    onClick={() =>
                      setSearchParams(buildSearchParams(filters, page - 1))
                    }
                  >
                    Previous
                  </button>

                  <p className="text-sm text-app-muted" aria-live="polite">
                    Page {pagination.page} of {pagination.totalPages}
                  </p>

                  <button
                    className="h-9 cursor-pointer rounded-lg border border-app-border bg-app-surface px-3.5 text-sm font-medium transition-colors hover:bg-app-surface-subtle disabled:cursor-not-allowed disabled:opacity-50"
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() =>
                      setSearchParams(buildSearchParams(filters, page + 1))
                    }
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          )}
        </>
      )}

      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 grid min-h-full place-items-center overflow-y-auto bg-black/50 p-4 backdrop-blur-[1px]"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-application-title"
          aria-describedby="delete-application-description"
          onClick={(event) => {
            if (event.target === event.currentTarget && deletingId === null) {
              setPendingDelete(null);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && deletingId === null) {
              setPendingDelete(null);
            }
          }}
        >
          <div className="glass-modal w-full max-w-sm rounded-2xl border border-app-border p-6 text-app-text">
            <h2 id="delete-application-title" className="text-base font-semibold">
              Delete this application?
            </h2>
            <p
              id="delete-application-description"
              className="mt-2 text-sm leading-6 text-app-muted"
            >
              Delete the application for{" "}
              <span className="font-medium text-app-text">
                {pendingDelete.company}
              </span>
              ? This cannot be undone.
            </p>

            {actionFeedback?.type === "error" && (
              <p
                className="mt-3 text-sm text-red-600 dark:text-red-400"
                role="alert"
              >
                {actionFeedback.message}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-app-border px-3.5 text-sm font-medium text-app-text hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:cursor-wait disabled:opacity-60"
                type="button"
                autoFocus
                disabled={deletingId !== null}
                onClick={() => {
                  setPendingDelete(null);
                  setActionFeedback(null);
                }}
              >
                Cancel
              </button>
              <button
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-red-600 px-3.5 text-sm font-medium text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-wait disabled:opacity-60"
                type="button"
                disabled={deletingId !== null}
                onClick={() => handleDeleteApplication(pendingDelete)}
              >
                {deletingId === pendingDelete.id ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default ApplicationsPage;
