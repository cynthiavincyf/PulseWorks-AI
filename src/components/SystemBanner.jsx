// Save as: src/components/SystemBanner.jsx
import { useEffect, useState } from "react";
import { ShieldCheck, AlertTriangle, Wrench, WifiOff, Shuffle } from "lucide-react";

// One config object per status: conditional rendering picks the entry to show
const STATUS = {
  operational: {
    label: "Operational",
    message: "All systems are running normally.",
    icon: ShieldCheck,
    bar: "bg-[#292323] text-[#F0EBE5]",
    dot: "bg-[#6FBF8B]",
    pill: "bg-white/10",
  },
  degraded: {
    label: "Degraded",
    message: "Some services are running slowly. We're looking into it.",
    icon: AlertTriangle,
    bar: "bg-[#C9892B] text-[#241D1E]",
    dot: "bg-[#241D1E]",
    pill: "bg-black/10",
  },
  maintenance: {
    label: "Maintenance",
    message: "Scheduled maintenance in progress. Some features may be unavailable.",
    icon: Wrench,
    bar: "bg-[#7B1D20] text-[#F0EBE5]",
    dot: "bg-[#E8C8B9]",
    pill: "bg-white/10",
  },
  offline: {
    label: "Offline",
    message: "You appear to be offline. Check your internet connection.",
    icon: WifiOff,
    bar: "bg-[#514147] text-[#F0EBE5]",
    dot: "bg-[#D99AA8]",
    pill: "bg-white/10",
  },
};

const CYCLE = ["operational", "degraded", "maintenance"];

/**
 * Props:
 *  - appName:  application name shown in the banner
 *  - status:   "operational" | "degraded" | "maintenance"
 *  - simulate: shows a button that cycles the status (handy for demos)
 *
 * Environment, date/time and online/offline are read live with JavaScript.
 */
export default function SystemBanner({
  appName = "PulseWorks AI",
  status = "operational",
  simulate = false,
}) {
  const [current, setCurrent] = useState(status);
  const [now, setNow] = useState(new Date());
  const [online, setOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine
  );

  // Keep local state in sync if the parent changes the prop
  useEffect(() => setCurrent(status), [status]);

  // Live clock
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Detect the browser going offline / online
  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  const active = online ? current : "offline";
  const config = STATUS[active] ?? STATUS.operational;
  const Icon = config.icon;

  const environment = import.meta.env.MODE; // "development" or "production"

  const dateText = now.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const timeText = now.toLocaleTimeString("en-IN");

  const cycleStatus = () =>
    setCurrent(CYCLE[(CYCLE.indexOf(current) + 1) % CYCLE.length]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`${config.bar} transition-colors duration-500`}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-2.5 text-xs md:px-10">

        {/* Status + message */}
        <div className="flex items-center gap-3">
          <span className="relative flex h-2.5 w-2.5">
            <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${config.dot}`} />
            <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${config.dot}`} />
          </span>

          <Icon size={15} />

          <p>
            <span className="font-semibold uppercase tracking-[0.18em]">
              {config.label}
            </span>
            <span className="ml-3 hidden opacity-90 lg:inline">
              {config.message}
            </span>
          </p>
        </div>

        {/* System info */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="uppercase tracking-[0.18em]">{appName}</span>

          <span className={`px-2 py-0.5 text-[10px] uppercase tracking-widest ${config.pill}`}>
            {environment}
          </span>

          <time dateTime={now.toISOString()} className="tabular-nums">
            {dateText} · {timeText}
          </time>

          {simulate && online && (
            <button
              type="button"
              onClick={cycleStatus}
              className={`flex items-center gap-1.5 px-2 py-0.5 text-[10px] uppercase tracking-widest transition hover:opacity-80 ${config.pill}`}
              aria-label="Simulate a different system status"
            >
              <Shuffle size={11} /> Simulate
            </button>
          )}
        </div>
      </div>

      {/* Message on small screens */}
      <p className="px-5 pb-2 text-xs opacity-90 lg:hidden">{config.message}</p>
    </div>
  );
}