import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Check } from "lucide-react";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import api from "../api/axiosInstance";

const inputClass =
  "w-full rounded-lg border border-app-border bg-app-background px-3 py-2 text-sm text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60";

const labelClass = "mb-1.5 block text-xs font-medium text-app-muted";

const platforms = [
  "LinkedIn",
  "Naukri",
  "Indeed",
  "Glassdoor",
  "Foundit",
  "Monster",
  "Company Website",
  "Other",
];

const statuses = [
  "Saved",
  "Applied",
  "Screening",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
];

const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Contract", "Internship", "Freelance"];
const WORK_MODES = ["Remote", "Hybrid", "On-site"];
const defaultTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const timeZoneOptions =
  typeof Intl.supportedValuesOf === "function"
    ? Intl.supportedValuesOf("timeZone")
    : [defaultTimeZone];

function dateInputValue(value) {
  if (!value) return "";

  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)
    ? value.slice(0, 10)
    : new Date(value).toISOString().slice(0, 10);
}

function dateTimeInputValue(value, timeZone) {
  if (!value) return "";

  const localDate = toZonedTime(value, timeZone);
  const pad = (part) => String(part).padStart(2, "0");

  return `${localDate.getFullYear()}-${pad(localDate.getMonth() + 1)}-${pad(localDate.getDate())}T${pad(localDate.getHours())}:${pad(localDate.getMinutes())}`;
}

