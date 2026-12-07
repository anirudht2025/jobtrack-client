import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ChevronDown, ExternalLink, FileText, Search, Trash2 } from "lucide-react";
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
    "border border-lime-green bg-lime-green text-midnight-black dark:border-lime-green dark:bg-lime-green dark:text-midnight-black",
  Applied:
    "border border-sky-200 bg-sky-100 text-sky-900 dark:border-sky-700 dark:bg-sky-900 dark:text-sky-100",
  Screening:
    "border border-violet-200 bg-violet-100 text-violet-900 dark:border-violet-700 dark:bg-violet-900 dark:text-violet-100",
  Interview:
    "border border-amber-200 bg-amber-100 text-amber-950 dark:border-amber-700 dark:bg-amber-900 dark:text-amber-100",
  Offer:
    "border border-emerald-200 bg-emerald-100 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-900 dark:text-emerald-100",
  Rejected:
    "border border-rose-200 bg-rose-100 text-rose-900 dark:border-rose-700 dark:bg-rose-900 dark:text-rose-100",
  Withdrawn:
    "border border-zinc-300 bg-zinc-200 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100",
};

const controlClass =
  "w-full rounded-xl border border-app-muted/30 bg-app-surface px-4 py-3 text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green";
const selectClass = `${controlClass} appearance-none pr-10`;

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
    <section
      className="my-auto w-full py-16"
      aria-labelledby="applications-title"
    >
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-app-muted/20 pb-8">
        <div>
          <p className="mb-3 text-sm font-medium uppercase tracking-[0.16em] text-app-muted">
            Your job search
          </p>
          <h1
            id="applications-title"
            className="text-4xl font-semibold tracking-tight sm:text-5xl"
          >
            Applications
          </h1>
        </div>

        <Link
          to="/applications/new"
          className="inline-flex cursor-pointer items-center justify-center rounded-full bg-lime-green px-6 py-3 text-sm font-semibold text-midnight-black transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
        >
          Add an application
        </Link>
      </header>

      <form className="mt-8" onSubmit={handleFilterSubmit}>
        <label className="mb-2 block text-sm font-medium" htmlFor="search">
          Search applications
        </label>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-app-muted"
              aria-hidden="true"
            />
            <input
              className={`${controlClass} pl-12`}
              id="search"
              name="search"
              type="search"
              placeholder="Company, job title, or location"
              value={formFilters.search}
              onChange={handleFilterChange}
            />
          </div>

          <button
            className="inline-flex cursor-pointer items-center justify-center rounded-full bg-lime-green px-6 py-3 text-sm font-semibold text-midnight-black transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
            type="submit"
          >
            Search
          </button>
        </div>

        <fieldset className="mt-7 border-t border-app-muted/20 pt-6">
          <legend className="px-1 text-sm font-medium text-app-muted">
            Filter and sort
          </legend>

          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                className="mb-2 block text-sm font-medium"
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
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-app-text" aria-hidden="true" />
              </div>
            </div>

            <div>
              <label
                className="mb-2 block text-sm font-medium"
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
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-app-text" aria-hidden="true" />
              </div>
            </div>

            <div>
              <label
                className="mb-2 block text-sm font-medium"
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
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-app-text" aria-hidden="true" />
              </div>
            </div>

            <div>
              <label
                className="mb-2 block text-sm font-medium"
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
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-app-text" aria-hidden="true" />
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
              className="cursor-pointer text-sm font-semibold text-app-text underline underline-offset-4 hover:text-lime-green focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
              type="submit"
            >
              Apply filters
            </button>

            {hasActiveFilters && (
              <button
                className="cursor-pointer text-sm font-medium text-app-muted underline underline-offset-4 hover:text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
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
              ? "mt-5 text-sm text-red-700 dark:text-red-300"
              : "mt-5 text-sm text-app-muted"
          }
          role={deleteFeedback.type === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          {deleteFeedback.message}
        </p>
      )}

      {isLoading && (
        <p className="mt-8 text-app-muted" role="status" aria-live="polite">
          Loading applications…
        </p>
      )}

      {!isLoading && error && (
        <div className="mt-8" role="alert">
          <p className="text-app-muted">{error}</p>
          {error === "Please log in to view your applications." && (
            <Link
              className="mt-3 inline-block font-semibold text-app-text underline underline-offset-4"
              to="/login"
            >
              Go to log in
            </Link>
          )}
        </div>
      )}

      {!isLoading && !error && applications.length === 0 && (
        <div className="mt-10 border-t border-app-muted/20 py-8">
          <h2 className="text-xl font-semibold">
            {hasActiveFilters
              ? "No applications match those filters."
              : "No applications yet."}
          </h2>
          <p className="mt-2 text-app-muted">
            {hasActiveFilters
              ? "Try changing or clearing your filters."
              : "Add a job application to start building your list."}
          </p>
          {hasActiveFilters ? (
            <button
              className="mt-4 cursor-pointer font-semibold text-app-text underline underline-offset-4"
              type="button"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          ) : (
            <Link
              className="mt-4 inline-block font-semibold text-app-text underline underline-offset-4"
              to="/applications/new"
            >
              Add your first application
            </Link>
          )}
        </div>
      )}

      {!isLoading && !error && applications.length > 0 && (
        <>
          <div className="mt-9 flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold">
              {pagination.total}{" "}
              {pagination.total === 1 ? "application" : "applications"}
            </h2>
            {hasActiveFilters && (
              <p className="text-sm text-app-muted">Showing filtered results</p>
            )}
          </div>

          <ul className="mt-4">
            {applications.map((application) => (
              <li
                key={application.id}
                className="border-t border-app-muted/20 py-6 last:border-b"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <h3 className="text-xl font-semibold">
                      {application.company}
                    </h3>
                    <p className="mt-1 text-app-muted">{application.title}</p>
                    {application.location && (
                      <p className="mt-3 text-sm text-app-muted">
                        {application.location}
                      </p>
                    )}
                    {application.salary && (
                      <p className="mt-2 text-sm text-app-muted">
                        {application.salary}
                      </p>
                    )}
                    {application.resumeUsed && (
                      <p className="mt-3 inline-flex items-center gap-2 text-sm text-app-muted">
                        <FileText size={15} aria-hidden="true" />
                        Resume sent: {application.resumeUsed.roleTitle}
                      </p>
                    )}
                    {application.interviewAt && (
                      <p className="mt-3 text-sm text-app-muted">
                        Interview: {formatInterviewDate(application)}
                      </p>
                    )}
                    {application.followUpDate && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <p className="text-sm text-app-muted">
                          Follow-up: {formatFollowUpDate(application.followUpDate)}
                        </p>
                        {getFollowUpStatus(application) && (
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              getFollowUpStatus(application) === "Overdue"
                                ? "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300"
                                : "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-300"
                            }`}
                          >
                            {getFollowUpStatus(application)}
                          </span>
                        )}
                      </div>
                    )}
                    <details className="mt-4 max-w-sm">
                      <summary className="w-fit cursor-pointer text-sm font-medium text-app-muted underline decoration-app-muted/50 underline-offset-4 hover:text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green">
                        Status history
                      </summary>
                      {application.statusHistory?.length ? (
                        <ol className="mt-4 space-y-3 border-l border-app-muted/25 pl-4">
                          {application.statusHistory.map((entry, index) => (
                            <li className="relative" key={`${entry.status}-${entry.changedAt}-${index}`}>
                              <span className="absolute left-[-1.28rem] top-1.5 size-2 rounded-full bg-lime-green" aria-hidden="true" />
                              <p className="text-sm font-semibold">{entry.status}</p>
                              <time className="mt-1 block text-xs text-app-muted" dateTime={entry.changedAt}>
                                {new Date(entry.changedAt).toLocaleString(undefined, {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                })}
                              </time>
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <p className="mt-3 text-sm text-app-muted">
                          No status changes have been recorded yet.
                        </p>
                      )}
                    </details>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:ml-auto sm:justify-end">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        STATUS_STYLES[application.status] ??
                        "bg-lime-green/15 text-app-text"
                      }`}
                    >
                      {application.status}
                    </span>

                    <span className="rounded-full border border-app-muted/25 px-3 py-1 text-xs text-app-muted">
                      {application.platform}
                    </span>

                    {application.originalUrl && (
                      <a
                        className="inline-flex items-center gap-1 rounded-full border border-app-muted/25 px-3 py-2 text-sm font-medium text-app-text hover:bg-app-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
                        href={application.originalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View job <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    )}

                    <Link
                      className="ml-1 text-sm font-semibold text-app-text underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
                      to={`/applications/${application.id}/edit`}
                    >
                      Edit
                    </Link>

                    <button
                      className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-semibold text-red-700 hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-wait disabled:opacity-60 dark:text-red-300 dark:focus-visible:outline-red-300"
                      type="button"
                      disabled={deletingId !== null}
                      onClick={() => {
                        setDeleteFeedback(null);
                        setPendingDelete(application);
                      }}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                      {deletingId === application.id ? "Deleting…" : "Delete"}
                    </button>

                  </div>
                </div>
              </li>
            ))}
          </ul>

          {pagination.totalPages > 1 && (
            <nav
              className="mt-6 flex items-center justify-between gap-4 border-t border-app-muted/20 pt-5"
              aria-label="Application pages"
            >
              <button
                className="cursor-pointer rounded-full border border-app-muted/30 px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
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
                className="cursor-pointer rounded-full border border-app-muted/30 px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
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
          className="fixed inset-0 z-50 grid min-h-full place-items-center overflow-y-auto bg-midnight-black/70 p-4 backdrop-blur-sm"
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
          <div className="w-full max-w-md rounded-2xl border border-app-muted/25 bg-app-background p-6 text-app-text shadow-2xl sm:p-7">
            <h2 id="delete-application-title" className="text-xl font-semibold">
              Delete this application?
            </h2>
            <p id="delete-application-description" className="mt-3 leading-6 text-app-muted">
              Delete the application for <span className="font-semibold text-app-text">{pendingDelete.company}</span>? This cannot be undone.
            </p>

            {deleteFeedback?.type === "error" && (
              <p className="mt-4 text-sm text-red-700 dark:text-red-300" role="alert">
                {deleteFeedback.message}
              </p>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-app-muted/30 px-5 py-2.5 text-sm font-semibold text-app-text hover:bg-app-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:cursor-wait disabled:opacity-60"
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
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-red-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-wait disabled:opacity-60 dark:bg-red-600 dark:hover:bg-red-500"
                type="button"
                disabled={deletingId !== null}
                onClick={() => handleDeleteApplication(pendingDelete)}
              >
                {deletingId === pendingDelete.id ? "Deleting…" : "Delete application"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default ApplicationsPage;
