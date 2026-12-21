"use client";

import React from "react";
import Link from "next/link";

export type JpButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "subtle";
export type JpButtonSize = "sm" | "md" | "lg";

export interface JpButtonProps {
  variant?: JpButtonVariant;
  size?: JpButtonSize;
  href?: string;
  external?: boolean;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  fullWidth?: boolean;
  ariaLabel?: string;
  ariaExpanded?: boolean;
  ariaControls?: string;
  ariaPressed?: boolean;
  title?: string;
  className?: string;
  children: React.ReactNode;
}

const VARIANT_STYLES: Record<JpButtonVariant, React.CSSProperties> = {
  primary: {
    backgroundColor: "var(--jp-blue)",
    color: "#F5F8FC",
    borderColor: "var(--jp-blue)",
  },
  secondary: {
    backgroundColor: "var(--jp-surface)",
    color: "var(--jp-text)",
    borderColor: "var(--jp-border)",
  },
  subtle: {
    backgroundColor: "var(--jp-blue-soft)",
    color: "var(--jp-blue-hi)",
    borderColor: "color-mix(in srgb, var(--jp-blue-hi) 26%, transparent)",
  },
  ghost: {
    backgroundColor: "transparent",
    color: "var(--jp-text-muted)",
    borderColor: "transparent",
  },
  danger: {
    backgroundColor: "var(--jp-error-soft)",
    color: "var(--jp-error)",
    borderColor: "color-mix(in srgb, var(--jp-error) 36%, transparent)",
  },
};

const VARIANT_CLASSES: Record<JpButtonVariant, string> = {
  primary: "hover:brightness-110",
  secondary: "hover:border-[var(--jp-border-strong)] hover:bg-[var(--jp-surface-hover)]",
  subtle: "hover:border-[var(--jp-border-strong)]",
  ghost: "hover:bg-[var(--jp-surface-hover)] hover:text-[var(--jp-text)]",
  danger: "hover:brightness-110",
};

const SIZE_CLASSES: Record<JpButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs gap-1.5 min-h-[44px] sm:min-h-[34px]",
  md: "px-4 py-2 text-sm gap-2 min-h-[44px] sm:min-h-[40px]",
  lg: "px-5 py-2.5 text-[15px] gap-2.5 min-h-[48px]",
};

export function JpButton({
  variant = "secondary",
  size = "md",
  href,
  external = false,
  onClick,
  disabled = false,
  type = "button",
  fullWidth = false,
  ariaLabel,
  ariaExpanded,
  ariaControls,
  ariaPressed,
  title,
  className = "",
  children,
}: JpButtonProps) {
  const base =
    "inline-flex items-center justify-center rounded-[6px] border font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--jp-blue-hi)] disabled:opacity-45 disabled:cursor-not-allowed";
  const classes = `${base} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? "w-full" : ""} ${className}`;
  const style = VARIANT_STYLES[variant];

  if (href && !disabled) {
    if (external) {
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={ariaLabel}
          title={title}
          className={classes}
          style={style}
        >
          {children}
        </a>
      );
    }
    return (
      <Link href={href} aria-label={ariaLabel} title={title} className={classes} style={style}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      aria-pressed={ariaPressed}
      title={title}
      className={classes}
      style={style}
    >
      {children}
    </button>
  );
}
