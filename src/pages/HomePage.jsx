import { Link } from "react-router";
import { ArrowRight } from "lucide-react";

const samplePipeline = [
  {
    company: "Stripe",
    role: "Frontend Engineer",
    stage: "Interview",
    stageStyle:
      "bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/60",
    note: "Thu, 2:00 PM",
  },
  {
    company: "Linear",
    role: "Product Engineer",
    stage: "Applied",
    stageStyle:
      "bg-sky-50 text-sky-800 ring-1 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800/60",
    note: "Follow-up in 3d",
  },
  {
    company: "Figma",
    role: "Software Engineer, Systems",
    stage: "Offer",
    stageStyle:
      "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/60",
    note: "Reviewing terms",
  },
  {
    company: "Vercel",
    role: "Solutions Architect",
    stage: "Screening",
    stageStyle:
      "bg-violet-50 text-violet-800 ring-1 ring-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:ring-violet-800/60",
    note: "Recruiter call",
  },
];

const features = [
  {
    title: "Pipeline tracking",
    description:
      "Log roles, platforms, status changes, and notes in a filterable list built for active searches.",
  },
  {
    title: "Interview & follow-up calendar",
    description:
      "See upcoming interviews in their local time zone alongside overdue and due-today follow-ups.",
  },
  {
    title: "Resumes & profile links",
    description:
      "Store role-specific PDF or DOCX resumes and link each one directly to the applications you send.",
  },
];

function HomePage() {
  return (
    <div className="my-auto py-4 sm:py-8">
      <section
        className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12"
        aria-labelledby="welcome-title"
      >
        <div>
          <h1
            id="welcome-title"
            className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-[42px]"
          >
            A quiet workspace for your job search.
          </h1>

          <p className="mt-4 max-w-lg text-base leading-7 text-app-muted">
            Keep every application, interview time, follow-up reminder, and
            resume version in one place without messy spreadsheets.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to="/register"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-app-accent px-4 text-sm font-medium text-app-accent-fg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
            >
              Get started
              <ArrowRight size={15} aria-hidden="true" />
            </Link>

            <Link
              to="/login"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-app-border bg-app-surface px-4 text-sm font-medium transition-colors hover:bg-app-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
            >
              Log in
            </Link>
          </div>
        </div>

        <div
          className="overflow-hidden rounded-xl border border-app-border bg-app-surface shadow-sm"
          aria-hidden="true"
        >
          <div className="flex items-center justify-between border-b border-app-border bg-app-surface-subtle/60 px-4 py-2.5">
            <span className="text-xs font-medium text-app-muted">
              Active pipeline
            </span>
            <span className="font-mono text-xs text-app-muted">4 roles</span>
          </div>
          <ul className="divide-y divide-app-border">
            {samplePipeline.map((item) => (
              <li
                key={item.company}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-app-text">
                    {item.company}
                  </p>
                  <p className="truncate text-xs text-app-muted">{item.role}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="hidden font-mono text-xs text-app-muted sm:inline">
                    {item.note}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${item.stageStyle}`}
                  >
                    {item.stage}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ul className="mt-14 grid gap-6 border-t border-app-border pt-8 sm:grid-cols-3">
        {features.map((feature) => (
          <li key={feature.title}>
            <h2 className="text-sm font-semibold text-app-text">
              {feature.title}
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-app-muted">
              {feature.description}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default HomePage;
