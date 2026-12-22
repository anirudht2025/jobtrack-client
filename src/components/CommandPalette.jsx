import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import {
  Activity,
  BriefcaseBusiness,
  CalendarDays,
  LayoutDashboard,
  Moon,
  Plus,
  Search,
  Sun,
  UserRound,
} from "lucide-react";
import api from "../api/axiosInstance";

function CommandPalette({ onClose, theme, onToggleTheme }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [query, setQuery] = useState("");
  const [applications, setApplications] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const staticCommands = useMemo(
    () => [
      {
        id: "nav-dashboard",
        label: "Dashboard",
        group: "Navigation",
        icon: LayoutDashboard,
        action: () => navigate("/dashboard"),
      },
      {
        id: "nav-applications",
        label: "Applications",
        group: "Navigation",
        icon: BriefcaseBusiness,
        action: () => navigate("/applications"),
      },
      {
        id: "nav-new-application",
        label: "New application",
        group: "Actions",
        icon: Plus,
        action: () => navigate("/applications/new"),
      },
      {
        id: "nav-calendar",
        label: "Calendar",
        group: "Navigation",
        icon: CalendarDays,
        action: () => navigate("/calendar"),
      },
      {
        id: "nav-insights",
        label: "Insights",
        group: "Navigation",
        icon: Activity,
        action: () => navigate("/insights"),
      },
      {
        id: "nav-profile",
        label: "Profile",
        group: "Navigation",
        icon: UserRound,
        action: () => navigate("/profile"),
      },
      {
        id: "action-theme",
        label: `Switch to ${theme === "dark" ? "light" : "dark"} mode`,
        group: "Actions",
        icon: theme === "dark" ? Sun : Moon,
        action: onToggleTheme,
      },
    ],
    [navigate, onToggleTheme, theme],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 10);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return undefined;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      api
        .get("/api/applications", {
          params: { search: trimmed, limit: 5, page: 1 },
          signal: controller.signal,
        })
        .then((response) => setApplications(response.data.applications ?? []))
        .catch(() => {
          if (!controller.signal.aborted) setApplications([]);
        });
    }, 160);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchingStatic = q
      ? staticCommands.filter((cmd) => cmd.label.toLowerCase().includes(q))
      : staticCommands;

    const appItems = query.trim()
      ? applications.map((app) => ({
          id: `app-${app.id}`,
          label: `${app.company} — ${app.title}`,
          meta: app.status,
          group: "Applications",
          icon: BriefcaseBusiness,
          action: () => navigate(`/applications/${app.id}/edit`),
        }))
      : [];

    return [...matchingStatic, ...appItems];
  }, [applications, navigate, query, staticCommands]);

  const safeActiveIndex = Math.min(
    activeIndex,
    Math.max(0, filteredCommands.length - 1),
  );

  function runItem(item) {
    if (!item) return;
    item.action();
    onClose();
  }

  function handleQueryChange(event) {
    const nextQuery = event.target.value;
    setQuery(nextQuery);
    setActiveIndex(0);
    if (!nextQuery.trim()) {
      setApplications([]);
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) =>
        filteredCommands.length ? (current + 1) % filteredCommands.length : 0,
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) =>
        filteredCommands.length
          ? (current - 1 + filteredCommands.length) % filteredCommands.length
          : 0,
      );
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      runItem(filteredCommands[safeActiveIndex]);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-[14vh] backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="glass-modal w-full max-w-lg overflow-hidden rounded-2xl border border-app-border">
        <div className="flex items-center gap-3 border-b border-app-border px-4 py-3">
          <Search size={16} className="shrink-0 text-app-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleQueryChange}
            placeholder="Search pages, actions, or applications…"
            aria-label="Command search"
            className="w-full bg-transparent text-sm text-app-text placeholder:text-app-muted focus:outline-none"
          />
          <kbd className="rounded border border-app-border bg-app-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-app-muted">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filteredCommands.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-app-muted">
              No matching commands or applications.
            </p>
          ) : (
            <ul className="space-y-0.5" role="listbox">
              {filteredCommands.map((item, index) => {
                const Icon = item.icon;
                const isActive = index === safeActiveIndex;

                return (
                  <li key={item.id} role="option" aria-selected={isActive}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => runItem(item)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                        isActive
                          ? "bg-app-surface-subtle text-app-text"
                          : "text-app-muted hover:text-app-text"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          size={15}
                          className={isActive ? "text-app-brand" : "text-app-muted"}
                          aria-hidden="true"
                        />
                        <span className="truncate font-medium">{item.label}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-app-muted">
                        {item.meta || item.group}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default CommandPalette;
