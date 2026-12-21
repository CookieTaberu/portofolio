import { RubyText } from "./RubyText";

export interface SectionHeaderProps {
  index: string;
  eyebrow: string;
  jpEyebrow?: string;
  title: string;
  subtitle?: string;
  compact?: boolean;
  className?: string;
}

export function SectionHeader({
  index,
  eyebrow,
  jpEyebrow,
  title,
  subtitle,
  compact = false,
  className,
}: SectionHeaderProps) {
  return (
    <header className={className}>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <span
          className="font-mono text-xs font-medium leading-none text-sea select-none"
          aria-hidden="true"
        >
          +
        </span>
        <span className="font-mono text-[11px] tabular-nums tracking-[0.15em] text-sea">
          {index}
        </span>
        <span className="font-mono text-[11px] text-subtle" aria-hidden="true">
          //
        </span>
        <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-muted">
          <RubyText text={eyebrow} />
        </span>
        {jpEyebrow ? (
          <span className="inline-flex min-w-0 items-center gap-2 font-mono text-[11px] tracking-[0.04em] text-subtle">
            <span aria-hidden="true">·</span>
            <span className="min-w-0 break-words">
              <RubyText text={jpEyebrow} />
            </span>
          </span>
        ) : null}
        <span className="h-px min-w-6 flex-1 bg-line" aria-hidden="true" />
      </div>
      <h2
        className={[
          "mt-3 font-serif font-normal leading-[1.14] tracking-[-0.018em] text-ink",
          compact ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl",
        ].join(" ")}
      >
        <RubyText text={title} />
      </h2>
      {subtitle ? (
        <p
          className={[
            "mt-2.5 leading-relaxed text-muted",
            compact ? "text-sm" : "max-w-2xl text-sm sm:text-[15px]",
          ].join(" ")}
        >
          <RubyText text={subtitle} />
        </p>
      ) : null}
    </header>
  );
}
