import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity as ActivityIcon,
  FolderKanban,
  Layers,
  ListTodo,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { initialsOf } from "@/lib/formatters";
import { connectSocket } from "@/lib/socket";
import { getActivities } from "@/services/activityService";

const CATEGORY_BADGE = {
  admin: { label: "Admin", style: "bg-[#7B1D20]/10 text-[#7B1D20]", icon: ShieldCheck },
  team: { label: "Team", style: "bg-amber-50 text-amber-800", icon: Layers },
  project: { label: "Project", style: "bg-sky-50 text-sky-800", icon: FolderKanban },
  task: { label: "Task", style: "bg-emerald-50 text-emerald-800", icon: ListTodo },
  comment: { label: "Comment", style: "bg-violet-50 text-violet-800", icon: MessageSquare },
};

function formatTime(dateInput) {
  if (!dateInput) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(dateInput).getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(dateInput).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function linkFor(item) {
  if (item?.targetTask?._id || item?.targetTask) {
    return `/tasks/${item.targetTask._id ?? item.targetTask}`;
  }
  if (item?.targetProject?._id || item?.targetProject) {
    return `/projects/${item.targetProject._id ?? item.targetProject}`;
  }
  if (item?.targetTeam?._id || item?.targetTeam) return "/teams";
  if (item?.targetUser?._id || item?.targetUser) return "/users";
  return null;
}

export default function ActivityFeed({ limit = 15, onLiveActivity }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setActivities(await getActivities(limit));
    } catch {
      setActivities([]);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    load();

    const socket = connectSocket();
    if (!socket) return;

    const handleNewActivity = (incoming) => {
      if (!incoming?._id) return;
      setActivities((prev) => {
        if (prev.some((item) => item._id === incoming._id)) return prev;
        return [incoming, ...prev].slice(0, limit);
      });
      onLiveActivity?.(incoming);
    };

    socket.on("activity:new", handleNewActivity);
    return () => {
      socket.off("activity:new", handleNewActivity);
    };
  }, [load, limit, onLiveActivity]);

  return (
    <Card className="rounded-2xl border border-[#E5DDD5] bg-white shadow-2xs">
      <CardContent className="space-y-4 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#7B1D20]/10 text-[#7B1D20]">
              <ActivityIcon size={16} />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7B1D20]">
                Live Feed
              </p>
              <h3 className="font-serif text-xl text-[#292323]">Workspace activity</h3>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-600" />
            Live
          </span>
        </div>

        {loading ? (
          <p className="py-6 text-center text-xs text-[#746967]">Loading recent activity...</p>
        ) : activities.length === 0 ? (
          <p className="rounded-xl bg-[#FAF7F4] p-4 text-center text-xs text-[#746967]">
            No activity recorded yet. Changes across tasks, projects, and teams appear here live.
          </p>
        ) : (
          <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
            {activities.map((item) => {
              const meta = CATEGORY_BADGE[item.category] ?? CATEGORY_BADGE.task;
              const to = linkFor(item);
              const content = (
                <div className="flex items-start gap-3 rounded-xl border border-[#EFEAE4] bg-[#FAF7F4] p-3 transition hover:border-[#CFC2B9] hover:bg-white">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#7B1D20] text-[10px] font-semibold text-white">
                    {initialsOf(item.performedBy?.name || "System")}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#292323]">
                        {item.performedBy?.name || "System"}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${meta.style}`}>
                        {meta.label}
                      </span>
                      <span className="ml-auto text-[10px] text-[#9A7770]">
                        {formatTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-[#5E5450]">{item.message}</p>
                  </div>
                </div>
              );

              return to ? (
                <Link key={item._id} to={to} className="block">
                  {content}
                </Link>
              ) : (
                <div key={item._id}>{content}</div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
