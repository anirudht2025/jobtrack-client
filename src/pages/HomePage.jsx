import { Link } from "react-router";
import { BriefcaseBusiness, CalendarDays, Files } from "lucide-react";

const highlights = [
  {
    icon: BriefcaseBusiness,
    title: "Track every opportunity",
    description: "See each role move from saved to offer in one clear list.",
  },
  {
    icon: CalendarDays,
    title: "Stay ahead of next steps",
    description: "Keep interviews and follow-ups visible on your calendar.",
  },
  {
    icon: Files,
    title: "Be ready to apply",
    description: "Keep your profile details and tailored resumes close at hand.",
  },
];

function HomePage() {
  return (
    <section
      className="my-auto w-full py-16 sm:py-20"
      aria-labelledby="welcome-title"
    >
      <div className="max-w-3xl">
        <p className="mb-5 text-sm font-semibold uppercase tracking-[0.16em] text-app-muted">
          Your job search, organized
        </p>

        <h1
          id="welcome-title"
          className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl md:text-6xl"
        >
          Make every opportunity easier to manage.
        </h1>

        <p className="mt-6 max-w-2xl text-base leading-7 text-app-muted sm:text-lg sm:leading-8">
          Keep applications, interviews, follow-ups, and the materials you need
          together—so you can spend less time tracking details and more time
          moving toward your next role.
        </p>

        <div className="mt-8 flex flex-wrap gap-4">
          <Link
            to="/login"
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-lime-green px-6 py-3 text-sm font-semibold text-midnight-black transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
          >
            Log in
          </Link>

          <Link
            to="/register"
            className="inline-flex min-h-12 items-center justify-center rounded-full border border-app-muted/30 px-6 py-3 text-sm font-semibold transition-colors hover:bg-app-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
          >
            Create your account
          </Link>
        </div>
      </div>

      <ul className="mt-14 grid gap-4 border-t border-app-muted/20 pt-8 sm:mt-16 sm:grid-cols-3 sm:gap-6">
        {highlights.map(({ icon: Icon, title, description }) => (
          <li
            key={title}
            className="flex gap-3 rounded-2xl p-3 sm:block sm:p-0"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-lime-green/15 text-lime-green sm:mb-4">
              <Icon size={20} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-1 text-sm leading-6 text-app-muted">
                {description}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default HomePage;
