const styles = {
  High: {
    pill: "border-[#7B1D20]/25 bg-[#7B1D20]/8 text-[#7B1D20]",
    dot: "bg-[#7B1D20]",
  },
  Medium: {
    pill: "border-amber-300/70 bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
  },
  Low: {
    pill: "border-[#D5CBC3] bg-[#F6F2ED] text-[#6D625E]",
    dot: "bg-[#9A8F8A]",
  },
};

export default function PriorityBadge({ priority }) {
  const tone = styles[priority] ?? styles.Low;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${tone.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      {priority}
    </span>
  );
}
