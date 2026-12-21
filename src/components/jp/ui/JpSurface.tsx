import React from "react";

export type JpSurfaceTone = "default" | "sidebar" | "deep" | "notebook";
export type JpSurfacePadding = "none" | "sm" | "md" | "lg";

export interface JpSurfaceProps {
  tone?: JpSurfaceTone;
  padding?: JpSurfacePadding;
  as?: "div" | "section" | "article" | "aside";
  className?: string;
  children: React.ReactNode;
}

const TONE_STYLES: Record<JpSurfaceTone, React.CSSProperties> = {
  default: {
    backgroundColor: "var(--jp-surface)",
    borderColor: "var(--jp-border)",
  },
  sidebar: {
    backgroundColor: "var(--jp-sidebar)",
    borderColor: "var(--jp-border)",
  },
  deep: {
    backgroundColor: "var(--jp-surface-deep)",
    borderColor: "var(--jp-border)",
  },
  notebook: {
    backgroundColor: "var(--jp-surface)",
    borderColor: "var(--jp-border)",
  },
};

const PADDING_CLASSES: Record<JpSurfacePadding, string> = {
  none: "",
  sm: "p-3.5 sm:p-4",
  md: "p-4 sm:p-5",
  lg: "p-5 sm:p-6 lg:p-7",
};

/**
 * Restrained editorial container with a single 1px hairline border.
 * Avoid nesting surfaces inside surfaces — use hairline dividers inside instead.
 */
export function JpSurface({
  tone = "default",
  padding = "md",
  as: Tag = "div",
  className = "",
  children,
}: JpSurfaceProps) {
  return (
    <Tag
      className={`rounded-[8px] border ${PADDING_CLASSES[padding]} ${
        tone === "notebook" ? "jp-platform-notebook" : ""
      } ${className}`}
      style={TONE_STYLES[tone]}
    >
      {children}
    </Tag>
  );
}
