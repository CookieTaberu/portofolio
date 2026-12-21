import Link from "next/link";
import { RubyText } from "./RubyText";

export interface NavStopButtonProps {
  code: string;
  label: string;
  href: string;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}

export function NavStopButton({
  code,
  label,
  href,
  active = false,
  onClick,
  className,
}: NavStopButtonProps) {
  const classes = [
    "group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm px-2 py-1.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea",
    active ? "text-ink" : "text-muted hover:text-ink",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "location" : undefined}
      className={classes}
    >
      <span
        className={[
          "font-mono text-[10px] leading-none transition-colors duration-150",
          active ? "text-sea" : "text-subtle group-hover:text-ink",
        ].join(" ")}
        aria-hidden="true"
      >
        {active ? "●" : "○"}
      </span>
      <span className="font-mono text-[10px] tabular-nums tracking-[0.06em] text-subtle transition-colors duration-150 group-hover:text-sea">
        {code}
      </span>
      <span className="font-sans text-xs font-medium tracking-[0.01em]">
        <RubyText text={label} />
      </span>
    </Link>
  );
}
