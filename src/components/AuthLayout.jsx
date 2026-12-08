import { Link } from "react-router-dom";
import { Sparkles, ArrowLeft } from "lucide-react";
import LeafBackground from "@/components/LeafBackground";

/**
 * Shared shell for Login, Register and Forgot Password.
 */
export default function AuthLayout({
  eyebrow,
  title,
  description,
  footer,
  minHeight = "md:min-h-[650px]",
  children,
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F4EFEA] px-4 py-10 text-[#292323]">
      <LeafBackground />
      <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-[#7B1D20]/8 blur-3xl" />

      <div className="animate-page-enter relative z-10 grid w-full max-w-5xl overflow-hidden rounded-3xl border border-[#E5DDD5] bg-white shadow-2xl shadow-[#4A1C1E]/10 md:grid-cols-2">
        {/* Left Editorial Panel */}
        <div
          className={`relative flex min-h-[300px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#7B1D20] via-[#6D181B] to-[#4A0F12] p-9 text-[#FAF5EF] md:p-12 ${minHeight}`}
        >
          <div className="pointer-events-none absolute -right-20 top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-10 top-36 h-52 w-52 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-white/5" />

          <Link to="/" className="group relative z-10 inline-flex w-fit items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-white/10 shadow-inner transition group-hover:bg-white/20">
              <Sparkles size={21} />
            </div>
            <span className="text-xl font-bold tracking-tight">
              PulseWorks <span className="text-[#E8C8B9]">AI</span>
            </span>
          </Link>

          <div className="relative z-10 my-10">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E8C8B9]">
              {eyebrow}
            </p>
            <h1 className="font-serif text-4xl leading-tight md:text-5xl">
              {title}
            </h1>
            <p className="mt-5 max-w-sm text-sm leading-7 text-[#F0DCD5]/85">
              {description}
            </p>
          </div>

          <div className="relative z-10">
            <div className="mb-5 h-px w-full bg-white/15" />
            {footer}
            <p className="mt-8 text-xs tracking-wide text-[#F0DCD5]/55">
              © {new Date().getFullYear()} PulseWorks AI
            </p>
          </div>
        </div>

        {/* Right Panel */}
        <div className="flex items-center justify-center bg-white px-6 py-12 md:px-12">
          <div className="w-full max-w-sm">
            {children}

            <Link
              to="/"
              className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl py-2 text-sm text-[#887A74] transition hover:bg-[#F4EFEA] hover:text-[#7B1D20]"
            >
              <ArrowLeft size={15} />
              Back to home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
