import { useId } from "react";
import { RubyText } from "./RubyText";

export interface AoButaWordmarkProps {
  locale: "en" | "id" | "ja";
  name?: string;
  jpName?: string;
  definitionTerm: string;
  definitionBody: string;
  className?: string;
}

type GradKey = "vbr" | "vrb" | "hbr" | "hrb";

/** Alternation pattern: characters flip between Blue->Red and Red->Blue blends. */
const SEQUENCE: GradKey[] = ["vbr", "vrb", "hbr", "vrb", "hrb", "vbr", "hrb"];

/** Approximate serif advance widths (em) so per-character gradients line up. */
const LATIN_WIDTH: Record<string, number> = {
  T: 0.62,
  A: 0.7,
  K: 0.7,
  a: 0.46,
  t: 0.31,
  k: 0.52,
  s: 0.4,
  f: 0.32,
  r: 0.37,
  i: 0.28,
  n: 0.55,
  u: 0.55,
  d: 0.55,
  " ": 0.26,
};

const SERIF_FONT = "var(--font-newsreader), Georgia, 'Times New Roman', serif";
const MINCHO_FONT =
  "var(--font-mincho), 'Yu Mincho', 'Hiragino Mincho ProN', 'Noto Serif JP', serif";

interface Placed {
  ch: string;
  x: number;
  w: number;
}

interface Laid {
  items: Placed[];
  left: number;
  right: number;
}

function layout(
  text: string,
  size: number,
  tracking: number,
  cx: number,
  widthOf: (ch: string) => number,
): Laid {
  const chars = Array.from(text);
  const widths = chars.map((ch) => widthOf(ch) * size);
  const total =
    widths.reduce((sum, w) => sum + w, 0) + tracking * (chars.length - 1);
  const left = cx - total / 2;
  let cursor = left;
  const items = chars.map((ch, i) => {
    const w = widths[i];
    const placed = { ch, x: cursor + w / 2, w };
    cursor += w + tracking;
    return placed;
  });
  return { items, left, right: left + total };
}

const latinWidth = (ch: string) => LATIN_WIDTH[ch] ?? 0.5;
const kanaWidth = () => 0.92;

const r1 = (v: number) => Math.round(v * 10) / 10;

