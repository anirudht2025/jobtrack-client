import { useEffect, useState } from "react";
import api from "../api/axiosInstance";
import { ArrowLeft, Check } from "lucide-react";
import { fromZonedTime } from "date-fns-tz";
import { Link } from "react-router";

const inputClass =
  "w-full rounded-xl border border-app-muted/30 bg-app-surface px-4 py-3 text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:opacity-60";

const labelClass = "mb-2 block text-sm font-medium";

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
      className="my-auto w-full max-w-3xl py-16"
      aria-labelledby="new-application-title"
    >
      <p className="mb-3 text-sm font-medium uppercase tracking-[0.16em] text-app-muted">
        Applications
      </p>

      <h1
        id="new-application-title"
        className="text-4xl font-semibold tracking-tight sm:text-5xl"
      >
        Add an application
      </h1>

      <p className="mt-4 leading-7 text-app-muted">
        Add the job details you want to keep track of.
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

        <div>
          <label className={labelClass} htmlFor="originalUrl">
            Original job URL <span className="text-app-muted">(optional)</span>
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

        <div className="grid gap-5 sm:grid-cols-2">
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

        <div>
          <label className={labelClass} htmlFor="location">
            Location <span className="text-app-muted">(optional)</span>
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
          <label className={labelClass} htmlFor="resumeId">
            Resume submitted <span className="text-app-muted">(optional)</span>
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
          <p className="mt-2 text-sm text-app-muted">
            {resumeLoadError ||
              (resumes.length === 0
                ? "Save resumes in your profile to select one here."
                : "Keep track of the resume version you sent for this role.")}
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
              type="text"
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
              type="text"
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
            type="text"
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
            Follow-up date <span className="text-app-muted">(optional)</span>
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
            Notes <span className="text-app-muted">(optional)</span>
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
            className="flex items-center gap-3"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lime-green text-midnight-black motion-safe:animate-pulse motion-reduce:animate-none">
              <Check size={20} strokeWidth={3} aria-hidden="true" />
            </span>
            <span className="text-sm font-medium text-app-text">
              {feedback.message}
            </span>
          </div>
        ) : (
          feedback && (
            <p
              role="alert"
              aria-live="polite"
              className="text-sm text-red-700 dark:text-red-300"
            >
              {feedback.message}
            </p>
          )
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            className="inline-flex cursor-pointer items-center justify-center rounded-full bg-lime-green px-6 py-3 text-sm font-semibold text-midnight-black transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:cursor-wait disabled:opacity-70"
            type="submit"
            disabled={isSaving}
          >
            {isSaving ? "Saving application…" : "Save application"}
          </button>
          <Link
            className="inline-flex items-center justify-center gap-2 rounded-full border border-app-muted/30 px-5 py-3 text-sm font-semibold text-app-text transition-colors hover:bg-app-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
            to="/applications"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to applications
          </Link>
        </div>
      </form>
    </section>
  );
}

export default NewApplicationPage;
