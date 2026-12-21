import React from "react";

interface IconProps {
  className?: string;
}

const baseProps = (className = "w-4 h-4") => ({
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className,
  "aria-hidden": true as const,
});

/** Original minimalist compass/guidepost mark for Michishirube (道標). */
export function CompassMark({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <circle cx="12" cy="12" r="9.25" strokeOpacity="0.45" />
      <path d="M12 2.75V5.25" strokeOpacity="0.7" />
      <path d="M12 18.75V21.25" strokeOpacity="0.45" />
      <path d="M2.75 12H5.25" strokeOpacity="0.45" />
      <path d="M18.75 12H21.25" strokeOpacity="0.45" />
      <path d="M12 6.2L14.1 12L12 17.8L9.9 12L12 6.2Z" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconHome({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-5v-5.5h-4V20H5a1 1 0 0 1-1-1v-8.5Z" />
    </svg>
  );
}

export function IconPath({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <circle cx="6" cy="18" r="2.2" />
      <circle cx="18" cy="6" r="2.2" />
      <path d="M8 16.5C11 14 10 10 16 7.5" />
    </svg>
  );
}

export function IconKana({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M5 7h14" />
      <path d="M11 4.5v13c0 1.5 1.2 2.5 2.8 2.5" />
      <path d="M15.5 11.5c-1.5 4.2-4.8 7-8.2 7-1.6 0-2.6-1-2.6-2.4 0-2.4 2.7-4.8 7.2-5.4 3.4-.5 6.4 1 6.4 3.8 0 2.5-1.9 4.5-4.8 5" />
    </svg>
  );
}

export function IconKanji({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <rect x="4" y="4" width="16" height="16" rx="2" strokeOpacity="0.4" />
      <path d="M12 4v16" strokeOpacity="0.25" strokeDasharray="2 2" />
      <path d="M4 12h16" strokeOpacity="0.25" strokeDasharray="2 2" />
      <path d="M8 9h8M12 7v10M8.5 15.5h7" />
    </svg>
  );
}

export function IconGrid({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" />
    </svg>
  );
}

export function IconBook({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M5 4.5h9.5A2.5 2.5 0 0 1 17 7v12.5H7.5A2.5 2.5 0 0 0 5 22V4.5Z" />
      <path d="M17 7h2v12.5H7.5" />
      <path d="M8.5 9h5" />
      <path d="M8.5 12.5h4" />
    </svg>
  );
}

export function IconLayers({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M12 4 4 8l8 4 8-4-8-4Z" />
      <path d="m4 12.5 8 4 8-4" />
      <path d="m4 16.5 8 4 8-4" />
    </svg>
  );
}

export function IconFileText({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M6 3.5h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20V3.5Z" />
      <path d="M14 3.5v4h4" />
      <path d="M9 12h6M9 15.5h6M9 8.5h2" />
    </svg>
  );
}

export function IconEdit({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M4 20h4l10.2-10.2a2.1 2.1 0 0 0-3-3L5 17v3Z" />
      <path d="m13.5 8.5 3 3" />
    </svg>
  );
}

export function IconClock({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

export function IconCheckSquare({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <rect x="4" y="4" width="16" height="16" rx="2.5" />
      <path d="m8.2 12.3 2.6 2.6 5-5.3" />
    </svg>
  );
}

export function IconSearch({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="m15.5 15.5 4 4" />
    </svg>
  );
}

export function IconScan({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8" />
      <path d="M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8" />
      <path d="M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16" />
      <path d="M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" />
      <path d="M7.5 12h9" />
      <path d="M9.5 8.5h5" />
      <path d="M9.5 15.5h3" />
    </svg>
  );
}

export function IconRepeat({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="m17 3.5 3 3-3 3" />
      <path d="M4 11V8.5a2 2 0 0 1 2-2h14" />
      <path d="m7 20.5-3-3 3-3" />
      <path d="M20 13v2.5a2 2 0 0 1-2 2H4" />
    </svg>
  );
}

export function IconAlertCircle({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8v4.5" />
      <circle cx="12" cy="16" r="0.7" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconTrending({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M4 19h16" />
      <path d="m6 15 4-4 3.2 2.8L18.5 7.5" />
      <path d="M15 7.5h3.5V11" />
    </svg>
  );
}

export function IconSettings({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.5 1.5M16.5 16.5 18 18M18 6l-1.5 1.5M7.5 16.5 6 18" />
    </svg>
  );
}

export function IconShield({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M12 3.5 5 6.5v5.3c0 4.2 3 7.6 7 8.7 4-1.1 7-4.5 7-8.7V6.5l-7-3Z" />
      <path d="m9.2 12 2 2 3.8-4" />
    </svg>
  );
}

export function IconMenu({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M4 7h16M4 12h16M4 17h12" />
    </svg>
  );
}

export function IconX({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function IconChevronDown({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function IconChevronRight({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function IconChevronLeft({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="m15 6-6 6 6 6" />
    </svg>
  );
}

export function IconSun({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M18 6l-1.4 1.4M7.4 16.6 6 18" />
    </svg>
  );
}

export function IconMoon({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" />
    </svg>
  );
}

export function IconPlay({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M7.5 5.5 18 12 7.5 18.5V5.5Z" fill="currentColor" fillOpacity="0.18" />
    </svg>
  );
}

export function IconPause({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M8.5 5.5v13M15.5 5.5v13" strokeWidth="2.1" />
    </svg>
  );
}

export function IconReplay({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M5 12a7 7 0 1 0 2.1-5" />
      <path d="M5 4.5v3.8h3.8" />
    </svg>
  );
}

export function IconStepBack({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M7 6v12" />
      <path d="m17 6-7 6 7 6V6Z" fill="currentColor" fillOpacity="0.14" />
    </svg>
  );
}

export function IconStepForward({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M17 6v12" />
      <path d="m7 6 7 6-7 6V6Z" fill="currentColor" fillOpacity="0.14" />
    </svg>
  );
}

export function IconBookmark({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M6.5 4.5h11a.5.5 0 0 1 .5.5v15l-6-4-6 4V5a.5.5 0 0 1 .5-.5Z" />
    </svg>
  );
}

export function IconArrowLeft({ className }: IconProps) {
  return (
    <svg {...baseProps(className)}>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </svg>
  );
}
