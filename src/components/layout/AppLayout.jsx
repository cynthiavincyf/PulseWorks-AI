import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ListTodo,
  Users,
  LogOut,
  Sparkles,
  Plus,
  Menu,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import SystemBanner from "@/components/SystemBanner";

const nav = [
  { label: "Dashboard", icon: LayoutDashboard, to: "/dashboard", match: (p) => p === "/dashboard" },
  { label: "Tasks", icon: ListTodo, to: "/tasks", match: (p) => p.startsWith("/tasks") && p !== "/tasks/new" },
  { label: "Create Task", icon: Plus, to: "/tasks/new", match: (p) => p === "/tasks/new" },
  { label: "Team", icon: Users, to: "/users", match: (p) => p.startsWith("/users") },
];

function breadcrumb(p) {
  if (p === "/dashboard") return "Dashboard";
  if (p === "/tasks") return "Tasks";
  if (p === "/tasks/new") return "Tasks / New";
  if (p === "/users") return "Team";
  if (p === "/users/new") return "Team / New user";
  if (p.startsWith("/users/")) return "Team / Edit user";
  if (p.endsWith("/edit")) return "Tasks / Edit";
  if (p.startsWith("/tasks/")) return "Tasks / Details";
  return "";
}

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-[#F0EBE5] text-[#292323]">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 transform flex-col justify-between bg-[#7B1D20] p-6 text-[#FAF5EF] transition-transform duration-300 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10">
                <Sparkles size={20} />
              </div>
              <span className="text-lg font-bold tracking-tight">
                PulseWorks <span className="text-[#E8C8B9]">AI</span>
              </span>
            </Link>
            <button className="md:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
              <X size={20} />
            </button>
          </div>

          <p className="mb-3 mt-10 text-[10px] uppercase tracking-[0.25em] text-[#E8C8B9]">
            Workspace
          </p>

          <nav className="space-y-1">
            {nav.map(({ label, icon: Icon, to, match }) => {
              const active = match(pathname);
              return (
                <Link
                  key={label}
                  to={to}
                  onClick={() => setSidebarOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 px-3 py-3 text-sm transition ${
                    active ? "bg-white/15 font-semibold" : "text-[#F0DCD5] hover:bg-white/10"
                  }`}
                >
                  <Icon size={18} />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div>
          <div className="mb-5 h-px w-full bg-white/20" />
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-3 py-3 text-sm text-[#F0DCD5] transition hover:bg-white/10"
          >
            <LogOut size={18} />
            Log out
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <div className="min-w-0 flex-1">
        <SystemBanner simulate />

        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-[#D5CBC3] bg-[#F0EBE5]/95 px-5 backdrop-blur-xl md:px-10">
          <button className="md:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
            <Menu size={24} />
          </button>

          <p className="hidden text-xs uppercase tracking-[0.22em] text-[#9A7770] md:block">
            Workspace / {breadcrumb(pathname)}
          </p>

          <div className="flex items-center gap-4">
            <Button asChild className="h-auto rounded-none bg-[#7B1D20] px-5 py-3 text-sm font-medium text-white hover:bg-[#5D1518]">
              <Link to="/tasks/new">
                <Plus size={16} /> New task
              </Link>
            </Button>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#7B1D20] text-xs font-semibold text-white">
              FC
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-5 py-10 md:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
