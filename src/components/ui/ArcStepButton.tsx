"use client";

export interface ArcStepButtonProps {
  volume: string;
  title: string;
  jpTitle?: string;
  motif?: string;
  active?: boolean;
  onClick: () => void;
  className?: string;
}

export function ArcStepButton({
  volume,
  title,
  jpTitle,
  motif,
  active = false,
  onClick,
  className,
}: ArcStepButtonProps) {
  const classes = [
    "group flex min-h-[5.5rem] w-full cursor-pointer flex-col justify-between gap-2.5 rounded-sm border px-3.5 py-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea",
    active
      ? "border-strong bg-card shadow-[inset_0_2px_0_0_var(--accent-sea)]"
      : "border-line bg-card/80 hover:border-strong hover:bg-card",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={classes}
    >
      <span className="flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="inline-flex shrink-0 items-center gap-1.5">
          <span
            className={[
              "font-mono text-[10px] leading-none transition-colors duration-150",
              active ? "text-sea" : "text-subtle group-hover:text-ink",
            ].join(" ")}
            aria-hidden="true"
          >
            {active ? "●" : "○"}
          </span>
          <span
            className={[
              "font-mono text-[10px] font-medium uppercase tabular-nums tracking-[0.08em] transition-colors duration-150",
              active ? "text-sea" : "text-muted group-hover:text-ink",
            ].join(" ")}
          >
            {volume}
          </span>
        </span>
        {motif ? (
          <span className="ml-auto text-right font-mono text-[10px] leading-tight tracking-[0.02em] text-subtle">
            {motif}
          </span>
        ) : null}
      </span>

      <span className="flex w-full flex-col gap-1">
        <span className="text-left font-serif text-[15px] leading-snug text-ink">
          {title}
        </span>
        {jpTitle ? (
          <span className="text-left font-mono text-[10px] leading-snug tracking-[0.06em] text-subtle">
            {jpTitle}
          </span>
        ) : null}
      </span>
    </button>
  );
}
