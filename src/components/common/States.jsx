import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LoadingState({ text = "Loading..." }) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-3 border border-[#CFC2B9] bg-white py-16 text-[#776D68]"
    >
      <Loader2 className="animate-spin text-[#7B1D20]" size={22} />
      {text}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="border border-red-200 bg-red-50 p-6 text-center">
      <p className="text-sm text-red-800">{message}</p>
      {onRetry && (
        <Button onClick={onRetry} className="mt-4 bg-[#7B1D20] text-white hover:bg-[#641619]">
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ message, children }) {
  return (
    <div className="border border-[#CFC2B9] bg-white py-16 text-center text-[#776D68]">
      <p>{message}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
