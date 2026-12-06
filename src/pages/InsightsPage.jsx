import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  BriefcaseBusiness,
  Lightbulb,
  MessageCircle,
  Target,
  TrendingUp,
  Trophy,
} from "lucide-react";
import api from "../api/axiosInstance";

function MetricCard({ icon: Icon, label, value, detail, accent = false }) {
  return (
    <article className="rounded-2xl border border-app-muted/20 bg-app-surface p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-app-muted">{label}</p>
        <span
          className={`flex size-10 items-center justify-center rounded-xl ${
            accent ? "bg-lime-green text-midnight-black" : "bg-app-background text-app-muted"
          }`}
        >
          <Icon size={19} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-5 text-4xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="mt-2 text-sm text-app-muted">{detail}</p>
    </article>
  );
}

function getSuggestions(insights) {
  if (insights.submittedCount === 0) {
    return [
      {
        title: "Start your application funnel",
        description:
          "Add a role you have applied for. Your response and interview rates become useful once applications are submitted.",
        to: "/applications/new",
        action: "Add an application",
      },
      {
        title: "Keep your profile ready",
        description:
          "Save role-specific resume versions in your profile, then record which one you sent with each application.",
        to: "/profile",
        action: "Open your profile",
      },
    ];
  }

  if (insights.responseCount === 0) {
    return [
      {
        title: "Plan a thoughtful follow-up",
        description:
          "If you have been waiting a week or more, add a follow-up date to an application and keep the message brief and specific.",
        to: "/calendar",
        action: "Review reminders",
      },
      {
        title: "Check your role fit",
        description:
          "Review the roles you applied for and tailor your resume and application to the requirements of each position.",
        to: "/applications",
        action: "Review applications",
      },
    ];
  }

  if (insights.interviewCount === 0) {
    return [
      {
        title: "Build on employer responses",
        description:
          "Review the roles that responded and look for patterns in the experience or skills they requested.",
        to: "/applications",
        action: "Review your pipeline",
      },
      {
        title: "Keep your application materials ready",
        description:
          "Save tailored resume versions in your profile so you can quickly prepare for the next opportunity.",
        to: "/profile",
        action: "Open your profile",
      },
    ];
  }

  if (insights.offerCount === 0) {
    return [
      {
        title: "Prepare for the next interview",
        description:
          "Record what you learned from each conversation and set a follow-up date for the next step.",
        to: "/calendar",
        action: "Open your calendar",
      },
      {
        title: "Keep interview details in one place",
        description:
          "Add useful notes to each application so you can review the role and your conversations before the next round.",
        to: "/applications",
        action: "Review applications",
      },
    ];
  }

  return [
    {
      title: "Compare your offers clearly",
      description:
        "Keep offer details, decision dates, and questions in your application notes while you consider your options.",
      to: "/applications",
      action: "Review offers",
    },
    {
      title: "Keep upcoming dates visible",
      description:
        "Add interview and decision follow-up dates so you can plan your next steps around them.",
      to: "/calendar",
      action: "Open your calendar",
    },
  ];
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
  const responseRate = insights.submittedCount
    ? Math.round((insights.responseCount / insights.submittedCount) * 100)
    : 0;
  const interviewRate = insights.submittedCount
    ? Math.round((insights.interviewCount / insights.submittedCount) * 100)
    : 0;
  const suggestions = getSuggestions(insights);
  const funnelStages = [
    { label: "Submitted", count: insights.submittedCount },
    { label: "Employer response", count: insights.responseCount },
    { label: "Interview", count: insights.interviewCount },
    { label: "Offer", count: insights.offerCount },
  ];

  return (
    <section className="my-auto w-full py-12 sm:py-16" aria-labelledby="insights-title">
      <header className="border-b border-app-muted/20 pb-8">
        <p className="mb-3 text-sm font-medium uppercase tracking-[0.16em] text-app-muted">
          Your search, at a glance
        </p>
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 id="insights-title" className="text-4xl font-semibold tracking-tight sm:text-5xl">
              Insights
            </h1>
            <p className="mt-4 max-w-2xl leading-7 text-app-muted">
              See how your applications are moving through the hiring process and choose a useful next step.
            </p>
          </div>
          <Link
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-lime-green px-5 py-3 text-sm font-semibold text-midnight-black transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
            to="/applications"
          >
            View applications <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </header>

      {isLoading && (
        <p className="mt-8 text-app-muted" role="status" aria-live="polite">
          Building your insights…
        </p>
      )}

      {!isLoading && error && (
        <div className="mt-8" role="alert">
          <p className="text-app-muted">{error}</p>
          {error === "Please log in to view your insights." && (
            <Link className="mt-3 inline-block font-semibold underline underline-offset-4" to="/login">
              Go to log in
            </Link>
          )}
        </div>
      )}

      {!isLoading && !error && summary && (
        <>
          <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Job search metrics">
            <MetricCard icon={BriefcaseBusiness} label="Applications submitted" value={insights.submittedCount} detail="Roles moved beyond Saved" accent />
            <MetricCard icon={MessageCircle} label="Response rate" value={`${responseRate}%`} detail={`${insights.responseCount} of ${insights.submittedCount} submitted applications`} />
            <MetricCard icon={Target} label="Interview rate" value={`${interviewRate}%`} detail={`${insights.interviewCount} applications reached interview stage`} />
            <MetricCard icon={Trophy} label="Offers received" value={insights.offerCount} detail="Applications that reached Offer" />
          </section>

          <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1.2fr)_minmax(18rem,0.8fr)]">
            <section className="rounded-2xl border border-app-muted/20 bg-app-surface p-5 sm:p-7" aria-labelledby="funnel-title">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-app-background text-lime-green">
                  <TrendingUp size={20} aria-hidden="true" />
                </span>
                <div>
                  <h2 id="funnel-title" className="text-xl font-semibold">Application funnel</h2>
                  <p className="mt-1 text-sm text-app-muted">Each application is counted once at every stage it has reached.</p>
                </div>
              </div>

              {insights.submittedCount === 0 ? (
                <div className="mt-7 rounded-xl border border-dashed border-app-muted/30 p-5">
                  <p className="font-medium">Your funnel will appear after you submit an application.</p>
                  <Link className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-lime-green" to="/applications/new">
                    Add an application <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <ol className="mt-7 space-y-5">
                  {funnelStages.map((stage) => {
                    const percent = Math.round((stage.count / insights.submittedCount) * 100);

                    return (
                      <li key={stage.label}>
                        <div className="mb-2 flex items-baseline justify-between gap-4">
                          <span className="text-sm font-medium">{stage.label}</span>
                          <span className="text-sm tabular-nums text-app-muted">{stage.count} · {percent}%</span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-app-background" role="progressbar" aria-label={`${stage.label} rate`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent}>
                          <div className="h-full rounded-full bg-lime-green transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${percent}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
              <p className="mt-6 text-xs leading-5 text-app-muted">
                Response includes Screening, Interview, Offer, or Rejected. Rates use applications that moved beyond Saved as the denominator.
              </p>
            </section>

            <section className="rounded-2xl border border-app-muted/20 bg-app-surface p-5 sm:p-7" aria-labelledby="suggestions-title">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-lime-green/15 text-lime-green">
                  <Lightbulb size={20} aria-hidden="true" />
                </span>
                <div>
                  <h2 id="suggestions-title" className="text-xl font-semibold">Ideas for your next step</h2>
                  <p className="mt-1 text-sm text-app-muted">Suggestions based on your application progress.</p>
                </div>
              </div>
              <ul className="mt-5 space-y-4">
                {suggestions.map((suggestion) => (
                  <li className="border-t border-app-muted/15 pt-4 first:border-0 first:pt-0" key={suggestion.title}>
                    <h3 className="font-semibold">{suggestion.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-app-muted">{suggestion.description}</p>
                    <Link className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-app-text underline underline-offset-4 hover:text-lime-green" to={suggestion.to}>
                      {suggestion.action} <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </section>
  );
}

export default InsightsPage;
