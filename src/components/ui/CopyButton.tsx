"use client";

import { useEffect, useRef, useState } from "react";
import { Button, type ButtonProps } from "./Button";

export interface CopyButtonProps {
  value: string;
  label?: string;
  copiedLabel?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
}

function fallbackCopyText(text: string): boolean {
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  variant = "secondary",
  size = "md",
  className,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  async function handleCopy() {
    let success = false;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        success = true;
      } else {
        success = fallbackCopyText(value);
      }
    } catch {
      success = fallbackCopyText(value);
    }

    if (!success) {
      return;
    }

    setCopied(true);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setCopied(false);
    }, 2000);
  }

  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={handleCopy}
        ariaLabel={copied ? `${copiedLabel}: ${value}` : `${label}: ${value}`}
        className={className}
      >
        <span
          className={[
            "inline-block h-1.5 w-1.5 rounded-full transition-colors duration-150",
            copied ? "bg-sea" : "border border-current bg-transparent",
          ].join(" ")}
          aria-hidden="true"
        />
        <span>{copied ? copiedLabel : label}</span>
      </Button>
      <span className="sr-only" aria-live="polite">
        {copied ? `${copiedLabel} to clipboard` : ""}
      </span>
    </>
  );
}
