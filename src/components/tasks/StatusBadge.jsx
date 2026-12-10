const styles = {
  Pending: {
    pill: "border-[#DDD3CA] bg-[#F2ECE6] text-[#5E5450]",
    dot: "bg-[#9A8F8A]",
  },
  "In Progress": {
    pill: "border-sky-200 bg-sky-50 text-sky-800",
    dot: "bg-sky-500",
  },
  "In Review": {
    pill: "border-violet-200 bg-violet-50 text-violet-800",
    dot: "bg-violet-500",
  },
  Completed: {
    pill: "border-emerald-200 bg-emerald-50 text-emerald-800",
    dot: "bg-emerald-600",
  },
};

export default function StatusBadge({ status }) {
  const tone = styles[status] ?? styles.Pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-medium ${tone.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      {status}
    </span>
  );
}
