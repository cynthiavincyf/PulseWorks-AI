import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ConfirmDialog({
  open,
  title = "Are you sure?",
  message,
  confirmText = "Delete",
  loading = false,
  onConfirm,
  onCancel,
}) {
  // Close with the Escape key
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="w-full max-w-md border border-[#CFC2B9] bg-[#FAF8F5] p-6 shadow-xl"
      >
        <h2 id="confirm-title" className="font-serif text-2xl text-[#292323]">
          {title}
        </h2>
        {message && <p className="mt-3 text-sm leading-6 text-[#746967]">{message}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" onClick={onCancel} disabled={loading} className="border-[#DED4CB]">
            Cancel
          </Button>
          <Button onClick={onConfirm} disabled={loading} className="bg-[#7B1D20] text-white hover:bg-[#641619]">
            {loading ? "Please wait..." : confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
}
