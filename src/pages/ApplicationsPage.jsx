import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ChevronDown, ExternalLink, FileText, Plus, Search, Trash2 } from "lucide-react";
import api from "../api/axiosInstance";
import { formatInTimeZone } from "date-fns-tz";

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

function ApplicationsPage() {
  const [formFilters, setFormFilters] = useState(EMPTY_FILTERS);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleteFeedback, setDeleteFeedback] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadApplications() {
      setIsLoading(true);
      setError(null);

      const params = {
        page,
        limit: 20,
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
  }, [filters, page]);

  function handleFilterChange(event) {
    const { name, value } = event.target;

    setFormFilters((currentFilters) => ({
      ...currentFilters,
      [name]: value,
    }));
  }

  function handleFilterSubmit(event) {
    event.preventDefault();

    setPage(1);
    setFilters({
      ...formFilters,
      search: formFilters.search.trim(),
    });
  }

  async function handleDeleteApplication(application) {
    setDeleteFeedback(null);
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
        setPage((currentPage) => currentPage - 1);
      }

      setDeleteFeedback({
        type: "success",
        message: "Application deleted.",
      });
      setPendingDelete(null);
    } catch (requestError) {
      setDeleteFeedback({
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
    setFilters(EMPTY_FILTERS);
    setPage(1);
  }

  const hasActiveFilters = Boolean(
    filters.search || filters.status || filters.platform,
  );

  return (
    <section className="w-full" aria-labelledby="applications-title">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-app-border pb-5">
        <div>
          <h1
            id="applications-title"
            className="text-2xl font-semibold tracking-tight"
          >
            Applications
          </h1>
          <p className="mt-1 text-sm text-app-muted">
            Search, filter, and update your active job pipeline.
          </p>
        </div>

        <Link
          to="/applications/new"
          className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-app-accent px-3.5 text-sm font-medium text-app-accent-fg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
        >
          <Plus size={15} aria-hidden="true" />
          Add application
        </Link>
      </header>

      <form
        className="mt-6 rounded-xl border border-app-border bg-app-surface p-4"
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
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-app-muted" aria-hidden="true" />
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
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-app-muted" aria-hidden="true" />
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
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-app-muted" aria-hidden="true" />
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
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-app-muted" aria-hidden="true" />
              </div>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-4">
            <button
              className="cursor-pointer rounded-lg border border-app-border bg-app-surface-subtle px-3 py-1.5 text-xs font-medium text-app-text transition-colors hover:bg-app-border/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
              type="submit"
            >
              Apply filters
            </button>

            {hasActiveFilters && (
              <button
                className="cursor-pointer text-xs font-medium text-app-muted underline underline-offset-4 hover:text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
                type="button"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        </fieldset>
      </form>

      {deleteFeedback && (
        <p
          className={
            deleteFeedback.type === "error"
              ? "mt-4 text-sm text-red-600 dark:text-red-400"
              : "mt-4 text-sm text-app-muted"
          }
          role={deleteFeedback.type === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          {deleteFeedback.message}
        </p>
      )}

      {isLoading && (
        <p className="mt-6 text-sm text-app-muted" role="status" aria-live="polite">
          Loading applications…
        </p>
      )}

      {!isLoading && error && (
        <div className="mt-6 rounded-xl border border-app-border bg-app-surface p-5" role="alert">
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
          <h2 className="text-base font-semibold">
            {hasActiveFilters
              ? "No applications match those filters"
              : "No applications yet"}
          </h2>
          <p className="mt-1.5 text-sm text-app-muted">
            {hasActiveFilters
              ? "Try changing or clearing your filters."
              : "Add a job application to start tracking your search."}
          </p>
          {hasActiveFilters ? (
            <button
              className="mt-4 inline-flex h-9 cursor-pointer items-center rounded-lg border border-app-border px-3.5 text-sm font-medium hover:bg-app-surface-subtle"
              type="button"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          ) : (
            <Link
              className="mt-4 inline-flex h-9 items-center rounded-lg bg-app-accent px-3.5 text-sm font-medium text-app-accent-fg hover:opacity-90"
              to="/applications/new"
            >
              Add your first application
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
            </h2>
            {hasActiveFilters && (
              <p className="text-xs text-app-muted">Filtered results</p>
            )}
          </div>

          <ul className="mt-3 divide-y divide-app-border overflow-hidden rounded-xl border border-app-border bg-app-surface">
            {applications.map((application) => (
              <li key={application.id} className="p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-base font-semibold">
                        {application.company}
                      </h3>
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                          STATUS_STYLES[application.status] ??
                          "bg-app-surface-subtle text-app-text ring-1 ring-app-border"
                        }`}
                      >
                        {application.status}
                      </span>
                      <span className="rounded-md bg-app-surface-subtle px-2 py-0.5 text-xs text-app-muted ring-1 ring-app-border">
                        {application.platform}
                      </span>
                    </div>

                    <p className="mt-1 text-sm text-app-muted">
                      {application.title}
                      {application.location ? ` · ${application.location}` : ""}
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
                        <span>
                          Interview: {formatInterviewDate(application)}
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
                            <li className="relative" key={`${entry.status}-${entry.changedAt}-${index}`}>
                              <span className="absolute -left-[1.09rem] top-1.5 size-1.5 rounded-full bg-app-brand" aria-hidden="true" />
                              <p className="text-xs font-medium text-app-text">{entry.status}</p>
                              <time className="block text-[11px] text-app-muted" dateTime={entry.changedAt}>
                                {new Date(entry.changedAt).toLocaleString(undefined, {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                })}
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
                        setDeleteFeedback(null);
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
                onClick={() => setPage((currentPage) => currentPage - 1)}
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
                onClick={() => setPage((currentPage) => currentPage + 1)}
              >
                Next
              </button>
            </nav>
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
          <div className="w-full max-w-sm rounded-xl border border-app-border bg-app-surface p-6 text-app-text shadow-xl">
            <h2 id="delete-application-title" className="text-base font-semibold">
              Delete this application?
            </h2>
            <p id="delete-application-description" className="mt-2 text-sm leading-6 text-app-muted">
              Delete the application for <span className="font-medium text-app-text">{pendingDelete.company}</span>? This cannot be undone.
            </p>

            {deleteFeedback?.type === "error" && (
              <p className="mt-3 text-sm text-red-600 dark:text-red-400" role="alert">
                {deleteFeedback.message}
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
                  setDeleteFeedback(null);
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
