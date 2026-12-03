const styles = {
  Pending: "bg-[#E5DDD5] text-[#625758]",
  "In Progress": "bg-[#7B1D20]/10 text-[#7B1D20]",
  Completed: "bg-[#7B1D20] text-white",
};

export default function StatusBadge({ status }) {
  return (
    <span className={`px-3 py-1 text-xs ${styles[status] ?? styles.Pending}`}>
      {status}
    </span>
  );
}
