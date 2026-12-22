import { useEffect, useState } from "react";
import api from "../api/axiosInstance";
import { ArrowLeft, Check, ChevronDown, LoaderCircle, Sparkles } from "lucide-react";
import { fromZonedTime } from "date-fns-tz";
import { Link, useSearchParams } from "react-router";

const inputClass =
  "w-full rounded-lg border border-app-border bg-app-background/70 px-3 py-2 text-sm text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60";

const labelClass = "mb-1.5 block text-xs font-medium text-app-muted";

const defaultTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const timeZoneOptions =
  typeof Intl.supportedValuesOf === "function"
    ? Intl.supportedValuesOf("timeZone")
    : [defaultTimeZone];
const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Contract", "Internship", "Freelance"];
const WORK_MODES = ["Remote", "Hybrid", "On-site"];
const PLATFORMS = [
  "LinkedIn",
  "Naukri",
  "Indeed",
  "Glassdoor",
  "Foundit",
  "Monster",
  "Company Website",
  "Other",
];
const STATUSES = [
  "Saved",
  "Applied",
  "Screening",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
];

function getInitialFields(searchParams) {
  const paramPlatform = searchParams.get("platform") || "";
  const paramEmployment = searchParams.get("employmentType") || "";
  const paramWorkMode = searchParams.get("workMode") || "";

  return {
    originalUrl: searchParams.get("url") || "",
    company: searchParams.get("company") || "",
    title: searchParams.get("title") || "",
    platform: PLATFORMS.includes(paramPlatform) ? paramPlatform : "",
    status: "Saved",
    location: searchParams.get("location") || "",
    employmentType: EMPLOYMENT_TYPES.includes(paramEmployment) ? paramEmployment : "",
    workMode: WORK_MODES.includes(paramWorkMode) ? paramWorkMode : "",
    salary: searchParams.get("salary") || "",
    savedDate: "",
    appliedDate: "",
    interviewAt: "",
    interviewTimeZone: defaultTimeZone,
    followUpDate: "",
    notes: "",
  };
}

