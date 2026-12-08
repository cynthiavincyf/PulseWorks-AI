import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4EFEA] px-6">
      <div className="animate-page-enter w-full max-w-lg rounded-2xl border border-[#E5DDD5] bg-white p-10 text-center shadow-sm">
        <p className="inline-block rounded-full bg-[#7B1D20]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7B1D20]">
          Error 404
        </p>
        <h1 className="mt-5 font-serif text-5xl text-[#292323]">
          Page not <span className="italic text-[#7B1D20]">found.</span>
        </h1>
        <p className="mt-4 text-sm leading-7 text-[#776D68]">
          The page you are looking for does not exist or has been moved.
        </p>
        <Button asChild className="mt-8 h-11 rounded-lg bg-[#7B1D20] px-7 text-white shadow-xs hover:bg-[#641619]">
          <Link to="/">
            <ArrowLeft size={16} className="mr-2" /> Back to home
          </Link>
        </Button>
      </div>
    </div>
  );
}
