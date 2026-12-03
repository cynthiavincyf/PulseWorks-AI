import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F5] px-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#7B1D20]">
        Error 404
      </p>
      <h1 className="mt-4 font-serif text-5xl text-[#292323]">
        Page not <span className="italic text-[#7B1D20]">found.</span>
      </h1>
      <p className="mt-4 max-w-md text-sm leading-7 text-[#776D68]">
        The page you are looking for does not exist or has been moved.
      </p>
      <Button asChild className="mt-8 h-12 bg-[#7B1D20] px-8 text-white hover:bg-[#641619]">
        <Link to="/">Back to home</Link>
      </Button>
    </div>
  );
}