import React from "react";

export interface MyGoEmblemProps {
  className?: string;
  size?: number;
  ariaHidden?: boolean;
}

export function MyGoEmblem({
  className = "",
  size = 28,
  ariaHidden = true,
}: MyGoEmblemProps) {
  const width = Math.round(size * 1.45);
  return (
    <svg
      width={width}
      height={size}
      viewBox="0 0 44 30"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden={ariaHidden}
      focusable="false"
    >
      {/* Slanted 5-bar !!!!! mark in Rain-Sky Blue */}
      <g fill="var(--mygo-blue)">
        <polygon points="8.5,3 11.9,3 9.2,21 5.8,21" />
        <polygon points="15.0,3 18.4,3 15.7,21 12.3,21" />
        <polygon points="21.5,3 24.9,3 22.2,21 18.8,21" />
        <polygon points="28.0,3 31.4,3 28.7,21 25.3,21" />
        <polygon points="34.5,3 37.9,3 35.2,21 31.8,21" />
        <polygon points="5.2,23.5 8.6,23.5 8.1,26.8 4.7,26.8" />
        <polygon points="11.7,23.5 15.1,23.5 14.6,26.8 11.2,26.8" />
        <polygon points="18.2,23.5 21.6,23.5 21.1,26.8 17.7,26.8" />
        <polygon points="24.7,23.5 28.1,23.5 27.6,26.8 24.2,26.8" />
        <polygon points="31.2,23.5 34.6,23.5 34.1,26.8 30.7,26.8" />
      </g>
      {/* Subtle Starlight Rose dot */}
      <circle cx="40.5" cy="6.2" r="2.1" fill="var(--bandori-rose)" />
    </svg>
  );
}