function NewApplicationPage() {
  const [searchParams] = useSearchParams();
  const [fields, setFields] = useState(() => getInitialFields(searchParams));
  const [showMoreDetails, setShowMoreDetails] = useState(() =>
    Boolean(
      searchParams.get("location") ||
        searchParams.get("salary") ||
        searchParams.get("employmentType") ||
        searchParams.get("workMode"),
    ),
  );
  const [showDates, setShowDates] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractMessage, setExtractMessage] = useState(null);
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

  function handleFieldChange(event) {
    const { name, value } = event.target;
    setFields((current) => ({ ...current, [name]: value }));
  }

  async function handleExtractFromUrl() {
    const targetUrl = fields.originalUrl.trim();
    if (!targetUrl) {
      setExtractMessage({
        type: "error",
        text: "Paste a job URL first.",
      });
      return;
    }

    setExtractMessage(null);
    setIsExtracting(true);

    try {
      const response = await api.post("/api/applications/extract", {
        url: targetUrl,
      });

      const { platform, blocked, extracted = {} } = response.data;
      const filledKeys = Object.keys(extracted).filter((key) => extracted[key]);

      setFields((current) => ({
        ...current,
        platform: PLATFORMS.includes(platform) ? platform : current.platform,
        company: extracted.company || current.company,
        title: extracted.title || current.title,
        location: extracted.location || current.location,
        employmentType: EMPLOYMENT_TYPES.includes(extracted.employmentType)
          ? extracted.employmentType
          : current.employmentType,
        workMode: WORK_MODES.includes(extracted.workMode)
          ? extracted.workMode
          : current.workMode,
        salary: extracted.salary || current.salary,
      }));

      if (
        extracted.location ||
        extracted.salary ||
        extracted.employmentType ||
        extracted.workMode
      ) {
        setShowMoreDetails(true);
      }

      if (blocked) {
        setExtractMessage({
          type: "info",
          text: `Site blocked automated preview — platform set to ${platform}.`,
        });
      } else if (filledKeys.length > 0) {
        setExtractMessage({
          type: "success",
          text: `Extracted ${filledKeys.length} ${filledKeys.length === 1 ? "field" : "fields"} (${platform}).`,
        });
      } else {
        setExtractMessage({
          type: "info",
          text: `No structured job details found — platform set to ${platform}.`,
        });
      }
    } catch (requestError) {
      setExtractMessage({
        type: "error",
        text:
          requestError.response?.data?.details?.[0]?.message ||
          requestError.response?.data?.error ||
          "Could not read that URL.",
      });
    } finally {
      setIsExtracting(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFeedback(null);
    setIsSaving(true);

    const applicationData = { ...fields };
    if (selectedResumeId) {
      applicationData.resumeId = selectedResumeId;
    }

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

      setFields({
        originalUrl: "",
        company: "",
        title: "",
        platform: "",
        status: "Saved",
        location: "",
        employmentType: "",
        workMode: "",
        salary: "",
        savedDate: "",
        appliedDate: "",
        interviewAt: "",
        interviewTimeZone: defaultTimeZone,
        followUpDate: "",
        notes: "",
      });
      setSelectedResumeId("");
      setExtractMessage(null);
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
      className="w-full max-w-2xl"
      aria-labelledby="new-application-title"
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
          id="new-application-title"
          className="text-xl font-semibold tracking-tight"
        >
          New application
        </h1>
      </header>

      <form
        className="glass-panel mt-6 space-y-5 rounded-xl border border-app-border p-5 sm:p-6"
        onSubmit={handleSubmit}
      >
        <div>
          <label className={labelClass} htmlFor="originalUrl">
            Job URL <span className="font-normal">(optional)</span>
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              className={inputClass}
              id="originalUrl"
              name="originalUrl"
              type="url"
              placeholder="https://jobs.lever.co/company/role"
              value={fields.originalUrl}
              onChange={handleFieldChange}
              disabled={isSaving || isExtracting}
            />
            <button
              type="button"
              onClick={handleExtractFromUrl}
              disabled={isSaving || isExtracting || !fields.originalUrl.trim()}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-app-border bg-app-surface-subtle px-3.5 text-xs font-medium text-app-text transition-colors hover:bg-app-border/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isExtracting ? (
                <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles size={14} className="text-app-brand" aria-hidden="true" />
              )}
              {isExtracting ? "Extracting…" : "Autofill"}
            </button>
          </div>
          {extractMessage && (
            <p
              className={`mt-1.5 text-xs ${
                extractMessage.type === "error"
                  ? "text-red-600 dark:text-red-400"
                  : extractMessage.type === "success"
                    ? "text-app-brand"
                    : "text-app-muted"
              }`}
              role={extractMessage.type === "error" ? "alert" : "status"}
            >
              {extractMessage.text}
            </p>
          )}
        </div>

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
              value={fields.company}
              onChange={handleFieldChange}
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
              value={fields.title}
              onChange={handleFieldChange}
              disabled={isSaving}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="platform">
              Platform
            </label>
            <select
              className={inputClass}
              id="platform"
              name="platform"
              value={fields.platform}
              onChange={handleFieldChange}
              required
              disabled={isSaving}
            >
              <option value="" disabled>
                Choose a platform
              </option>
              {PLATFORMS.map((platform) => (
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
              value={fields.status}
              onChange={handleFieldChange}
              required
              disabled={isSaving}
            >
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="notes">
            Notes <span className="font-normal">(optional)</span>
          </label>
          <textarea
            className={inputClass}
            id="notes"
            name="notes"
            rows="2"
            value={fields.notes}
            onChange={handleFieldChange}
            disabled={isSaving}
          />
        </div>

        <div className="space-y-2 border-t border-app-border pt-4">
          <button
            type="button"
            onClick={() => setShowMoreDetails((open) => !open)}
            aria-expanded={showMoreDetails}
            className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-xs font-medium text-app-muted transition-colors hover:bg-app-surface-subtle hover:text-app-text"
          >
            <span>Role details &amp; resume</span>
            <ChevronDown
              size={14}
              className={`transition-transform ${showMoreDetails ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>

          {showMoreDetails && (
            <div className="grid gap-4 pt-2 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="location">
                  Location
                </label>
                <input
                  className={inputClass}
                  id="location"
                  name="location"
                  type="text"
                  autoComplete="address-level2"
                  value={fields.location}
                  onChange={handleFieldChange}
                  disabled={isSaving}
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="salary">
                  Salary
                </label>
                <input
                  className={inputClass}
                  id="salary"
                  name="salary"
                  type="text"
                  placeholder="e.g. 12 LPA or $100k"
                  value={fields.salary}
                  onChange={handleFieldChange}
                  disabled={isSaving}
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="employmentType">
                  Employment type
                </label>
                <select
                  className={inputClass}
                  id="employmentType"
                  name="employmentType"
                  value={fields.employmentType}
                  onChange={handleFieldChange}
                  disabled={isSaving}
                >
                  <option value="">Not specified</option>
                  {EMPLOYMENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass} htmlFor="workMode">
                  Work mode
                </label>
                <select
                  className={inputClass}
                  id="workMode"
                  name="workMode"
                  value={fields.workMode}
                  onChange={handleFieldChange}
                  disabled={isSaving}
                >
                  <option value="">Not specified</option>
                  {WORK_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass} htmlFor="resumeId">
                  Resume submitted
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
                {resumeLoadError && (
                  <p className="mt-1.5 text-xs text-app-muted">{resumeLoadError}</p>
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowDates((open) => !open)}
            aria-expanded={showDates}
            className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-xs font-medium text-app-muted transition-colors hover:bg-app-surface-subtle hover:text-app-text"
          >
            <span>Dates &amp; interview</span>
            <ChevronDown
              size={14}
              className={`transition-transform ${showDates ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>

          {showDates && (
            <div className="grid gap-4 pt-2 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="savedDate">
                  Date saved
                </label>
                <input
                  className={inputClass}
                  id="savedDate"
                  name="savedDate"
                  type="date"
                  value={fields.savedDate}
                  onChange={handleFieldChange}
                  disabled={isSaving}
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="appliedDate">
                  Date applied
                </label>
                <input
                  className={inputClass}
                  id="appliedDate"
                  name="appliedDate"
                  type="date"
                  value={fields.appliedDate}
                  onChange={handleFieldChange}
                  disabled={isSaving}
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="interviewAt">
                  Interview date &amp; time
                </label>
                <input
                  className={inputClass}
                  id="interviewAt"
                  name="interviewAt"
                  type="datetime-local"
                  value={fields.interviewAt}
                  onChange={handleFieldChange}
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
                  value={fields.interviewTimeZone}
                  onChange={handleFieldChange}
                  placeholder="Asia/Kolkata"
                  disabled={isSaving}
                />
                <datalist id="timezone-options">
                  {timeZoneOptions.map((tz) => (
                    <option key={tz} value={tz} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className={labelClass} htmlFor="followUpDate">
                  Follow-up date
                </label>
                <input
                  className={inputClass}
                  id="followUpDate"
                  name="followUpDate"
                  type="date"
                  value={fields.followUpDate}
                  onChange={handleFieldChange}
                  disabled={isSaving}
                />
              </div>
            </div>
          )}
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
