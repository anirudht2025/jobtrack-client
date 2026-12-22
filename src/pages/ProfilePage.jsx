import { useEffect, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  BriefcaseBusiness,
  Download,
  FileText,
  Globe,
  Mail,
  MapPin,
  Pencil,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router";
import api from "../api/axiosInstance";
import { sessionRestored } from "../features/auth/authSlice";

const inputClass =
  "min-w-0 flex-1 rounded-lg border border-app-border bg-app-background px-3 py-2 text-sm text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60";

const profileFields = [
  { key: "address", label: "Address", icon: MapPin, type: "textarea" },
  { key: "portfolioUrl", label: "Portfolio / website", icon: Globe, type: "url" },
  { key: "linkedinUrl", label: "LinkedIn", icon: BriefcaseBusiness, type: "url" },
  { key: "githubUrl", label: "GitHub", icon: Code2, type: "url" },
  { key: "leetcodeUrl", label: "LeetCode", icon: Code2, type: "url" },
  { key: "otherProfileUrl", label: "Other profile link", icon: Globe, type: "url" },
];

function ProfilePage() {
  const { user, status, error } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const [draft, setDraft] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [feedback, setFeedback] = useState("");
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
      otherProfileUrl: current?.otherProfileUrl ?? user?.otherProfileUrl ?? "",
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
      otherProfileUrl: user.otherProfileUrl ?? "",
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

  async function handleCopy(value, label) {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(value);
      setFeedback(`${label} copied.`);
      setSaveError("");
    } catch {
      setSaveError("Could not copy to clipboard. Please copy the text manually.");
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
      otherProfileUrl: valueFor("otherProfileUrl").trim(),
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
      <section className="w-full max-w-2xl" aria-live="polite" aria-busy="true">
        <p className="text-sm text-app-muted">Checking your sign-in status…</p>
      </section>
    );
  }

  if (status === "error") {
    return (
      <section className="w-full max-w-2xl">
        <h1 className="text-xl font-semibold tracking-tight">Profile unavailable</h1>
        <p className="mt-2 text-sm text-app-muted">
          {error || "We couldn’t check your sign-in status. Please try again."}
        </p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="w-full max-w-2xl">
        <h1 className="text-xl font-semibold tracking-tight">Sign in to view your profile</h1>
        <p className="mt-2 text-sm text-app-muted">
          Your profile information is available after you log in.
        </p>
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
    <section className="w-full max-w-3xl" aria-labelledby="profile-title">
      <header className="border-b border-app-border pb-5">
        <h1 id="profile-title" className="text-2xl font-semibold tracking-tight">
          Profile
        </h1>
        <p className="mt-1 text-sm text-app-muted">
          Keep your contact details, professional links, and resumes ready when applying.
        </p>
      </header>

      <form className="mt-6 rounded-xl border border-app-border bg-app-surface p-5 sm:p-6" onSubmit={handleSubmit}>
        <section aria-labelledby="contact-links-title">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-app-border pb-4">
            <h2 id="contact-links-title" className="text-base font-semibold">
              Contact and professional links
            </h2>
            {!isEditing && (
              <button
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-app-border px-3 text-xs font-medium transition-colors hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
                type="button"
                onClick={startEditing}
              >
                <Pencil size={13} aria-hidden="true" /> Edit profile
              </button>
            )}
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-app-muted" htmlFor="name">
                <UserRound size={14} aria-hidden="true" /> Name
              </label>
              <div className="flex gap-2">
                <input
                  className={inputClass}
                  id="name"
                  name="name"
                  autoComplete="name"
                  maxLength={80}
                  value={valueFor("name")}
                  onChange={handleFieldChange}
                  disabled={!isEditing || isSaving}
                />
                <button
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-app-border px-3 text-xs font-medium hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:cursor-not-allowed disabled:opacity-50"
                  type="button"
                  onClick={() => handleCopy(valueFor("name"), "Name")}
                  disabled={!valueFor("name")}
                  aria-label="Copy name"
                  title="Copy name"
                >
                  <Copy size={13} aria-hidden="true" /> Copy
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-app-muted" htmlFor="account-email">
                <Mail size={14} aria-hidden="true" /> Email address
              </label>
              <div className="flex gap-2">
                <input className={inputClass} id="account-email" value={user.email} readOnly disabled />
                <button
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-app-border px-3 text-xs font-medium hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
                  type="button"
                  onClick={() => handleCopy(user.email, "Email")}
                  aria-label="Copy email address"
                  title="Copy email address"
                >
                  <Copy size={13} aria-hidden="true" /> Copy
                </button>
              </div>
              <p className="mt-1 text-xs text-app-muted">Account email is used to sign in and is read-only here.</p>
            </div>

            {profileFields.map(({ key, label, icon: Icon, type }) => (
              <div key={key}>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-app-muted" htmlFor={key}>
                  <Icon size={14} aria-hidden="true" /> {label}
                </label>
                <div className="flex gap-2">
                  {type === "textarea" ? (
                    <textarea
                      className={inputClass}
                      id={key}
                      name={key}
                      rows={2}
                      maxLength={500}
                      value={valueFor(key)}
                      onChange={handleFieldChange}
                      disabled={!isEditing || isSaving}
                    />
                  ) : (
                    <input
                      className={inputClass}
                      id={key}
                      name={key}
                      type={type}
                      maxLength={2048}
                      value={valueFor(key)}
                      onChange={handleFieldChange}
                      disabled={!isEditing || isSaving}
                    />
                  )}
                  <button
                    className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-app-border px-3 text-xs font-medium hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:cursor-not-allowed disabled:opacity-50"
                    type="button"
                    onClick={() => handleCopy(valueFor(key), label)}
                    disabled={!valueFor(key)}
                    aria-label={`Copy ${label}`}
                    title={`Copy ${label}`}
                  >
                    <Copy size={13} aria-hidden="true" /> Copy
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {saveError && <p className="mt-4 text-sm text-red-600 dark:text-red-400" role="alert">{saveError}</p>}
        {feedback && (
          <div className="mt-4 flex items-center gap-2 text-sm text-app-brand" role="status" aria-live="polite">
            <Check size={15} aria-hidden="true" />
            <span className="font-medium">{feedback}</span>
          </div>
        )}

        {isEditing && (
          <div className="mt-5 flex flex-wrap gap-2.5 border-t border-app-border pt-4">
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
        )}
      </form>

      <section className="mt-6 rounded-xl border border-app-border bg-app-surface p-5 sm:p-6" aria-labelledby="resumes-title">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 id="resumes-title" className="text-base font-semibold">Saved resumes</h2>
            <p className="mt-0.5 text-xs text-app-muted">Keep up to three role-specific PDF or DOCX resumes ready to download.</p>
          </div>
          <p className="font-mono text-xs text-app-muted">{resumes.length} / 3 saved</p>
        </div>

        {resumes.length < 3 && (
          <form className="mt-5 space-y-4 rounded-lg border border-app-border bg-app-background p-4" onSubmit={handleResumeUpload}>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-app-muted" htmlFor="resume-role">Role / resume label</label>
              <input className="h-9 w-full rounded-lg border border-app-border bg-app-surface px-3 text-sm text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60" id="resume-role" value={resumeRole} onChange={(event) => setResumeRole(event.target.value)} maxLength={100} placeholder="e.g. Frontend Developer" required disabled={isUploadingResume} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-app-muted" htmlFor="resume-file">Resume file</label>
              <input className="block w-full rounded-lg border border-app-border bg-app-surface px-3 py-2 text-xs text-app-text file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-app-accent file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-app-accent-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60" id="resume-file" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => setResumeFile(event.target.files?.[0] ?? null)} required disabled={isUploadingResume} />
              <p className="mt-1.5 text-xs text-app-muted">PDF or DOCX · up to 5 MB</p>
            </div>
            <button className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-app-accent px-4 text-sm font-medium text-app-accent-fg hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:cursor-wait disabled:opacity-60" type="submit" disabled={isUploadingResume}>
              <Upload size={14} aria-hidden="true" /> {isUploadingResume ? "Uploading…" : "Save resume"}
            </button>
          </form>
        )}

        {resumeError && <p className="mt-4 text-sm text-red-600 dark:text-red-400" role="alert">{resumeError}</p>}
        {resumeFeedback && <p className="mt-4 text-sm font-medium text-app-brand" role="status" aria-live="polite">{resumeFeedback}</p>}
        {isLoadingResumes ? (
          <p className="mt-5 text-sm text-app-muted" role="status">Loading saved resumes…</p>
        ) : resumes.length === 0 ? (
          <p className="mt-5 rounded-lg border border-dashed border-app-border px-4 py-6 text-center text-sm text-app-muted">Your saved resumes will appear here.</p>
        ) : (
          <ul className="mt-5 divide-y divide-app-border">
            {resumes.map((resume) => (
              <li className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between" key={resume.id}>
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-app-surface-subtle text-app-muted">
                    <FileText size={16} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-medium">{resume.roleTitle}</h3>
                    <p className="truncate text-xs text-app-muted">{resume.originalName} · {(resume.fileSize / (1024 * 1024)).toFixed(1)} MB</p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-app-border px-2.5 text-xs font-medium hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60" type="button" onClick={() => handleResumeDownload(resume)} disabled={resumeActionId !== null}>
                    <Download size={13} aria-hidden="true" /> Download
                  </button>
                  <button className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-red-600 hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-60 dark:text-red-400" type="button" onClick={() => handleResumeDelete(resume)} disabled={resumeActionId !== null}>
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
