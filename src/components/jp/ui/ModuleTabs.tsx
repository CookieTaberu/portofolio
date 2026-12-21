"use client";

import React from "react";

export interface ModuleTabItem<T extends string> {
  id: T;
  label: string;
  jpLabel?: string;
  count?: number;
  accentVar?: string;
}

export interface ModuleTabsProps<T extends string> {
  tabs: ModuleTabItem<T>[];
  activeId: T;
  onSelect: (id: T) => void;
  ariaLabel?: string;
  className?: string;
}

export function ModuleTabs<T extends string>({
  tabs,
  activeId,
  onSelect,
  ariaLabel = "Study modules",
  className = "",
}: ModuleTabsProps<T>) {
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = index;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    const target = tabs[nextIndex];
    if (target) {
      onSelect(target.id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex items-stretch gap-1 overflow-x-auto no-scrollbar shadow-[inset_0_-1px_0_var(--border-line)] ${className}`}
    >
      {tabs.map((tab, index) => {
        const isActive = tab.id === activeId;
        const accent = tab.accentVar ?? "var(--mygo-blue)";
        return (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={isActive}
            aria-controls={`panel-${tab.id}`}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onSelect(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            style={
              isActive
                ? { boxShadow: `inset 0 -2px 0 ${accent}` }
                : undefined
            }
            className={`inline-flex items-center gap-2 px-3.5 py-3 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-mygo ${
              isActive
                ? "text-ink"
                : "text-muted hover:text-ink hover:bg-surface/60"
            }`}
          >
            <span
              className="h-2 w-2 rounded-full shrink-0 transition-opacity"
              style={{
                backgroundColor: accent,
                opacity: isActive ? 1 : 0.45,
              }}
              aria-hidden="true"
            />
            <span>{tab.label}</span>
            {tab.jpLabel ? (
              <span
                className="font-jp text-xs text-subtle"
                lang="ja"
              >
                {tab.jpLabel}
              </span>
            ) : null}
            {typeof tab.count === "number" ? (
              <span
                className={`rounded-[3px] px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none ${
                  isActive
                    ? "bg-surface text-ink"
                    : "bg-surface/70 text-subtle"
                }`}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
