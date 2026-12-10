import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  UserCheck,
  Users,
  Layers,
  LogOut,
  Sparkles,
  Plus,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import NotificationBell from "@/components/notifications/NotificationBell";
import { api } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { connectSocket, disconnectSocket } from "@/lib/socket";

const employeeNav = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    to: "/dashboard",
    match: (p) => p === "/dashboard",
  },
  {
    label: "Projects",
    icon: FolderKanban,
    to: "/projects",
    match: (p) => p.startsWith("/projects"),
  },
  {
    label: "My Tasks",
    icon: ListTodo,
    to: "/tasks",
    match: (p) => p.startsWith("/tasks") && p !== "/tasks/new",
  },
  {
    label: "Teams",
    icon: Layers,
    to: "/teams",
    match: (p) => p.startsWith("/teams"),
  },
];

const managerNav = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    to: "/dashboard",
    match: (p) => p === "/dashboard",
  },
  {
    label: "Projects",
    icon: FolderKanban,
    to: "/projects",
    match: (p) => p.startsWith("/projects"),
  },
  {
    label: "Tasks",
    icon: ListTodo,
    to: "/tasks",
    match: (p, s) =>
      (p === "/tasks" && new URLSearchParams(s).get("scope") !== "mine") ||
      (p.startsWith("/tasks/") && p !== "/tasks/new"),
  },
  {
    label: "My Tasks",
    icon: UserCheck,
    to: "/tasks?scope=mine",
    match: (p, s) => p === "/tasks" && new URLSearchParams(s).get("scope") === "mine",
  },
  {
    label: "Assign Task",
    icon: Plus,
    to: "/tasks/new",
    match: (p) => p === "/tasks/new",
  },
  {
    label: "Teams",
    icon: Layers,
    to: "/teams",
    match: (p) => p.startsWith("/teams"),
  },
  {
    label: "Employees",
    icon: Users,
    to: "/users",
    match: (p) => p.startsWith("/users"),
  },
];

const adminNav = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    to: "/dashboard",
    match: (p) => p === "/dashboard",
  },
  {
    label: "Projects",
    icon: FolderKanban,
    to: "/projects",
    match: (p) => p.startsWith("/projects"),
  },
  {
    label: "All Tasks",
    icon: ListTodo,
    to: "/tasks",
    match: (p) => p === "/tasks" || (p.startsWith("/tasks/") && p !== "/tasks/new"),
  },
  {
    label: "Assign Task",
    icon: Plus,
    to: "/tasks/new",
    match: (p) => p === "/tasks/new",
  },
  {
    label: "Teams",
    icon: Layers,
    to: "/teams",
    match: (p) => p.startsWith("/teams"),
  },
  {
    label: "Users",
    icon: Users,
    to: "/users",
    match: (p) => p.startsWith("/users"),
  },
];

function breadcrumb(p, s) {
  if (p === "/dashboard") return "Dashboard";
  if (p === "/projects") return "Projects";
  if (p.startsWith("/projects/")) return "Projects / Details";
  if (p === "/tasks" && new URLSearchParams(s).get("scope") === "mine") return "My Tasks";
  if (p === "/tasks") return "Tasks";
  if (p === "/tasks/new") return "Assign Task";
  if (p === "/teams") return "Teams";
  if (p === "/users") return "Users";
  if (p === "/users/new") return "Users / New user";
  if (p.startsWith("/users/")) return "Users / Edit user";
  if (p.endsWith("/edit")) return "Tasks / Edit";
  if (p.startsWith("/tasks/")) return "Tasks / Details";
  return "";
}

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const user = getCurrentUser();
  const isAdmin = user?.role === "admin";
  const isManager = user?.role === "manager";
  const nav = isAdmin ? adminNav : isManager ? managerNav : employeeNav;

  useEffect(() => {
    connectSocket();
    return () => disconnectSocket();
  }, []);

  const handleLogout = async () => {
    disconnectSocket();
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      // Clear local session state even if server is unreachable
    }
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-[#F4EFEA] text-[#292323]">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-xs md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 transform flex-col justify-between bg-gradient-to-b from-[#7B1D20] via-[#71191C] to-[#581215] p-5 text-[#FAF5EF] shadow-xl transition-transform duration-300 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          <div className="flex items-center justify-between px-1 pt-1">
            <Link to={isAdmin ? "/dashboard" : "/tasks"} className="group flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 shadow-inner transition group-hover:bg-white/20">
                <Sparkles size={19} />
              </div>
              <div>
                <span className="block text-base font-bold tracking-tight">
                  PulseWorks <span className="text-[#E8C8B9]">AI</span>
                </span>
                <span className="block text-[10px] uppercase tracking-[0.2em] text-[#E8C8B9]/75">
                  {isAdmin ? "Admin" : isManager ? "Manager" : "Workspace"}
                </span>
              </div>
            </Link>
            <button
              className="rounded-lg p-1.5 hover:bg-white/10 md:hidden"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
          </div>

          <p className="mb-2.5 mt-9 px-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E8C8B9]/80">
            Navigation
          </p>

          <nav className="space-y-1">
            {nav.map(({ label, icon: Icon, to, match }) => {
              const active = match(pathname, search);
              return (
                <Link
                  key={label}
                  to={to}
                  onClick={() => setSidebarOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-all duration-200 ${
                    active
                      ? "bg-white text-[#7B1D20] font-semibold shadow-sm"
                      : "text-[#F4E3DC] hover:bg-white/10 hover:translate-x-0.5"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon size={17} className={active ? "text-[#7B1D20]" : "text-[#E8C8B9] group-hover:text-white"} />
                    {label}
                  </span>
                  {active && <ChevronRight size={14} className="text-[#7B1D20]/70" />}
                </Link>
              );
            })}
          </nav>
        </div>

        <div>
          <div className="mb-3 h-px w-full bg-white/15" />
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-[#F4E3DC] transition hover:bg-white/10 hover:text-white"
          >
            <LogOut size={17} />
            Log out
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-[#E5DDD5] bg-[#FAF7F4]/85 px-5 backdrop-blur-md md:px-10">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-2 text-[#443532] hover:bg-[#EDE6DF] md:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>

            <div className="hidden items-center gap-2 text-xs text-[#8A7B75] md:flex">
              <span className="font-medium uppercase tracking-[0.18em]">Workspace</span>
              <ChevronRight size={13} className="text-[#B8AAA3]" />
              <span className="rounded-full bg-[#EDE6DF] px-3 py-1 font-medium text-[#292323]">
                {breadcrumb(pathname, search)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            {(isAdmin || isManager) && (
              <Button
                asChild
                className="h-9 rounded-lg bg-[#7B1D20] px-4 text-xs font-medium text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-[#641619] hover:shadow-sm"
              >
                <Link to="/tasks/new">
                  <Plus size={15} className="mr-1.5" /> New task
                </Link>
              </Button>
            )}

            <NotificationBell />

            <div className="flex items-center gap-3 rounded-full border border-[#E5DDD5] bg-white py-1 pl-3.5 pr-1.5 shadow-2xs">
              <div className="hidden text-right sm:block">
                <p className="max-w-40 truncate text-xs font-semibold text-[#292323]">{user?.name}</p>
                <p className="text-[10px] font-medium uppercase tracking-wider text-[#7B1D20]">
                  {user?.role}
                </p>
              </div>
              <div
                title={`${user?.name ?? "Account"} (${user?.role ?? "user"})`}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#7B1D20] text-xs font-semibold text-white"
              >
                {(user?.name ?? "U").split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        <main key={pathname + search} className="animate-page-enter mx-auto max-w-7xl px-5 py-8 md:px-10 md:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