export function AoButaWordmark({
  locale,
  name = "Tatak Asfarian Kurniadi",
  jpName = "タタク・アスファリアン・クルニアディ",
  definitionTerm,
  definitionBody,
  className,
}: AoButaWordmarkProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const grad = (key: GradKey) => `url(#${uid}-${key})`;

  function renderGlyphs(
    laid: Laid,
    baseline: number,
    size: number,
    font: string,
    offset = 0,
    weight = 400,
  ) {
    let n = offset;
    return laid.items.map((item, i) => {
      if (item.ch === " ") return null;
      const key = SEQUENCE[n % SEQUENCE.length];
      n += 1;
      return (
        <text
          key={`${item.ch}-${i}`}
          x={r1(item.x)}
          y={baseline}
          textAnchor="middle"
          fontSize={size}
          fontWeight={weight}
          fill={grad(key)}
          style={{ fontFamily: font }}
        >
          {item.ch}
        </text>
      );
    });
  }

  const swashProps = {
    fill: "none",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  /** Spiral curl terminal that unwinds to the left of (x, y). */
  const curlLeft = (x: number, y: number, s = 1) =>
    `M${r1(x + 4 * s)},${r1(y + 2 * s)} C${r1(x - 10 * s)},${r1(y - 4 * s)} ${r1(x - 24 * s)},${r1(y + 6 * s)} ${r1(x - 18 * s)},${r1(y + 18 * s)} C${r1(x - 13 * s)},${r1(y + 27 * s)} ${r1(x - 1 * s)},${r1(y + 22 * s)} ${r1(x - 4 * s)},${r1(y + 13 * s)} C${r1(x - 6 * s)},${r1(y + 8 * s)} ${r1(x - 12 * s)},${r1(y + 10 * s)} ${r1(x - 11 * s)},${r1(y + 14 * s)}`;

  /** Foot curl that sweeps below the baseline and spirals in. */
  const curlFoot = (x: number, y: number, dir: 1 | -1) =>
    `M${r1(x)},${r1(y - 2)} C${r1(x + dir * 10)},${r1(y + 4)} ${r1(x + dir * 22)},${r1(y + 12)} ${r1(x + dir * 14)},${r1(y + 19)} C${r1(x + dir * 8)},${r1(y + 24)} ${r1(x - dir * 2)},${r1(y + 17)} ${r1(x + dir * 3)},${r1(y + 12)} C${r1(x + dir * 6)},${r1(y + 9)} ${r1(x + dir * 10)},${r1(y + 12)} ${r1(x + dir * 8)},${r1(y + 15)}`;

  /** Open calligraphic loop that trails left of a line, like the underswirl in the title card. */
  const loopLeft = (x: number, y: number) =>
    `M${r1(x + 44)},${r1(y + 12)} C${r1(x + 4)},${r1(y + 22)} ${r1(x - 30)},${r1(y + 4)} ${r1(x - 14)},${r1(y - 12)} C${r1(x - 4)},${r1(y - 21)} ${r1(x + 12)},${r1(y - 12)} ${r1(x + 6)},${r1(y - 4)}`;

  const diamond = (x: number, y: number, s = 1) =>
    `M${r1(x)},${r1(y)} L${r1(x + 3.4 * s)},${r1(y + 5 * s)} L${r1(x)},${r1(y + 12 * s)} L${r1(x - 3.4 * s)},${r1(y + 5 * s)} Z`;

  const isJa = locale === "ja";
  const ink = isJa ? renderJa() : renderLatin();

  function renderLatin() {
    const size = 92;
    const capH = size * 0.66;
    const track = 3;
    const by1 = 114;
    const by2 = 202;
    const line1 = layout("Tatak Asfarian", size, track, 380, latinWidth);
    const line2 = layout("Kurniadi", size, track, 404, latinWidth);
    const kata = layout("タタク・アスファリアン", 13, 8, 380, kanaWidth);

    const T = line1.items[0];
    const A = line1.items[6];
    const a1 = line1.items[1];
    const a2 = line1.items[12];
    const K = line2.items[0];
    const a3 = line2.items[5];

    const tLeft = T.x - T.w / 2 + 2;
    const aLeft = A.x - A.w * 0.5;
    const kRight = K.x + K.w * 0.48;
    const kLeft = K.x - K.w / 2;

    return (
      <>
        <g aria-hidden="true">
          {renderGlyphs(kata, 30, 13, MINCHO_FONT, 1, 400)}
        </g>
        {renderGlyphs(line1, by1, size, SERIF_FONT, 0)}
        {renderGlyphs(line2, by2, size, SERIF_FONT, 3)}
        <g {...swashProps} stroke={`url(#${uid}-sw1)`}>
          <path d={curlLeft(tLeft, by1 - capH + 2, 1)} />
          <path d={curlFoot(aLeft + 4, by1, -1)} />
        </g>
        <g {...swashProps} stroke={`url(#${uid}-sw2)`}>
          <path d={curlFoot(kRight, by2, 1)} />
          <path d={loopLeft(kLeft - 6, by2 - 6)} />
        </g>
        <g fill={`url(#${uid}-sw1)`} opacity="0.9">
          <path d={diamond(a1.x, by1 + 8)} />
          <path d={diamond(a2.x, by1 + 8)} />
        </g>
        <g fill={`url(#${uid}-sw2)`} opacity="0.9">
          <path d={diamond(a3.x, by2 + 9)} />
        </g>
      </>
    );
  }

  function renderJa() {
    const size = 58;
    const track = -2;
    const by1 = 96;
    const by2 = 168;
    const line1 = layout("タタク・アスファリアン", size, track, 380, kanaWidth);
    const line2 = layout("クルニアディ", size, track, 404, kanaWidth);
    const en = layout(name, 21, 7, 380, latinWidth);

    const ta = line1.items[0];
    const n = line1.items[10];
    const ku = line2.items[0];
    const di = line2.items[5];

    const nCurl = `M${r1(n.x - 0.2 * size)},${r1(by1 - 0.06 * size)} C${r1(n.x + 0.3 * size)},${r1(by1 - 0.2 * size)} ${r1(n.x + 0.52 * size)},${r1(by1 - 0.72 * size)} ${r1(n.x + 0.24 * size)},${r1(by1 - 1.06 * size)} C${r1(n.x + 0.15 * size)},${r1(by1 - 1.16 * size)} ${r1(n.x + 0.02 * size)},${r1(by1 - 1.08 * size)} ${r1(n.x + 0.07 * size)},${r1(by1 - 1.0 * size)}`;
    const taFoot = `M${r1(ta.x - 0.18 * size)},${r1(by1 + 0.02 * size)} C${r1(ta.x - 0.34 * size)},${r1(by1 + 0.14 * size)} ${r1(ta.x - 0.5 * size)},${r1(by1 + 0.3 * size)} ${r1(ta.x - 0.32 * size)},${r1(by1 + 0.4 * size)} C${r1(ta.x - 0.2 * size)},${r1(by1 + 0.46 * size)} ${r1(ta.x - 0.12 * size)},${r1(by1 + 0.3 * size)} ${r1(ta.x - 0.22 * size)},${r1(by1 + 0.26 * size)}`;

    return (
      <>
        {renderGlyphs(line1, by1, size, MINCHO_FONT, 0)}
        {renderGlyphs(line2, by2, size, MINCHO_FONT, 3)}
        {renderGlyphs(en, 216, 21, SERIF_FONT, 1)}
        <g {...swashProps} stroke={`url(#${uid}-sw1)`}>
          <path d={taFoot} />
          <path d={loopLeft(ku.x - ku.w / 2 - 4, by2 + 2)} />
        </g>
        <g {...swashProps} stroke={`url(#${uid}-sw2)`}>
          <path d={nCurl} />
          <path d={curlFoot(di.x + di.w * 0.34, by2 + 2, 1)} />
        </g>
      </>
    );
  }

  const classes = [
    "aobuta-title-surface border border-line px-4 py-6 sm:px-8 sm:py-9",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes}>
      <h1 className="m-0">
        <span className="sr-only">{name}</span>
        <svg
          viewBox="0 0 760 230"
          aria-hidden="true"
          focusable="false"
          className="mx-auto block h-auto w-full max-w-[760px] overflow-visible"
          data-jp-name={jpName}
        >
          <defs>
            <linearGradient id={`${uid}-vbr`} x1="0.3" y1="0" x2="0.7" y2="1">
              <stop offset="0.4" style={{ stopColor: "var(--aobuta-blue)" }} />
              <stop offset="0.64" style={{ stopColor: "var(--aobuta-red)" }} />
            </linearGradient>
            <linearGradient id={`${uid}-vrb`} x1="0.7" y1="0" x2="0.3" y2="1">
              <stop offset="0.4" style={{ stopColor: "var(--aobuta-red)" }} />
              <stop offset="0.64" style={{ stopColor: "var(--aobuta-blue)" }} />
            </linearGradient>
            <linearGradient id={`${uid}-hbr`} x1="0" y1="0.3" x2="1" y2="0.7">
              <stop offset="0.36" style={{ stopColor: "var(--aobuta-blue)" }} />
              <stop offset="0.64" style={{ stopColor: "var(--aobuta-red)" }} />
            </linearGradient>
            <linearGradient id={`${uid}-hrb`} x1="0" y1="0.7" x2="1" y2="0.3">
              <stop offset="0.36" style={{ stopColor: "var(--aobuta-red)" }} />
              <stop offset="0.64" style={{ stopColor: "var(--aobuta-blue)" }} />
            </linearGradient>
            <linearGradient
              id={`${uid}-sw1`}
              gradientUnits="userSpaceOnUse"
              x1="0"
              y1="0"
              x2="760"
              y2="230"
            >
              <stop offset="0" style={{ stopColor: "var(--aobuta-blue)" }} />
              <stop offset="1" style={{ stopColor: "var(--aobuta-red)" }} />
            </linearGradient>
            <linearGradient
              id={`${uid}-sw2`}
              gradientUnits="userSpaceOnUse"
              x1="0"
              y1="230"
              x2="760"
              y2="0"
            >
              <stop offset="0" style={{ stopColor: "var(--aobuta-red)" }} />
              <stop offset="1" style={{ stopColor: "var(--aobuta-blue)" }} />
            </linearGradient>
            <radialGradient id={`${uid}-mint`}>
              <stop offset="0" stopColor="#BFEBD6" stopOpacity="0.7" />
              <stop offset="1" stopColor="#BFEBD6" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${uid}-butter`}>
              <stop offset="0" stopColor="#FFF1B8" stopOpacity="0.75" />
              <stop offset="1" stopColor="#FFF1B8" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${uid}-sakura`}>
              <stop offset="0" stopColor="#FFC8E2" stopOpacity="0.65" />
              <stop offset="1" stopColor="#FFC8E2" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${uid}-sky`}>
              <stop offset="0" stopColor="#BCDCFF" stopOpacity="0.7" />
              <stop offset="1" stopColor="#BCDCFF" stopOpacity="0" />
            </radialGradient>
          </defs>

          <g className="opacity-70 [[data-theme=dusk]_&]:opacity-25">
            <ellipse cx="90" cy="70" rx="170" ry="120" fill={`url(#${uid}-mint)`} />
            <ellipse cx="660" cy="52" rx="170" ry="110" fill={`url(#${uid}-butter)`} />
            <ellipse cx="400" cy="150" rx="260" ry="110" fill={`url(#${uid}-sakura)`} />
            <ellipse cx="610" cy="190" rx="170" ry="100" fill={`url(#${uid}-sky)`} />
          </g>

          {ink}
        </svg>
      </h1>
      <p
        lang={locale}
        className="mx-auto mt-4 max-w-3xl text-center font-serif text-[11px] leading-relaxed tracking-[0.18em] text-aobuta-blue sm:text-xs"
      >
        <span className="block">
          <RubyText text={definitionTerm} />
        </span>
        <span className="block">
          <RubyText text={definitionBody} />
        </span>
      </p>
    </div>
  );
}