function EditApplicationPage() {
  const { applicationId } = useParams();
  const [application, setApplication] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [resumeLoadError, setResumeLoadError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadApplication() {
      try {
        const response = await api.get(`/api/applications/${applicationId}`, {
          signal: controller.signal,
        });
        setApplication(response.data.application);
        setSelectedResumeId(response.data.application.resumeUsed?.resumeId ?? "");
      } catch (requestError) {
        if (controller.signal.aborted) return;

        setError(
          requestError.response?.status === 404
            ? "Application not found."
            : "Unable to load this application. Please try again.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadApplication();

    return () => controller.abort();
  }, [applicationId]);

  useEffect(() => {
    const controller = new AbortController();

    api
      .get("/api/resumes", { signal: controller.signal })
      .then((response) => setResumes(response.data.resumes))
      .catch(() => {
        if (!controller.signal.aborted) {
          setResumeLoadError("Saved resumes could not be loaded.");
        }
      });

    return () => controller.abort();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setFeedback("");
    setIsSaving(true);

    const formData = new FormData(event.currentTarget);
    const applicationData = Object.fromEntries(formData.entries());

    try {
      if (applicationData.interviewAt) {
        applicationData.interviewAt = fromZonedTime(
          applicationData.interviewAt,
          applicationData.interviewTimeZone,
        ).toISOString();
      } else {
        delete applicationData.interviewTimeZone;
      }

      const response = await api.patch(
        `/api/applications/${applicationId}`,
        applicationData,
      );

      setApplication(response.data.application);
      setFeedback("Changes saved.");
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ||
          "Unable to save changes. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <p className="text-sm text-app-muted" role="status">
        Loading application…
      </p>
    );
  }

  if (!application) {
    return (
      <section className="w-full max-w-3xl" role="alert">
        <h1 className="text-xl font-semibold">Unable to open application</h1>
        <p className="mt-2 text-sm text-app-muted">{error}</p>
        <Link
          className="mt-4 inline-block text-sm font-medium underline underline-offset-4"
          to="/applications"
        >
          Back to applications
        </Link>
      </section>
    );
  }

  return (
    <section
      className="w-full max-w-3xl"
      aria-labelledby="edit-application-title"
    >
      <header className="border-b border-app-border pb-4">
        <Link
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-app-muted hover:text-app-text"
          to="/applications"
        >
          <ArrowLeft size={13} aria-hidden="true" />
          Back to applications
        </Link>
        <h1
          id="edit-application-title"
          className="text-xl font-semibold tracking-tight"
        >
          {application.company} · {application.title}
        </h1>
      </header>

      <form
        className="mt-6 space-y-5 rounded-xl border border-app-border bg-app-surface p-5 sm:p-6"
        onSubmit={handleSubmit}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="company">
              Company
            </label>
            <input
              className={inputClass}
              id="company"
              name="company"
              defaultValue={application.company}
              autoComplete="organization"
              required
              disabled={isSaving}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="title">
              Job title
            </label>
            <input
              className={inputClass}
              id="title"
              name="title"
              defaultValue={application.title}
              required
              disabled={isSaving}
            />
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="originalUrl">
            Original job URL <span className="font-normal">(optional)</span>
          </label>
          <input
            className={inputClass}
            id="originalUrl"
            name="originalUrl"
            type="url"
            defaultValue={application.originalUrl ?? ""}
            placeholder="https://example.com/job"
            disabled={isSaving}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="platform">
              Platform
            </label>
            <select
              className={inputClass}
              id="platform"
              name="platform"
              defaultValue={application.platform}
              required
              disabled={isSaving}
            >
              {platforms.map((platform) => (
                <option key={platform} value={platform}>
                  {platform}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass} htmlFor="status">
              Status
            </label>
            <select
              className={inputClass}
              id="status"
              name="status"
              defaultValue={application.status}
              required
              disabled={isSaving}
            >
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="location">
              Location <span className="font-normal">(optional)</span>
            </label>
            <input
              className={inputClass}
              id="location"
              name="location"
              defaultValue={application.location ?? ""}
              autoComplete="address-level2"
              disabled={isSaving}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="salary">
              Salary <span className="font-normal">(optional)</span>
            </label>
            <input
              className={inputClass}
              id="salary"
              name="salary"
              defaultValue={application.salary ?? ""}
              placeholder="e.g. 12 LPA or $90k–$110k/year"
              disabled={isSaving}
            />
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="resumeId">
            Resume submitted <span className="font-normal">(optional)</span>
          </label>
          <select
            className={inputClass}
            id="resumeId"
            name="resumeId"
            value={selectedResumeId}
            onChange={(event) => setSelectedResumeId(event.target.value)}
            disabled={isSaving || (resumes.length === 0 && !application.resumeUsed)}
          >
            <option value="">No resume selected</option>
            {application.resumeUsed &&
              !resumes.some((resume) => resume.id === application.resumeUsed.resumeId) && (
                <option value={application.resumeUsed.resumeId}>
                  {application.resumeUsed.roleTitle} — {application.resumeUsed.originalName} (removed from profile)
                </option>
              )}
            {resumes.map((resume) => (
              <option key={resume.id} value={resume.id}>
                {resume.roleTitle} — {resume.originalName}
              </option>
            ))}
          </select>
          {resumeLoadError && (
            <p className="mt-1.5 text-xs text-app-muted">{resumeLoadError}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="employmentType">
              Employment type <span className="font-normal">(optional)</span>
            </label>
            <select
              className={inputClass}
              id="employmentType"
              name="employmentType"
              defaultValue={application.employmentType ?? ""}
              disabled={isSaving}
            >
              <option value="">Not specified</option>
              {application.employmentType &&
                !EMPLOYMENT_TYPES.includes(application.employmentType) && (
                  <option value={application.employmentType}>
                    {application.employmentType}
                  </option>
                )}
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass} htmlFor="workMode">
              Work mode <span className="font-normal">(optional)</span>
            </label>
            <select
              className={inputClass}
              id="workMode"
              name="workMode"
              defaultValue={application.workMode ?? ""}
              disabled={isSaving}
            >
              <option value="">Not specified</option>
              {application.workMode &&
                !WORK_MODES.includes(application.workMode) && (
                  <option value={application.workMode}>
                    {application.workMode}
                  </option>
                )}
              {WORK_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="savedDate">
              Date saved <span className="font-normal">(optional)</span>
            </label>
            <input
              className={inputClass}
              id="savedDate"
              name="savedDate"
              type="date"
              defaultValue={dateInputValue(application.savedDate)}
              disabled={isSaving}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="appliedDate">
              Date applied <span className="font-normal">(optional)</span>
            </label>
            <input
              className={inputClass}
              id="appliedDate"
              name="appliedDate"
              type="date"
              defaultValue={dateInputValue(application.appliedDate)}
              disabled={isSaving}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="interviewAt">
              Interview date and time{" "}
              <span className="font-normal">(optional)</span>
            </label>
            <input
              className={inputClass}
              id="interviewAt"
              name="interviewAt"
              type="datetime-local"
              defaultValue={dateTimeInputValue(
                application.interviewAt,
                application.interviewTimeZone ||
                  Intl.DateTimeFormat().resolvedOptions().timeZone,
              )}
              disabled={isSaving}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="interviewTimeZone">
              Interview time zone
            </label>
            <input
              className={inputClass}
              id="interviewTimeZone"
              name="interviewTimeZone"
              type="text"
              list="timezone-options"
              defaultValue={
                application.interviewTimeZone || defaultTimeZone
              }
              placeholder="Asia/Kolkata"
              disabled={isSaving}
            />
            <datalist id="timezone-options">
              {timeZoneOptions.map((tz) => (
                <option key={tz} value={tz} />
              ))}
            </datalist>
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="followUpDate">
            Follow-up date <span className="font-normal">(optional)</span>
          </label>
          <input
            className={inputClass}
            id="followUpDate"
            name="followUpDate"
            type="date"
            defaultValue={dateInputValue(application.followUpDate)}
            disabled={isSaving}
          />
        </div>

        <div>
          <label className={labelClass} htmlFor="notes">
            Notes <span className="font-normal">(optional)</span>
          </label>
          <textarea
            className={inputClass}
            id="notes"
            name="notes"
            rows="4"
            defaultValue={application.notes ?? ""}
            disabled={isSaving}
          />
        </div>

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        )}

        {feedback && (
          <div
            className="flex items-center gap-2 text-sm text-app-brand"
            role="status"
            aria-live="polite"
          >
            <Check size={15} aria-hidden="true" />
            <span className="font-medium">{feedback}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 border-t border-app-border pt-4">
          <button
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-app-accent px-4 text-sm font-medium text-app-accent-fg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:cursor-wait disabled:opacity-70"
            type="submit"
            disabled={isSaving}
          >
            {isSaving ? "Saving…" : "Save changes"}
          </button>

          <Link
            className="inline-flex h-9 items-center justify-center rounded-lg border border-app-border px-3.5 text-sm font-medium text-app-text transition-colors hover:bg-app-surface-subtle"
            to="/applications"
          >
            Back to applications
          </Link>
        </div>
      </form>
    </section>
  );
}

export default EditApplicationPage;
