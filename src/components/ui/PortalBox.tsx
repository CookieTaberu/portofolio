import type React from "react";
import type { PortalTone } from "@/types/portfolio";
import { RubyText } from "./RubyText";

export interface PortalBoxProps {
  code: string;
  title: string;
  tone?: PortalTone;
  badge?: string;
  children: React.ReactNode;
  className?: string;
}

const accentBorderClasses: Record<PortalTone, string> = {
  mygo: "border-l-mygo",
  aobuta: "border-l-aobuta-blue",
  rose: "border-l-rose",
  enoden: "border-l-enoden",
};

const codeToneClasses: Record<PortalTone, string> = {
  mygo: "text-mygo",
  aobuta: "text-aobuta-blue",
  rose: "text-rose",
  enoden: "text-enoden",
};

export function PortalBox({
  code,
  title,
  tone = "mygo",
  badge,
  children,
  className,
}: PortalBoxProps) {
  const classes = ["border border-line bg-card min-w-0", className]
    .filter(Boolean)
    .join(" ");

  return (
    <section className={classes}>
      <header
        className={[
          "border-b border-line border-l-[3px] bg-surface/40 px-4 sm:px-5 py-2.5 flex items-center justify-between gap-2 min-w-0",
          accentBorderClasses[tone],
        ].join(" ")}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={[
              "shrink-0 font-mono text-[10.5px] uppercase tracking-[0.08em]",
              codeToneClasses[tone],
            ].join(" ")}
          >
            {code}
          </span>
          <span aria-hidden="true" className="h-3 w-px shrink-0 bg-line" />
          <h2 className="truncate font-serif text-[15px] sm:text-base font-medium leading-snug text-ink">
            <RubyText text={title} />
          </h2>
        </div>

        {badge ? (
          <span className="shrink-0 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.06em] text-subtle">
            {badge}
          </span>
        ) : null}
      </header>

      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}
