import Link from "next/link";
import type { PortalTone } from "@/types/portfolio";
import { RubyText } from "./RubyText";

export interface DirectoryTileProps {
  code: string;
  label: string;
  sub: string;
  href: string;
  external?: boolean;
  tone?: PortalTone;
  className?: string;
}

const codeToneClasses: Record<PortalTone, string> = {
  mygo: "text-mygo",
  aobuta: "text-aobuta-blue",
  rose: "text-rose",
  enoden: "text-enoden",
};

const hoverBorderClasses: Record<PortalTone, string> = {
  mygo: "hover:border-mygo/60",
  aobuta: "hover:border-aobuta-blue/60",
  rose: "hover:border-rose/60",
  enoden: "hover:border-enoden/60",
};

export function DirectoryTile({
  code,
  label,
  sub,
  href,
  external = false,
  tone = "mygo",
  className,
}: DirectoryTileProps) {
  const classes = [
    "group border border-line bg-paper/65 hover:border-strong hover:bg-surface/40 p-3.5 transition-colors flex flex-col justify-between gap-2 min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea",
    hoverBorderClasses[tone],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const inner = (
    <>
      <div className="flex items-center justify-between gap-2 min-w-0">
        <span
          className={[
            "font-mono text-[10.5px] uppercase tracking-[0.08em]",
            codeToneClasses[tone],
          ].join(" ")}
        >
          {code}
        </span>
        <span
          aria-hidden="true"
          className="font-mono text-xs text-subtle transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-ink"
        >
          {external ? "↗" : "→"}
        </span>
      </div>

      <div className="space-y-1 min-w-0">
        <div className="font-serif text-[15.5px] leading-snug text-ink">
          <RubyText text={label} />
        </div>
        <p className="text-xs text-muted leading-snug">
          <RubyText text={sub} />
        </p>
      </div>
    </>
  );

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
      >
        {inner}
      </a>
    );
  }

  return (
    <Link href={href} className={classes}>
      {inner}
    </Link>
  );
}
