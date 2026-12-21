"use client";

import type React from "react";
import { useId, useState } from "react";
import { Button } from "./Button";
import { RubyText } from "./RubyText";

export interface DisclosurePanelProps {
  triggerLabel: string;
  openTriggerLabel?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function DisclosurePanel({
  triggerLabel,
  openTriggerLabel,
  defaultOpen = false,
  children,
  className,
}: DisclosurePanelProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const panelId = useId();

  const currentLabel =
    isOpen && openTriggerLabel ? openTriggerLabel : triggerLabel;

  return (
    <div className={className}>
      <Button
        variant="ghost"
        size="sm"
        ariaExpanded={isOpen}
        ariaControls={panelId}
        onClick={() => setIsOpen((prev) => !prev)}
        className="-ml-3 font-mono text-[11px] uppercase tracking-[0.08em]"
      >
        <span className="text-sea" aria-hidden="true">
          {isOpen ? "−" : "+"}
        </span>
        <span>
          <RubyText text={currentLabel} />
        </span>
      </Button>
      {isOpen ? (
        <div
          id={panelId}
          className="mt-2.5 rounded-sm border border-line border-l-2 border-l-sea bg-surface px-4 py-3 text-sm leading-relaxed text-muted"
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
