import { AlertCircle, Inbox, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LoadingState({ text = "Loading..." }) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#E5DDD5] bg-white py-16 text-sm text-[#776D68] shadow-2xs"
    >
      <Loader2 className="animate-spin text-[#7B1D20]" size={24} />
      <span>{text}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="rounded-2xl border border-red-200 bg-red-50/90 p-8 text-center">
      <AlertCircle size={22} className="mx-auto mb-2.5 text-red-700" />
      <p className="text-sm font-medium text-red-800">{message}</p>
      {onRetry && (
        <Button onClick={onRetry} className="mt-4 rounded-lg bg-[#7B1D20] text-white hover:bg-[#641619]">
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ message, children }) {
  return (
    <div className="rounded-2xl border border-[#E5DDD5] bg-white px-6 py-16 text-center text-sm text-[#776D68] shadow-2xs">
      <Inbox size={26} className="mx-auto mb-3 text-[#B8AAA3]" />
      <p>{message}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}
