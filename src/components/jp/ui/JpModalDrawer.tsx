"use client";

import React, { useEffect, useRef } from "react";
import { IconX } from "./JpIcons";

export interface JpModalDrawerProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  side?: "left" | "right" | "bottom";
  widthClass?: string;
  ariaLabel?: string;
  children: React.ReactNode;
}

/**
 * Accessible slide-over drawer / sheet used for inline reading word lookups
 * and the responsive mobile navigation sidebar.
 */
export function JpModalDrawer({
  open,
  onClose,
  title,
  subtitle,
  side = "right",
  widthClass = "w-[min(92vw,380px)]",
  ariaLabel,
  children,
}: JpModalDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    // Focus panel for keyboard users without jumping scroll
    const timer = window.setTimeout(() => {
      panelRef.current?.focus({ preventScroll: true });
    }, 10);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      window.clearTimeout(timer);
    };
  }, [open, onClose]);

  if (!open) return null;

  const sidePosition =
    side === "left"
      ? "inset-y-0 left-0 border-r"
      : side === "bottom"
        ? "inset-x-0 bottom-0 max-h-[85vh] border-t rounded-t-[12px]"
        : "inset-y-0 right-0 border-l";

  const sizeClass = side === "bottom" ? "w-full" : `${widthClass} h-full`;

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel ?? title ?? "Panel"}
    >
      {/* Dimmed backdrop */}
      <div
        className="fixed inset-0"
        style={{ backgroundColor: "rgba(6, 10, 18, 0.62)" }}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        tabIndex={-1}
        className={`fixed z-10 flex flex-col overflow-hidden focus:outline-none ${sidePosition} ${sizeClass}`}
        style={{
          backgroundColor: "var(--jp-sidebar)",
          borderColor: "var(--jp-border)",
          color: "var(--jp-text)",
        }}
      >
        {(title || subtitle) && (
          <div
            className="flex items-start justify-between gap-3 border-b px-4 py-3.5 shrink-0"
            style={{ borderColor: "var(--jp-border)" }}
          >
            <div className="min-w-0">
              {title && (
                <h2
                  className="truncate text-sm font-semibold"
                  style={{ color: "var(--jp-text)" }}
                >
                  {title}
                </h2>
              )}
              {subtitle && (
                <p
                  className="mt-0.5 truncate text-xs"
                  style={{ color: "var(--jp-text-muted)" }}
                >
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-transparent transition-colors hover:bg-[var(--jp-surface-hover)] cursor-pointer"
              style={{ color: "var(--jp-text-muted)" }}
            >
              <IconX className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
