import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  FolderKanban,
  Layers,
  ListTodo,
  MessageSquare,
  ShieldCheck,
  X,
} from "lucide-react";

import { connectSocket } from "@/lib/socket";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/activityService";

const CATEGORY_ICON = {
  admin: ShieldCheck,
  team: Layers,
  project: FolderKanban,
  task: ListTodo,
  comment: MessageSquare,
};

function formatRelative(dateInput) {
  if (!dateInput) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(dateInput).getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(dateInput).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function targetRouteFor(item) {
  if (item?.targetTask?._id || item?.targetTask) {
    return `/tasks/${item.targetTask._id ?? item.targetTask}`;
  }
  if (item?.targetProject?._id || item?.targetProject) {
    return `/projects/${item.targetProject._id ?? item.targetProject}`;
  }
  if (item?.targetTeam?._id || item?.targetTeam) return "/teams";
  if (item?.targetUser?._id || item?.targetUser) return "/users";
  return "/dashboard";
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState(null);
  const panelRef = useRef(null);

  const loadNotifications = useCallback(async () => {
    try {
      const data = await getNotifications(25);
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore transient fetch errors
    }
  }, []);

  useEffect(() => {
    loadNotifications();

    const socket = connectSocket();
    if (!socket) return;

    const onNewNotification = (incoming) => {
      if (!incoming?._id) return;
      setNotifications((prev) => {
        if (prev.some((n) => n._id === incoming._id)) return prev;
        setUnreadCount((c) => c + 1);
        setToast(incoming);
        return [{ ...incoming, unread: true }, ...prev].slice(0, 30);
      });
    };

    socket.on("notification:new", onNewNotification);
    return () => {
      socket.off("notification:new", onNewNotification);
    };
  }, [loadNotifications]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    window.addEventListener("mousedown", onOutside);
    return () => window.removeEventListener("mousedown", onOutside);
  }, [open]);

  const handleItemClick = async (item) => {
    if (item.unread) {
      setNotifications((prev) =>
        prev.map((n) => (n._id === item._id ? { ...n, unread: false } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      markNotificationRead(item._id).catch(() => {});
    }
    setOpen(false);
    navigate(targetRouteFor(item));
  };

  const handleMarkAll = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    setUnreadCount(0);
    await markAllNotificationsRead().catch(() => {});
  };

  return (
    <>
      <div ref={panelRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle notifications"
          aria-expanded={open}
          className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#E5DDD5] bg-white text-[#443532] shadow-2xs transition hover:border-[#7B1D20] hover:text-[#7B1D20]"
        >
          <Bell size={17} />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#7B1D20] px-1 text-[10px] font-bold text-white shadow-xs">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>

        {open && (
          <div className="animate-page-enter absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-2xl border border-[#E5DDD5] bg-white shadow-2xl sm:w-96">
            <div className="flex items-center justify-between border-b border-[#EFEAE4] px-4 py-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#7B1D20]">
                  Notifications
                </p>
                <p className="text-[11px] text-[#746967]">
                  {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
                </p>
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAll}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#7B1D20] transition hover:bg-[#7B1D20]/10"
                >
                  <CheckCheck size={14} /> Mark all read
                </button>
              )}
            </div>

            <div className="max-h-96 divide-y divide-[#F0EAE3] overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="p-6 text-center text-xs text-[#746967]">
                  No notifications yet. Updates appear here in real time.
                </p>
              ) : (
                notifications.map((item) => {
                  const Icon = CATEGORY_ICON[item.category] || Bell;
                  return (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => handleItemClick(item)}
                      className={`flex w-full items-start gap-3 p-3.5 text-left transition hover:bg-[#FAF7F4] ${
                        item.unread ? "bg-[#FDF8F5]" : "bg-white"
                      }`}
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#7B1D20]/10 text-[#7B1D20]">
                        <Icon size={15} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs leading-5 text-[#292323]">
                          <span className="font-semibold">
                            {item.performedBy?.name || "System"}
                          </span>{" "}
                          {item.message}
                        </p>
                        <p className="mt-1 text-[10px] uppercase tracking-wider text-[#9A7770]">
                          {item.category} · {formatRelative(item.createdAt)}
                        </p>
                      </div>
                      {item.unread && (
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#7B1D20]" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Live real-time toast */}
      {toast && (
        <div
          role="status"
          className="animate-page-enter fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-3 rounded-2xl border border-[#E5DDD5] bg-white p-4 shadow-2xl"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#7B1D20] text-white">
            <Bell size={15} />
          </span>
          <button
            type="button"
            onClick={() => {
              const target = toast;
              setToast(null);
              handleItemClick(target);
            }}
            className="min-w-0 flex-1 text-left"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7B1D20]">
              New {toast.category} update
            </p>
            <p className="mt-0.5 text-xs leading-5 text-[#292323]">
              <strong className="font-semibold">{toast.performedBy?.name}:</strong> {toast.message}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="rounded-lg p-1 text-[#8A7B75] hover:bg-[#F4EFEA]"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </>
  );
}
