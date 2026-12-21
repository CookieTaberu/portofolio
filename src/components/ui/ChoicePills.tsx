"use client";

import { RubyText, stripRuby } from "./RubyText";

export interface ChoicePillOption<T extends string> {
  value: T;
  label: string;
}

export interface ChoicePillsProps<T extends string> {
  options: ReadonlyArray<ChoicePillOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}

export function ChoicePills<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: ChoicePillsProps<T>) {
  const classes = ["flex flex-wrap items-center gap-2", className]
    .filter(Boolean)
    .join(" ");

  return (
    <div role="group" aria-label={stripRuby(ariaLabel)} className={classes}>
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            className={[
              "cursor-pointer rounded-sm border px-3 py-1.5 font-mono text-[11px] tracking-[0.04em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea",
              isActive
                ? "border-strong bg-ink text-paper"
                : "border-line bg-card text-muted hover:border-strong hover:text-ink",
            ].join(" ")}
          >
            <RubyText text={option.label} />
          </button>
        );
      })}
    </div>
  );
}
