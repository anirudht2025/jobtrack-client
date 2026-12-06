import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { Check } from "lucide-react";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import api from "../api/axiosInstance";

const inputClass =
  "w-full rounded-xl border border-app-muted/30 bg-app-surface px-4 py-3 text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:opacity-60";

const labelClass = "mb-2 block text-sm font-medium";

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
      <p className="my-auto py-16 text-app-muted" role="status">
        Loading application…
      </p>
    );
  }

  if (!application) {
    return (
      <section className="my-auto w-full max-w-3xl py-16" role="alert">
        <h1 className="text-3xl font-semibold">Unable to open application</h1>
        <p className="mt-3 text-app-muted">{error}</p>
        <Link
          className="mt-5 inline-block font-semibold underline underline-offset-4"
          to="/applications"
        >
          Back to applications
        </Link>
      </section>
    );
  }

  return (
    <section
      className="my-auto w-full max-w-3xl py-16"
      aria-labelledby="edit-application-title"
    >
      <p className="mb-3 text-sm font-medium uppercase tracking-[0.16em] text-app-muted">
        Applications
      </p>

      <h1
        id="edit-application-title"
        className="text-4xl font-semibold tracking-tight sm:text-5xl"
      >
        Edit application
      </h1>

      <p className="mt-4 leading-7 text-app-muted">
        Update the job details you’re tracking.
      </p>

      <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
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

        <div>
          <label className={labelClass} htmlFor="originalUrl">
            Original job URL <span className="text-app-muted">(optional)</span>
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

        <div className="grid gap-5 sm:grid-cols-2">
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

        <div>
          <label className={labelClass} htmlFor="location">
            Location <span className="text-app-muted">(optional)</span>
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
          <label className={labelClass} htmlFor="resumeId">
            Resume submitted <span className="text-app-muted">(optional)</span>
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
          <p className="mt-2 text-sm text-app-muted">
            {resumeLoadError || "Track which resume version you sent for this role."}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="employmentType">
              Employment type <span className="text-app-muted">(optional)</span>
            </label>
            <input
              className={inputClass}
              id="employmentType"
              name="employmentType"
              defaultValue={application.employmentType ?? ""}
              disabled={isSaving}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="workMode">
              Work mode <span className="text-app-muted">(optional)</span>
            </label>
            <input
              className={inputClass}
              id="workMode"
              name="workMode"
              defaultValue={application.workMode ?? ""}
              disabled={isSaving}
            />
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="salary">
            Salary <span className="text-app-muted">(optional)</span>
          </label>
          <input
            className={inputClass}
            id="salary"
            name="salary"
            defaultValue={application.salary ?? ""}
            placeholder="For example: 12 LPA or $90k–$110k/year"
            disabled={isSaving}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="savedDate">
              Date saved <span className="text-app-muted">(optional)</span>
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
              Date applied <span className="text-app-muted">(optional)</span>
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

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="interviewAt">
              Interview date and time{" "}
              <span className="text-app-muted">(optional)</span>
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
              defaultValue={
                application.interviewTimeZone ||
                Intl.DateTimeFormat().resolvedOptions().timeZone
              }
              placeholder="Asia/Kolkata"
              disabled={isSaving}
            />
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="followUpDate">
            Follow-up date <span className="text-app-muted">(optional)</span>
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
            Notes <span className="text-app-muted">(optional)</span>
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
          <p className="text-sm text-red-700 dark:text-red-300" role="alert">
            {error}
          </p>
        )}

        {feedback && (
          <div
            className="flex items-center gap-3"
            role="status"
            aria-live="polite"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-lime-green text-midnight-black motion-safe:animate-pulse motion-reduce:animate-none">
              <Check size={18} strokeWidth={3} aria-hidden="true" />
            </span>
            <span className="text-sm font-medium">{feedback}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4">
          <button
            className="inline-flex cursor-pointer items-center justify-center rounded-full bg-lime-green px-6 py-3 text-sm font-semibold text-midnight-black transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:cursor-wait disabled:opacity-70"
            type="submit"
            disabled={isSaving}
          >
            {isSaving ? "Saving changes…" : "Save changes"}
          </button>

          <Link
            className="text-sm font-medium text-app-muted underline underline-offset-4 hover:text-app-text"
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
