import { useEffect, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  BriefcaseBusiness,
  Download,
  ExternalLink,
  FileText,
  Globe,
  MapPin,
  Pencil,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router";
import api from "../api/axiosInstance";
import { sessionRestored } from "../features/auth/authSlice";

const inputClass =
  "w-full rounded-lg border border-app-border bg-app-background px-3 py-2 text-sm text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60";

const profileFields = [
  { key: "address", label: "Address", icon: MapPin, type: "textarea" },
  { key: "portfolioUrl", label: "Portfolio", icon: Globe, type: "url" },
  { key: "linkedinUrl", label: "LinkedIn", icon: BriefcaseBusiness, type: "url" },
  { key: "githubUrl", label: "GitHub", icon: Code2, type: "url" },
  { key: "leetcodeUrl", label: "LeetCode", icon: Code2, type: "url" },
];

function getInitials(name, email) {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function ProfilePage() {
  const { user, status, error } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const [draft, setDraft] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [resumes, setResumes] = useState([]);
  const [resumeRole, setResumeRole] = useState("");
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeError, setResumeError] = useState("");
  const [resumeFeedback, setResumeFeedback] = useState("");
  const [isLoadingResumes, setIsLoadingResumes] = useState(true);
  const [isUploadingResume, setIsUploadingResume] = useState(false);
  const [resumeActionId, setResumeActionId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    api
      .get("/api/resumes", { signal: controller.signal })
      .then((response) => setResumes(response.data.resumes))
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setResumeError(
            requestError.response?.data?.error || "Unable to load your resumes.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingResumes(false);
      });

    return () => controller.abort();
  }, [user?.id]);

  async function handleResumeUpload(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!resumeFile) {
      setResumeError("Choose a PDF or DOCX resume to upload.");
      return;
    }

    setResumeError("");
    setResumeFeedback("");
    setIsUploadingResume(true);
    const formData = new FormData();
    formData.append("roleTitle", resumeRole);
    formData.append("resume", resumeFile);

    try {
      const response = await api.post("/api/resumes", formData);
      setResumes((current) => [response.data.resume, ...current]);
      setResumeRole("");
      setResumeFile(null);
      form.reset();
      setResumeFeedback("Resume saved.");
    } catch (requestError) {
      setResumeError(
        requestError.response?.data?.error || "Unable to save this resume.",
      );
    } finally {
      setIsUploadingResume(false);
    }
  }

  async function handleResumeDownload(resume) {
    setResumeError("");
    setResumeActionId(resume.id);
    try {
      const response = await api.get(`/api/resumes/${resume.id}/download`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = resume.originalName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setResumeError(
        requestError.response?.data?.error || "Unable to download this resume.",
      );
    } finally {
      setResumeActionId(null);
    }
  }

  async function handleResumeDelete(resume) {
    if (!window.confirm(`Delete the resume for ${resume.roleTitle}?`)) return;

    setResumeError("");
    setResumeFeedback("");
    setResumeActionId(resume.id);
    try {
      await api.delete(`/api/resumes/${resume.id}`);
      setResumes((current) => current.filter((item) => item.id !== resume.id));
      setResumeFeedback("Resume deleted.");
    } catch (requestError) {
      setResumeError(
        requestError.response?.data?.error || "Unable to delete this resume.",
      );
    } finally {
      setResumeActionId(null);
    }
  }

  function valueFor(key) {
    return draft?.[key] ?? user?.[key] ?? "";
  }

  function handleFieldChange(event) {
    const { name, value } = event.target;
    setDraft((current) => ({
      name: current?.name ?? user?.name ?? "",
      address: current?.address ?? user?.address ?? "",
      portfolioUrl: current?.portfolioUrl ?? user?.portfolioUrl ?? "",
      linkedinUrl: current?.linkedinUrl ?? user?.linkedinUrl ?? "",
      githubUrl: current?.githubUrl ?? user?.githubUrl ?? "",
      leetcodeUrl: current?.leetcodeUrl ?? user?.leetcodeUrl ?? "",
      [name]: value,
    }));
    setFeedback("");
  }

  function startEditing() {
    setDraft({
      name: user.name ?? "",
      address: user.address ?? "",
      portfolioUrl: user.portfolioUrl ?? "",
      linkedinUrl: user.linkedinUrl ?? "",
      githubUrl: user.githubUrl ?? "",
      leetcodeUrl: user.leetcodeUrl ?? "",
    });
    setIsEditing(true);
    setSaveError("");
    setFeedback("");
  }

  function cancelEditing() {
    setDraft(null);
    setIsEditing(false);
    setSaveError("");
    setFeedback("");
  }

  async function handleCopy(key, value) {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setSaveError("");
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? "" : current));
      }, 1500);
    } catch {
      setSaveError("Could not copy to clipboard.");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    setSaveError("");
    setFeedback("");

    const profile = {
      name: valueFor("name").trim(),
      address: valueFor("address").trim(),
      portfolioUrl: valueFor("portfolioUrl").trim(),
      linkedinUrl: valueFor("linkedinUrl").trim(),
      githubUrl: valueFor("githubUrl").trim(),
      leetcodeUrl: valueFor("leetcodeUrl").trim(),
    };

    try {
      const response = await api.patch("/api/auth/profile", profile);
      dispatch(sessionRestored(response.data.user));
      setDraft(response.data.user);
      setIsEditing(false);
      setFeedback("Profile saved.");
    } catch (requestError) {
      setSaveError(
        requestError.response?.data?.error ||
          "Unable to save your profile. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (status === "checking") {
    return (
      <section className="w-full max-w-3xl" aria-live="polite" aria-busy="true">
        <p className="text-sm text-app-muted">Checking your sign-in status…</p>
      </section>
    );
  }

  if (status === "error") {
    return (
      <section className="w-full max-w-3xl">
        <h1 className="text-xl font-semibold tracking-tight">Profile unavailable</h1>
        <p className="mt-2 text-sm text-app-muted">
          {error || "We couldn’t check your sign-in status. Please try again."}
        </p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="w-full max-w-3xl">
        <h1 className="text-xl font-semibold tracking-tight">Sign in to view your profile</h1>
        <Link
          to="/login"
          className="mt-4 inline-flex h-9 items-center rounded-lg bg-app-accent px-4 text-sm font-medium text-app-accent-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
        >
          Go to log in
        </Link>
      </section>
    );
  }

  return (
    <section className="w-full max-w-3xl space-y-6" aria-labelledby="profile-title">
      <header className="border-b border-app-border pb-4">
        <h1 id="profile-title" className="text-xl font-semibold tracking-tight">
          Profile
        </h1>
      </header>

      {/* Identity & Details Card */}
      <section className="glass-panel rounded-xl border border-app-border p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-app-border pb-5">
          <div className="flex min-w-0 items-center gap-3.5">
            <span
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-app-accent font-mono text-sm font-semibold text-app-accent-fg"
              aria-hidden="true"
            >
              {getInitials(user.name, user.email)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold">
                {user.name || "Add your name"}
              </p>
              <div className="flex items-center gap-1.5">
                <p className="truncate text-xs text-app-muted">{user.email}</p>
                <button
                  type="button"
                  onClick={() => handleCopy("email", user.email)}
                  aria-label="Copy email address"
                  title="Copy email"
                  className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-app-muted transition-colors hover:bg-app-surface-subtle hover:text-app-text"
                >
                  {copiedKey === "email" ? (
                    <Check size={12} className="text-app-brand" aria-hidden="true" />
                  ) : (
                    <Copy size={12} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {!isEditing && (
            <button
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-app-border px-3 text-xs font-medium transition-colors hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
              type="button"
              onClick={startEditing}
            >
              <Pencil size={13} aria-hidden="true" /> Edit
            </button>
          )}
        </div>

        {isEditing ? (
          <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-app-muted" htmlFor="name">
                  Name
                </label>
                <input
                  className={inputClass}
                  id="name"
                  name="name"
                  autoComplete="name"
                  maxLength={80}
                  value={valueFor("name")}
                  onChange={handleFieldChange}
                  disabled={isSaving}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-app-muted" htmlFor="portfolioUrl">
                  Portfolio
                </label>
                <input
                  className={inputClass}
                  id="portfolioUrl"
                  name="portfolioUrl"
                  type="url"
                  maxLength={2048}
                  value={valueFor("portfolioUrl")}
                  onChange={handleFieldChange}
                  disabled={isSaving}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-app-muted" htmlFor="linkedinUrl">
                  LinkedIn
                </label>
                <input
                  className={inputClass}
                  id="linkedinUrl"
                  name="linkedinUrl"
                  type="url"
                  maxLength={2048}
                  value={valueFor("linkedinUrl")}
                  onChange={handleFieldChange}
                  disabled={isSaving}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-app-muted" htmlFor="githubUrl">
                  GitHub
                </label>
                <input
                  className={inputClass}
                  id="githubUrl"
                  name="githubUrl"
                  type="url"
                  maxLength={2048}
                  value={valueFor("githubUrl")}
                  onChange={handleFieldChange}
                  disabled={isSaving}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-app-muted" htmlFor="leetcodeUrl">
                  LeetCode
                </label>
                <input
                  className={inputClass}
                  id="leetcodeUrl"
                  name="leetcodeUrl"
                  type="url"
                  maxLength={2048}
                  value={valueFor("leetcodeUrl")}
                  onChange={handleFieldChange}
                  disabled={isSaving}
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-app-muted" htmlFor="address">
                Address
              </label>
              <textarea
                className={inputClass}
                id="address"
                name="address"
                rows={2}
                maxLength={500}
                value={valueFor("address")}
                onChange={handleFieldChange}
                disabled={isSaving}
              />
            </div>

            {saveError && (
              <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                {saveError}
              </p>
            )}

            <div className="flex flex-wrap gap-2.5 border-t border-app-border pt-4">
              <button
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-app-accent px-4 text-sm font-medium text-app-accent-fg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:cursor-wait disabled:opacity-70"
                type="submit"
                disabled={isSaving}
              >
                {isSaving ? "Saving…" : "Save changes"}
              </button>
              <button
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-app-border px-3.5 text-sm font-medium hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
                type="button"
                onClick={cancelEditing}
                disabled={isSaving}
              >
                <X size={14} aria-hidden="true" /> Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            {feedback && (
              <div className="mt-4 flex items-center gap-2 text-xs text-app-brand" role="status" aria-live="polite">
                <Check size={14} aria-hidden="true" />
                <span className="font-medium">{feedback}</span>
              </div>
            )}

            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              {profileFields.map(({ key, label, icon: Icon, type }) => {
                const val = user[key];
                return (
                  <div
                    key={key}
                    className={`flex items-center justify-between gap-3 rounded-lg border border-app-border bg-app-background/60 px-3.5 py-2.5 ${
                      key === "address" ? "sm:col-span-2" : ""
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Icon size={14} className="shrink-0 text-app-muted" aria-hidden="true" />
                      <div className="min-w-0">
                        <dt className="text-[11px] font-medium text-app-muted">{label}</dt>
                        <dd className="truncate text-sm">
                          {val ? (
                            type === "url" ? (
                              <a
                                href={val}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-app-text hover:text-app-brand hover:underline"
                              >
                                <span className="truncate">{val.replace(/^https?:\/\//, "")}</span>
                                <ExternalLink size={11} className="shrink-0 opacity-60" aria-hidden="true" />
                              </a>
                            ) : (
                              <span className="text-app-text">{val}</span>
                            )
                          ) : (
                            <span className="text-app-muted/60">—</span>
                          )}
                        </dd>
                      </div>
                    </div>

                    {val && (
                      <button
                        type="button"
                        onClick={() => handleCopy(key, val)}
                        aria-label={`Copy ${label}`}
                        title={`Copy ${label}`}
                        className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-app-border bg-app-surface text-app-muted transition-colors hover:bg-app-surface-subtle hover:text-app-text"
                      >
                        {copiedKey === key ? (
                          <Check size={13} className="text-app-brand" aria-hidden="true" />
                        ) : (
                          <Copy size={13} aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </dl>
          </>
        )}
      </section>

      {/* Resumes Card */}
      <section className="glass-panel rounded-xl border border-app-border p-5 sm:p-6" aria-labelledby="resumes-title">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="resumes-title" className="text-base font-semibold">Resumes</h2>
          <p className="font-mono text-xs text-app-muted">{resumes.length} / 3</p>
        </div>

        {resumes.length < 3 && (
          <form className="mt-4 grid gap-3 rounded-lg border border-app-border bg-app-background/60 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end" onSubmit={handleResumeUpload}>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-app-muted" htmlFor="resume-role">
                Role label
              </label>
              <input
                className="h-9 w-full rounded-lg border border-app-border bg-app-surface px-3 text-sm text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60"
                id="resume-role"
                value={resumeRole}
                onChange={(event) => setResumeRole(event.target.value)}
                maxLength={100}
                placeholder="e.g. Frontend"
                required
                disabled={isUploadingResume}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-app-muted" htmlFor="resume-file">
                PDF or DOCX (max 5 MB)
              </label>
              <input
                className="block h-9 w-full rounded-lg border border-app-border bg-app-surface px-2.5 py-1.5 text-xs text-app-text file:mr-2.5 file:cursor-pointer file:rounded file:border-0 file:bg-app-surface-subtle file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60"
                id="resume-file"
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(event) => setResumeFile(event.target.files?.[0] ?? null)}
                required
                disabled={isUploadingResume}
              />
            </div>
            <button
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-app-accent px-4 text-sm font-medium text-app-accent-fg hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:cursor-wait disabled:opacity-60"
              type="submit"
              disabled={isUploadingResume}
            >
              <Upload size={14} aria-hidden="true" /> {isUploadingResume ? "Uploading…" : "Upload"}
            </button>
          </form>
        )}

        {resumeError && <p className="mt-4 text-sm text-red-600 dark:text-red-400" role="alert">{resumeError}</p>}
        {resumeFeedback && <p className="mt-4 text-xs font-medium text-app-brand" role="status" aria-live="polite">{resumeFeedback}</p>}

        {isLoadingResumes ? (
          <p className="mt-4 text-sm text-app-muted" role="status">Loading resumes…</p>
        ) : resumes.length === 0 ? (
          <p className="mt-4 text-xs text-app-muted">No resumes saved yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-app-border">
            {resumes.map((resume) => (
              <li className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between" key={resume.id}>
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-app-surface-subtle text-app-muted">
                    <FileText size={15} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-medium">{resume.roleTitle}</h3>
                    <p className="truncate font-mono text-[11px] text-app-muted">
                      {resume.originalName} · {(resume.fileSize / (1024 * 1024)).toFixed(1)} MB
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-app-border px-2.5 text-xs font-medium hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60"
                    type="button"
                    onClick={() => handleResumeDownload(resume)}
                    disabled={resumeActionId !== null}
                  >
                    <Download size={13} aria-hidden="true" /> Download
                  </button>
                  <button
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-red-600 hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-60 dark:text-red-400"
                    type="button"
                    onClick={() => handleResumeDelete(resume)}
                    disabled={resumeActionId !== null}
                  >
                    <Trash2 size={13} aria-hidden="true" /> Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}

export default ProfilePage;
