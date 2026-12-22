import { useEffect, useState } from "react";
import api from "../api/axiosInstance";
import { ArrowLeft, Check } from "lucide-react";
import { fromZonedTime } from "date-fns-tz";
import { Link } from "react-router";

const inputClass =
  "w-full rounded-lg border border-app-border bg-app-background px-3 py-2 text-sm text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60";

const labelClass = "mb-1.5 block text-xs font-medium text-app-muted";

const defaultTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

function NewApplicationPage() {
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [resumeLoadError, setResumeLoadError] = useState("");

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
    setFeedback(null);
    setIsSaving(true);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const applicationData = Object.fromEntries(formData.entries());

    if (applicationData.interviewAt) {
      applicationData.interviewAt = fromZonedTime(
        applicationData.interviewAt,
        applicationData.interviewTimeZone,
      ).toISOString();
    } else {
      delete applicationData.interviewTimeZone;
    }

    try {
      await api.post("/api/applications", applicationData);

      setFeedback({
        type: "success",
        message: "Application saved.",
      });

      form.reset();
      setSelectedResumeId("");
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to save this application. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section
      className="w-full max-w-3xl"
      aria-labelledby="new-application-title"
    >
      <header className="border-b border-app-border pb-5">
        <Link
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-app-muted hover:text-app-text"
          to="/applications"
        >
          <ArrowLeft size={13} aria-hidden="true" />
          Back to applications
        </Link>
        <h1
          id="new-application-title"
          className="text-2xl font-semibold tracking-tight"
        >
          Add an application
        </h1>
        <p className="mt-1 text-sm text-app-muted">
          Record the role details, dates, and resume version you used.
        </p>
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
              type="text"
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
              type="text"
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
              defaultValue=""
              required
              disabled={isSaving}
            >
              <option value="" disabled>
                Choose a platform
              </option>
              <option>LinkedIn</option>
              <option>Naukri</option>
              <option>Indeed</option>
              <option>Glassdoor</option>
              <option>Foundit</option>
              <option>Monster</option>
              <option>Company Website</option>
              <option>Other</option>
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
              defaultValue=""
              required
              disabled={isSaving}
            >
              <option value="" disabled>
                Choose a status
              </option>
              <option>Saved</option>
              <option>Applied</option>
              <option>Screening</option>
              <option>Interview</option>
              <option>Offer</option>
              <option>Rejected</option>
              <option>Withdrawn</option>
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
              type="text"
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
              type="text"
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
            disabled={isSaving || resumes.length === 0}
          >
            <option value="">No resume selected</option>
            {resumes.map((resume) => (
              <option key={resume.id} value={resume.id}>
                {resume.roleTitle} — {resume.originalName}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-app-muted">
            {resumeLoadError ||
              (resumes.length === 0
                ? "Save resumes in your profile to select one here."
                : "Keep track of the resume version you sent for this role.")}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="employmentType">
              Employment type <span className="font-normal">(optional)</span>
            </label>
            <input
              className={inputClass}
              id="employmentType"
              name="employmentType"
              type="text"
              disabled={isSaving}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="workMode">
              Work mode <span className="font-normal">(optional)</span>
            </label>
            <input
              className={inputClass}
              id="workMode"
              name="workMode"
              type="text"
              disabled={isSaving}
            />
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
              defaultValue={defaultTimeZone}
              placeholder="Asia/Kolkata"
              disabled={isSaving}
            />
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
            disabled={isSaving}
          />
        </div>

        {feedback?.type === "success" ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 text-sm text-app-brand"
          >
            <Check size={15} aria-hidden="true" />
            <span className="font-medium">{feedback.message}</span>
          </div>
        ) : (
          feedback && (
            <p
              role="alert"
              aria-live="polite"
              className="text-sm text-red-600 dark:text-red-400"
            >
              {feedback.message}
            </p>
          )
        )}

        <div className="flex flex-wrap items-center gap-3 border-t border-app-border pt-4">
          <button
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-app-accent px-4 text-sm font-medium text-app-accent-fg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:cursor-wait disabled:opacity-70"
            type="submit"
            disabled={isSaving}
          >
            {isSaving ? "Saving…" : "Save application"}
          </button>
          <Link
            className="inline-flex h-9 items-center justify-center rounded-lg border border-app-border px-3.5 text-sm font-medium text-app-text transition-colors hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
            to="/applications"
          >
            Cancel
          </Link>
        </div>
      </form>
    </section>
  );
}

export default NewApplicationPage;
