export default function PageHeader({ eyebrow, title, accent, description, children }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-[#9A7770]">
            {eyebrow}
          </p>
        )}
        <h1 className="font-serif text-4xl text-[#292323] sm:text-5xl">
          {title}
          {accent && <span className="italic text-[#7B1D20]"> {accent}</span>}
        </h1>
        {description && <p className="mt-3 text-sm text-[#82756F]">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </div>
  );
}
