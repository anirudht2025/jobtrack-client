import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  BriefcaseBusiness,
  FileText,
  Globe,
  MessageCircle,
  Target,
  Trophy,
} from "lucide-react";
import api from "../api/axiosInstance";

function MetricCard({ icon: Icon, label, value, detail, accent = false }) {
  return (
    <article className="glass-panel rounded-xl border border-app-border p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-app-muted">{label}</p>
        <span
          className={`flex size-8 items-center justify-center rounded-lg ${
            accent
              ? "bg-app-accent text-app-accent-fg"
              : "bg-app-surface-subtle text-app-muted"
          }`}
        >
          <Icon size={16} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 font-mono text-3xl font-semibold tracking-tight tabular-nums">
        {value}
      </p>
      <p className="mt-1.5 text-xs text-app-muted">{detail}</p>
    </article>
  );
}

function BreakdownTable({ rows, labelKey }) {
  if (!rows.length) {
    return <p className="mt-4 text-xs text-app-muted">No data yet.</p>;
  }

  return (
    <ul className="mt-4 divide-y divide-app-border">
      {rows.map((row) => {
        const responseRate = row.submittedCount
          ? Math.round((row.responseCount / row.submittedCount) * 100)
          : 0;
        const interviewRate = row.submittedCount
          ? Math.round((row.interviewCount / row.submittedCount) * 100)
          : 0;

        return (
          <li
            key={row[labelKey]}
            className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{row[labelKey]}</p>
              <p className="text-xs text-app-muted">
                {row.submittedCount} submitted · {row.total} total
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-4 text-xs tabular-nums">
              <span>
                <span className="text-app-muted">Response </span>
                <span className="font-mono font-medium text-app-text">{responseRate}%</span>
              </span>
              <span>
                <span className="text-app-muted">Interview </span>
                <span className="font-mono font-medium text-app-text">{interviewRate}%</span>
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function InsightsPage() {
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    api
      .get("/api/dashboard/summary", { signal: controller.signal })
      .then((response) => setSummary(response.data))
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setError(
            requestError.response?.status === 401
              ? "Please log in to view your insights."
              : "Unable to load your insights. Please try again.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, []);

  const insights = summary?.insights ?? {
    submittedCount: 0,
    responseCount: 0,
    interviewCount: 0,
    offerCount: 0,
  };
  const platformBreakdown = summary?.platformBreakdown ?? [];
  const resumeBreakdown = summary?.resumeBreakdown ?? [];

  const responseRate = insights.submittedCount
    ? Math.round((insights.responseCount / insights.submittedCount) * 100)
    : 0;
  const interviewRate = insights.submittedCount
    ? Math.round((insights.interviewCount / insights.submittedCount) * 100)
    : 0;

  return (
    <section className="w-full" aria-labelledby="insights-title">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-app-border pb-4">
        <h1 id="insights-title" className="text-xl font-semibold tracking-tight">
          Insights
        </h1>
        <Link
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-app-border bg-app-surface px-3.5 text-sm font-medium transition-colors hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
          to="/applications"
        >
          Applications <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </header>

      {isLoading && (
        <p className="mt-6 text-sm text-app-muted" role="status" aria-live="polite">
          Loading insights…
        </p>
      )}

      {!isLoading && error && (
        <div className="mt-6 rounded-xl border border-app-border bg-app-surface p-5" role="alert">
          <p className="text-sm text-app-muted">{error}</p>
        </div>
      )}

      {!isLoading && !error && summary && (
        <div className="mt-6 space-y-6">
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Job search metrics">
            <MetricCard icon={BriefcaseBusiness} label="Submitted" value={insights.submittedCount} detail="Beyond Saved" accent />
            <MetricCard icon={MessageCircle} label="Response rate" value={`${responseRate}%`} detail={`${insights.responseCount} / ${insights.submittedCount}`} />
            <MetricCard icon={Target} label="Interview rate" value={`${interviewRate}%`} detail={`${insights.interviewCount} / ${insights.submittedCount}`} />
            <MetricCard icon={Trophy} label="Offers" value={insights.offerCount} detail="Reached Offer" />
          </section>

          <div className={`grid gap-6 ${resumeBreakdown.length > 0 ? "lg:grid-cols-2" : ""}`}>
            <section className="glass-panel rounded-xl border border-app-border p-5" aria-labelledby="platform-breakdown-title">
              <div className="flex items-center gap-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-app-surface-subtle text-app-brand">
                  <Globe size={15} aria-hidden="true" />
                </span>
                <h2 id="platform-breakdown-title" className="text-sm font-semibold">
                  By platform
                </h2>
              </div>
              <BreakdownTable rows={platformBreakdown} labelKey="platform" />
            </section>

            {resumeBreakdown.length > 0 && (
              <section className="glass-panel rounded-xl border border-app-border p-5" aria-labelledby="resume-breakdown-title">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-app-surface-subtle text-app-brand">
                    <FileText size={15} aria-hidden="true" />
                  </span>
                  <h2 id="resume-breakdown-title" className="text-sm font-semibold">
                    By resume
                  </h2>
                </div>
                <BreakdownTable rows={resumeBreakdown} labelKey="roleTitle" />
              </section>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export default InsightsPage;
