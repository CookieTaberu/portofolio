import Link from "next/link";
import type React from "react";

export interface ButtonProps {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md";
  href?: string;
  external?: boolean;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  ariaLabel?: string;
  ariaExpanded?: boolean;
  ariaControls?: string;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}

const variantClasses: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "border border-ink bg-ink text-paper hover:border-sea hover:bg-sea active:opacity-90",
  secondary:
    "border border-line bg-card text-ink hover:border-strong hover:bg-surface active:bg-surface",
  ghost:
    "border border-transparent bg-transparent text-muted hover:bg-surface hover:text-ink active:bg-surface",
};

const sizeClasses: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "gap-1.5 px-3 py-1.5 text-xs",
  md: "gap-2 px-4 py-2 text-sm",
};

const baseClasses =
  "inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-sm font-sans font-medium leading-none tracking-[0.01em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea disabled:pointer-events-none disabled:opacity-45";

export function Button({
  variant = "secondary",
  size = "md",
  href,
  external = false,
  onClick,
  type = "button",
  ariaLabel,
  ariaExpanded,
  ariaControls,
  disabled = false,
  className,
  children,
}: ButtonProps) {
  const classes = [
    baseClasses,
    variantClasses[variant],
    sizeClasses[size],
    disabled && href ? "pointer-events-none opacity-45" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (href) {
    if (external) {
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={disabled ? (e) => e.preventDefault() : onClick}
          aria-label={ariaLabel}
          aria-expanded={ariaExpanded}
          aria-controls={ariaControls}
          aria-disabled={disabled || undefined}
          tabIndex={disabled ? -1 : undefined}
          className={classes}
        >
          {children}
        </a>
      );
    }

    return (
      <Link
        href={href}
        onClick={disabled ? (e) => e.preventDefault() : onClick}
        aria-label={ariaLabel}
        aria-expanded={ariaExpanded}
        aria-controls={ariaControls}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : undefined}
        className={classes}
      >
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
      className={classes}
    >
      {children}
    </button>
  );
}
