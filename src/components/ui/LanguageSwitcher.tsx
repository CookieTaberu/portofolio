"use client";

export interface LanguageSwitcherProps {
  value: "en" | "id" | "ja";
  onChange: (locale: "en" | "id" | "ja") => void;
  className?: string;
}

const OPTIONS: ReadonlyArray<{
  value: "en" | "id" | "ja";
  label: string;
  title: string;
}> = [
  { value: "id", label: "ID", title: "Bahasa Indonesia" },
  { value: "en", label: "EN", title: "English" },
  { value: "ja", label: "JP", title: "日本語" },
];

export function LanguageSwitcher({
  value,
  onChange,
  className,
}: LanguageSwitcherProps) {
  const classes = [
    "inline-flex shrink-0 items-stretch overflow-hidden rounded-sm border border-line bg-card",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div role="group" aria-label="Select language" className={classes}>
      {OPTIONS.map((opt, index) => {
        const isActive = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            title={opt.title}
            aria-label={opt.title}
            aria-pressed={isActive}
            onClick={() => onChange(opt.value)}
            className={[
              "cursor-pointer px-2 py-1.5 font-mono text-[11px] uppercase leading-none tracking-[0.1em] transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sea",
              index > 0 ? "border-l border-line" : "",
              isActive
                ? "bg-ink text-paper"
                : "text-muted hover:bg-surface hover:text-ink",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
