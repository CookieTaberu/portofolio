"use client";

import type React from "react";
import { useRef } from "react";
import { RubyText, stripRuby } from "./RubyText";

export interface FilterTabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export interface FilterTabsProps<T extends string> {
  options: ReadonlyArray<FilterTabOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}

export function FilterTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: FilterTabsProps<T>) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (options.length === 0) return;

    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % options.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + options.length) % options.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = options.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const target = options[nextIndex];
      if (target) {
        onChange(target.value);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  }

  const classes = [
    "no-scrollbar flex items-center gap-3.5 sm:gap-4 overflow-x-auto shadow-[inset_0_-1px_0_0_var(--border-line)]",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div role="tablist" aria-label={stripRuby(ariaLabel)} className={classes}>
      {options.map((option, index) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={[
              "inline-flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-0.5 pb-2.5 pt-1 font-sans text-[13px] sm:text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sea",
              isActive
                ? "border-strong text-ink"
                : "border-transparent text-muted hover:border-line hover:text-ink",
            ].join(" ")}
          >
            <span>
              <RubyText text={option.label} />
            </span>
            {typeof option.count === "number" ? (
              <span
                className={[
                  "font-mono text-[11px] tabular-nums transition-colors duration-150",
                  isActive ? "text-sea" : "text-subtle",
                ].join(" ")}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
