export default function PageHeader({ eyebrow, title, accent, description, children }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DDD5] pb-6">
      <div>
        {eyebrow && (
          <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A7770]">
            <span className="inline-block h-px w-4 bg-[#7B1D20]" />
            {eyebrow}
          </p>
        )}
        <h1 className="font-serif text-4xl tracking-tight text-[#292323] sm:text-5xl">
          {title}
          {accent && <span className="italic text-[#7B1D20]"> {accent}</span>}
        </h1>
        {description && <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#746967]">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </div>
  );
}
