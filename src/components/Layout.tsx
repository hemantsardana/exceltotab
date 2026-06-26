import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuthStore } from "@/store/auth";
import { useDemoStore } from "@/store/demo";

function Icon({ path }: { path: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
    >
      {path}
    </svg>
  );
}

const NAV = [
  {
    to: "/",
    label: "Dashboard",
    end: true,
    icon: <Icon path={<><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></>} />,
  },
  {
    to: "/upload",
    label: "Upload",
    icon: <Icon path={<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></>} />,
  },
  {
    to: "/history",
    label: "History",
    icon: <Icon path={<><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 14" /></>} />,
  },
];

function initials(email?: string | null): string {
  if (!email) return "EX";
  return email.slice(0, 2).toUpperCase();
}

export default function Layout() {
  const { user, logout } = useAuthStore();
  const demoEnabled = useDemoStore((s) => s.enabled);
  const toggleDemo = useDemoStore((s) => s.toggle);
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="min-h-screen bg-ink-50">
      {/* Auto-hiding sidebar: a slim icon rail that expands on hover / keyboard
          focus and overlays the content (no layout shift). */}
      <aside className="group fixed inset-y-0 left-0 z-40 flex w-16 flex-col overflow-hidden border-r border-ink-100 bg-white text-ink-900 shadow-sm transition-[width] duration-300 ease-in-out hover:w-64 hover:shadow-xl focus-within:w-64">
        <div className="flex items-center gap-3 px-3 py-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-[11px] font-bold text-white">
            EXL
          </div>
          <span className="whitespace-nowrap text-sm font-semibold tracking-wide text-ink-700 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
            Excel2Tableau
          </span>
        </div>

        <nav className="mt-2 flex flex-1 flex-col gap-1 px-3">
          <p className="whitespace-nowrap px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-300 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
            Workspace
          </p>
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={item.label}
              className={({ isActive }) =>
                `group/item relative flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-brand-50 text-brand-700"
                    : "text-ink-500 hover:bg-ink-50 hover:text-ink-900"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r bg-brand-500" />
                  )}
                  <span className={`shrink-0 ${isActive ? "text-brand-600" : "text-ink-300 group-hover/item:text-ink-500"}`}>
                    {item.icon}
                  </span>
                  <span className="whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
                    {item.label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={toggleDemo}
          title={`Demo mode ${demoEnabled ? "on" : "off"}`}
          className="group/item mx-3 mb-1 flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-medium text-ink-600 transition hover:bg-ink-50"
        >
          <span className={`shrink-0 ${demoEnabled ? "text-brand-600" : "text-ink-300"}`}>
            <Icon path={<><circle cx="12" cy="12" r="9" /><polygon points="10 8.5 16 12 10 15.5 10 8.5" /></>} />
          </span>
          <span className="flex flex-1 items-center justify-between gap-2 whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
            Demo mode
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${demoEnabled ? "bg-brand-100 text-brand-700" : "bg-ink-100 text-ink-500"}`}>
              {demoEnabled ? "ON" : "OFF"}
            </span>
          </span>
        </button>

        <div className="m-3 rounded-xl border border-ink-100 bg-ink-50 p-2.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white">
              {initials(user?.email)}
            </div>
            <div className="min-w-0 flex-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
              <div className="truncate text-sm font-medium text-ink-900">{user?.email}</div>
              <div className="text-xs capitalize text-ink-500">{user?.role}</div>
            </div>
          </div>
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="mt-3 w-full whitespace-nowrap rounded-lg border border-ink-100 px-3 py-1.5 text-xs font-medium text-ink-700 opacity-0 transition hover:bg-ink-100 group-hover:opacity-100 group-focus-within:opacity-100"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="ml-16 min-h-screen overflow-auto bg-ink-50">
        <div key={location.pathname} className="mx-auto max-w-6xl px-8 py-8 animate-fade-in">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
