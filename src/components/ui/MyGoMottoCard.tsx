import { RubyText } from "./RubyText";

export interface MyGoMottoCardProps {
  eyebrow: string;
  jpQuote: string;
  romaji: string;
  translation: string;
  note: string;
  className?: string;
}

export function MyGoMottoCard({
  eyebrow,
  jpQuote,
  romaji,
  translation,
  note,
  className,
}: MyGoMottoCardProps) {
  const classes = [
    "border border-line border-l-2 border-l-mygo bg-card overflow-hidden",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <figure className={classes}>
      <div className="bg-surface/35 border-b border-line px-5 py-2.5 flex items-center justify-between gap-3">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-mygo">
          <RubyText text={eyebrow} />
        </span>

        {/* Minimalist 5-bar slanted !!!!! emblem */}
        <svg
          aria-hidden="true"
          viewBox="0 0 56 22"
          fill="none"
          className="h-[18px] w-auto shrink-0"
        >
          <circle cx="3.5" cy="8.5" r="0.9" fill="var(--mygo-blue)" opacity="0.35" />
          <line
            x1="10.2"
            y1="13.5"
            x2="12.7"
            y2="4.5"
            stroke="var(--mygo-blue)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx="9" cy="17.6" r="1.15" fill="var(--mygo-blue)" />

          <line
            x1="19.2"
            y1="13.5"
            x2="22.1"
            y2="3"
            stroke="var(--mygo-blue)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx="18" cy="17.6" r="1.15" fill="var(--mygo-blue)" />

          <line
            x1="28.2"
            y1="13.5"
            x2="31.5"
            y2="1.8"
            stroke="var(--mygo-blue)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="27" cy="17.6" r="1.2" fill="var(--mygo-blue)" />

          <line
            x1="37.2"
            y1="13.5"
            x2="40.1"
            y2="3"
            stroke="var(--mygo-blue)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx="36" cy="17.6" r="1.15" fill="var(--mygo-blue)" />

          <line
            x1="46.2"
            y1="13.5"
            x2="48.7"
            y2="4.5"
            stroke="var(--mygo-blue)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx="45" cy="17.6" r="1.15" fill="var(--mygo-blue)" />
          <circle cx="52.5" cy="6.8" r="0.9" fill="var(--mygo-blue)" opacity="0.3" />
        </svg>
      </div>

      <div className="mygo-notebook-lines px-5 py-5 space-y-2.5">
        <blockquote className="font-serif text-xl sm:text-[1.35rem] leading-snug tracking-[0.04em] text-ink">
          「<RubyText text={jpQuote} />」
        </blockquote>

        <span aria-hidden="true" className="block h-[2px] w-10 bg-mygo/70" />

        <p className="font-serif italic text-xs tracking-[0.06em] text-mygo">
          {romaji}
        </p>

        <figcaption className="space-y-2.5">
          <p className="text-sm font-medium leading-relaxed text-ink/90">
            <RubyText text={translation} />
          </p>
          <p className="text-xs leading-relaxed text-muted">
            <RubyText text={note} />
          </p>
        </figcaption>
      </div>
    </figure>
  );
}
