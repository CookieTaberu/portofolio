"use client";

import React from "react";
import { Button } from "./Button";

export interface DisclosurePanelProps {
  triggerLabel: string;
  expandedLabel?: string;
  defaultOpen?: boolean;
  variant?: "secondary" | "ghost";
  children: React.ReactNode;
  className?: string;
  panelClassName?: string;
}

export function DisclosurePanel({
  triggerLabel,
  expandedLabel,
  defaultOpen = false,
  variant = "secondary",
  children,
  className = "",
  panelClassName = "",
}: DisclosurePanelProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const panelId = React.useId();

  return (
    <div className={className}>
      <Button
        variant={variant}
        size="sm"
        onClick={() => setOpen((prev) => !prev)}
        ariaExpanded={open}
        ariaControls={panelId}
      >
        <span
          className="font-mono text-[11px] leading-none"
          aria-hidden="true"
        >
          {open ? "−" : "+"}
        </span>
        <span>{open && expandedLabel ? expandedLabel : triggerLabel}</span>
      </Button>
      {open ? (
        <div
          id={panelId}
          className={`mt-2.5 rounded-[4px] border border-line bg-surface/60 p-3.5 text-sm text-ink ${panelClassName}`}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
