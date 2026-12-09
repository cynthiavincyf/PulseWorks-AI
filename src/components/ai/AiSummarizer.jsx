import { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowDownToLine, Check, Copy, Loader2, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { summarizeTask } from "@/services/aiService";
import { parseSummary } from "@/lib/parseSummary";

// These must match the limits in backend/config/aiConfig.js
const MIN_CHARS = 15;
const MAX_CHARS = 4000;
const COOLDOWN_SECONDS = 60;

/**
 * AI Task Auto-Summarizer
 *
 * Props:
 *  - text:         the description to summarise. Pass it when the component sits under a
 *                  description field. Leave it out to show its own text box.
 *  - onUseSummary: optional. Shows a "Use as description" button and calls it with the summary.
 *  - className:    optional extra classes for the outer box.
 */
export default function AiSummarizer({ text, onUseSummary, className = "" }) {
  const attached = typeof text === "string";
  const [ownText, setOwnText] = useState("");
  const source = attached ? text : ownText;
  const trimmed = source.trim();

  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0); // seconds left after a rate-limit response
  const [copied, setCopied] = useState(false);
  const [applied, setApplied] = useState(false);
  const latestRequest = useRef(0);

  // Counts the cooldown down once per second
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  // Editing the text clears an old error message (but not the rate-limit lock)
  useEffect(() => {
    setError("");
  }, [source]);

  const tooShort = trimmed.length < MIN_CHARS;
  const tooLong = trimmed.length > MAX_CHARS;
  const disabled = loading || cooldown > 0 || tooShort || tooLong;

  const handleSummarize = async () => {
    const requestId = ++latestRequest.current;
    setLoading(true);
    setError("");
    setApplied(false);

    try {
      const result = await summarizeTask(trimmed);
      if (requestId !== latestRequest.current) return; // a newer request replaced this one
      setSummary(result);
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(err.message);
      if (err.rateLimited) setCooldown(COOLDOWN_SECONDS);
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Could not copy. Select the text and copy it by hand.");
    }
  };

  const handleUse = () => {
    onUseSummary?.(summary);
    setApplied(true);
  };

  const parsed = summary ? parseSummary(summary) : null;

  const hint = loading
    ? "Reading your description..."
    : cooldown > 0
    ? `Rate limit reached. You can try again in ${cooldown}s.`
    : tooLong
    ? `Too long: ${trimmed.length}/${MAX_CHARS} characters.`
    : tooShort
    ? `Write at least ${MIN_CHARS} characters to summarise (${trimmed.length}/${MIN_CHARS}).`
    : "Creates a short objective and key activities.";

  return (
    <section
      className={`rounded-xl border border-[#E5DDD5] bg-[#FAF7F4] p-4 shadow-2xs sm:p-5 ${className}`}
      aria-label="AI task summarizer"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#7B1D20]/10 text-[#7B1D20]">
            <Sparkles size={16} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7B1D20]">
              AI auto-summarizer
            </p>
            <p className="text-xs text-[#82756F]" aria-live="polite">
              {hint}
            </p>
          </div>
        </div>

        <Button
          type="button"
          onClick={handleSummarize}
          disabled={disabled}
          className="h-10 rounded-lg bg-[#7B1D20] px-4 text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-[#641619] hover:shadow-sm disabled:translate-y-0"
        >
          {loading ? (
            <>
              <Loader2 size={16} className="mr-2 animate-spin" /> Summarizing...
            </>
          ) : (
            <>
              <Sparkles size={16} className="mr-2" /> Summarize with AI
            </>
          )}
        </Button>
      </div>

      {/* Own text box, shown only when no text is passed in */}
      {!attached && (
        <div className="mt-4">
          <label htmlFor="ai-source" className="sr-only">
            Task description to summarise
          </label>
          <textarea
            id="ai-source"
            value={ownText}
            onChange={(e) => setOwnText(e.target.value)}
            placeholder="Paste a task description here..."
            className="min-h-28 w-full resize-y rounded-lg border border-[#E5DDD5] bg-white p-3 text-sm text-[#292323] outline-none transition placeholder:text-[#A69B93] focus:ring-2 focus:ring-[#7B1D20]"
          />
        </div>
      )}

      {/* Loading placeholder */}
      {loading && (
        <div className="mt-4 space-y-2.5 rounded-xl border border-[#E5DDD5] bg-white p-4" role="status" aria-label="Generating summary">
          <div className="h-3 w-1/3 animate-pulse rounded-full bg-[#EDE6DF]" />
          <div className="h-3 w-11/12 animate-pulse rounded-full bg-[#EDE6DF]" />
          <div className="h-3 w-3/4 animate-pulse rounded-full bg-[#EDE6DF]" />
          <div className="h-3 w-2/3 animate-pulse rounded-full bg-[#EDE6DF]" />
        </div>
      )}

      {/* Error or rate-limit message */}
      {!loading && error && (
        <div
          role="alert"
          className={`mt-4 flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
            cooldown > 0
              ? "border-amber-200 bg-amber-50 text-amber-900"
              : "border-red-200 bg-red-50/90 text-red-800"
          }`}
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Result */}
      {!loading && parsed && (
        <div className="animate-page-enter mt-4 rounded-xl border border-[#E5DDD5] bg-white p-4 shadow-2xs sm:p-5">
          {parsed.raw ? (
            <p className="whitespace-pre-line text-sm leading-6 text-[#292323]">{parsed.raw}</p>
          ) : (
            <>
              {parsed.objective && (
                <>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7770]">
                    Objective
                  </p>
                  <p className="mt-1.5 font-serif text-xl leading-snug tracking-tight text-[#292323]">
                    {parsed.objective}
                  </p>
                </>
              )}
              {parsed.activities.length > 0 && (
                <>
                  <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7770]">
                    Key activities
                  </p>
                  <ul className="mt-2.5 space-y-2">
                    {parsed.activities.map((item, i) => (
                      <li
                        key={item}
                        style={{ animationDelay: `${120 + i * 90}ms` }}
                        className="animate-page-enter flex gap-2.5 text-sm leading-6 text-[#443532]"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7B1D20]" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#EDE6DF] pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleCopy}
              className="h-9 rounded-lg border-[#DED4CB] bg-white px-3 text-[#443532] hover:bg-[#F0EBE5]"
            >
              {copied ? <Check size={15} className="mr-1.5" /> : <Copy size={15} className="mr-1.5" />}
              {copied ? "Copied" : "Copy"}
            </Button>

            {onUseSummary && (
              <Button
                type="button"
                variant="outline"
                onClick={handleUse}
                disabled={applied}
                className="h-9 rounded-lg border-[#7B1D20] bg-white px-3 text-[#7B1D20] hover:bg-[#7B1D20]/10"
              >
                {applied ? <Check size={15} className="mr-1.5" /> : <ArrowDownToLine size={15} className="mr-1.5" />}
                {applied ? "Added to description" : "Use as description"}
              </Button>
            )}

            <span className="ml-auto text-[11px] text-[#A69B93]">AI-generated, please review</span>
          </div>
        </div>
      )}
    </section>
  );
}