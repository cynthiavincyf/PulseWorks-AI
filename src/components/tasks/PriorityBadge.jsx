const styles = {
  High: "border-[#7B1D20] text-[#7B1D20]",
  Medium: "border-[#C9892B] text-[#C9892B]",
  Low: "border-[#A69B93] text-[#A69B93]",
};

export default function PriorityBadge({ priority }) {
  return (
    <span
      className={`border-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
        styles[priority] ?? styles.Low
      }`}
    >
      {priority}
    </span>
  );
}
