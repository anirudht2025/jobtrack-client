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
  "min-w-0 flex-1 rounded-xl border border-app-muted/30 bg-app-surface px-4 py-3 text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:opacity-60";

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
      <section className="my-auto w-full max-w-2xl py-20" aria-live="polite" aria-busy="true">
        <p className="text-app-muted">Checking your sign-in status…</p>
      </section>
    );
  }

  if (status === "error") {
    return (
      <section className="my-auto w-full max-w-2xl py-20">
        <h1 className="text-3xl font-semibold tracking-tight">Profile unavailable</h1>
        <p className="mt-4 leading-7 text-app-muted">
          {error || "We couldn’t check your sign-in status. Please try again."}
        </p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="my-auto w-full max-w-2xl py-20">
        <h1 className="text-3xl font-semibold tracking-tight">Sign in to view your profile</h1>
        <p className="mt-4 leading-7 text-app-muted">
          Your profile information is available after you log in.
        </p>
        <Link
          to="/login"
          className="mt-6 inline-flex rounded-full bg-lime-green px-6 py-3 text-sm font-semibold text-midnight-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
        >
          Go to log in
        </Link>
      </section>
    );
  }

  return (
    <section className="my-auto w-full max-w-3xl py-16" aria-labelledby="profile-title">
      <p className="mb-3 text-sm font-medium uppercase tracking-[0.16em] text-app-muted">
        Account
      </p>
      <h1 id="profile-title" className="text-4xl font-semibold tracking-tight sm:text-5xl">
        Your profile
      </h1>
      <p className="mt-4 leading-7 text-app-muted">
        Keep your contact details and professional links ready to copy when applying.
      </p>

      <form className="mt-8 space-y-8" onSubmit={handleSubmit}>
        <section aria-labelledby="contact-links-title">
          <h2 id="contact-links-title" className="mb-5 text-2xl font-semibold">
            Contact and professional links
          </h2>

          <div className="space-y-5">
            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium" htmlFor="name">
                <UserRound size={16} aria-hidden="true" /> Name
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
                  className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-app-muted/30 px-4 py-3 text-sm font-medium hover:bg-app-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:cursor-not-allowed disabled:opacity-50"
                  type="button"
                  onClick={() => handleCopy(valueFor("name"), "Name")}
                  disabled={!valueFor("name")}
                  aria-label="Copy name"
                  title="Copy name"
                >
                  <Copy size={16} aria-hidden="true" /> Copy
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium" htmlFor="account-email">
                <Mail size={16} aria-hidden="true" /> Email address
              </label>
              <div className="flex gap-2">
                <input className={inputClass} id="account-email" value={user.email} readOnly disabled />
                <button
                  className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-app-muted/30 px-4 py-3 text-sm font-medium hover:bg-app-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
                  type="button"
                  onClick={() => handleCopy(user.email, "Email")}
                  aria-label="Copy email address"
                  title="Copy email address"
                >
                  <Copy size={16} aria-hidden="true" /> Copy
                </button>
              </div>
              <p className="mt-1 text-xs text-app-muted">Account email is used to sign in and is read-only here.</p>
            </div>

            {profileFields.map(({ key, label, icon: Icon, type }) => (
              <div key={key}>
                <label className="mb-2 flex items-center gap-2 text-sm font-medium" htmlFor={key}>
                  <Icon size={16} aria-hidden="true" /> {label}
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
                    className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-app-muted/30 px-4 py-3 text-sm font-medium hover:bg-app-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:cursor-not-allowed disabled:opacity-50"
                    type="button"
                    onClick={() => handleCopy(valueFor(key), label)}
                    disabled={!valueFor(key)}
                    aria-label={`Copy ${label}`}
                    title={`Copy ${label}`}
                  >
                    <Copy size={16} aria-hidden="true" /> Copy
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {saveError && <p className="text-sm text-red-700 dark:text-red-300" role="alert">{saveError}</p>}
        {feedback && (
          <div className="flex items-center gap-3" role="status" aria-live="polite">
            <span className="flex size-9 items-center justify-center rounded-full bg-lime-green text-midnight-black motion-safe:animate-pulse motion-reduce:animate-none">
              <Check size={18} strokeWidth={3} aria-hidden="true" />
            </span>
            <span className="text-sm font-medium">{feedback}</span>
          </div>
        )}

        {isEditing ? (
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              className="inline-flex cursor-pointer items-center justify-center rounded-full bg-lime-green px-6 py-3 text-sm font-semibold text-midnight-black transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:cursor-wait disabled:opacity-70"
              type="submit"
              disabled={isSaving}
            >
              {isSaving ? "Saving profile…" : "Save changes"}
            </button>
            <button
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-app-muted/30 px-6 py-3 text-sm font-semibold hover:bg-app-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
              type="button"
              onClick={cancelEditing}
              disabled={isSaving}
            >
              <X size={16} aria-hidden="true" /> Cancel
            </button>
          </div>
        ) : (
          <button
            className="mt-4 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-lime-green px-6 py-3 text-sm font-semibold text-midnight-black transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
            type="button"
            onClick={startEditing}
          >
            <Pencil size={16} aria-hidden="true" /> Edit profile
          </button>
        )}
      </form>

      <section className="mt-12 border-t border-app-muted/20 pt-8" aria-labelledby="resumes-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-2 text-sm font-medium uppercase tracking-[0.16em] text-app-muted">Quick access</p>
            <h2 id="resumes-title" className="text-2xl font-semibold">Saved resumes</h2>
          </div>
          <p className="text-sm text-app-muted">{resumes.length} of 3 saved</p>
        </div>
        <p className="mt-2 leading-7 text-app-muted">Keep up to three role-specific PDF or DOCX resumes ready to download.</p>

        {resumes.length < 3 && (
          <form className="mt-6 max-w-2xl space-y-5 rounded-2xl border border-app-muted/20 bg-app-surface p-5 sm:p-6" onSubmit={handleResumeUpload}>
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="resume-role">Role / resume label</label>
              <input className="w-full rounded-xl border border-app-muted/30 bg-app-background px-4 py-3 text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:opacity-60" id="resume-role" value={resumeRole} onChange={(event) => setResumeRole(event.target.value)} maxLength={100} placeholder="e.g. Frontend Developer" required disabled={isUploadingResume} />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="resume-file">Resume file</label>
              <input className="block w-full rounded-xl border border-app-muted/30 bg-app-background px-4 py-3 text-sm text-app-text file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-lime-green file:px-4 file:py-2 file:text-sm file:font-semibold file:text-midnight-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:opacity-60" id="resume-file" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => setResumeFile(event.target.files?.[0] ?? null)} required disabled={isUploadingResume} />
              <p className="mt-2 text-sm text-app-muted">PDF or DOCX · up to 5 MB</p>
            </div>
            <button className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-lime-green px-6 py-3 text-sm font-semibold text-midnight-black hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:cursor-wait disabled:opacity-60" type="submit" disabled={isUploadingResume}>
              <Upload size={16} aria-hidden="true" /> {isUploadingResume ? "Uploading…" : "Save resume"}
            </button>
          </form>
        )}

        {resumeError && <p className="mt-4 text-sm text-red-700 dark:text-red-300" role="alert">{resumeError}</p>}
        {resumeFeedback && <p className="mt-4 text-sm font-medium text-app-text" role="status" aria-live="polite">{resumeFeedback}</p>}
        {isLoadingResumes ? (
          <p className="mt-6 text-app-muted" role="status">Loading saved resumes…</p>
        ) : resumes.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-dashed border-app-muted/30 px-5 py-8 text-center text-app-muted">Your saved resumes will appear here.</p>
        ) : (
          <ul className="mt-6 divide-y divide-app-muted/15">
            {resumes.map((resume) => (
              <li className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between" key={resume.id}>
                <div className="flex min-w-0 items-start gap-3">
                  <span className="rounded-xl bg-lime-green/15 p-3 text-app-text"><FileText size={20} aria-hidden="true" /></span>
                  <div className="min-w-0">
                    <h3 className="font-semibold">{resume.roleTitle}</h3>
                    <p className="mt-1 truncate text-sm text-app-muted">{resume.originalName} · {(resume.fileSize / (1024 * 1024)).toFixed(1)} MB</p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-app-muted/30 px-4 py-2 text-sm font-medium hover:bg-app-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:opacity-60" type="button" onClick={() => handleResumeDownload(resume)} disabled={resumeActionId !== null}>
                    <Download size={16} aria-hidden="true" /> Download
                  </button>
                  <button className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-red-700/30 px-4 py-2 text-sm font-medium text-red-800 hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-60 dark:text-red-300" type="button" onClick={() => handleResumeDelete(resume)} disabled={resumeActionId !== null}>
                    <Trash2 size={16} aria-hidden="true" /> Delete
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
