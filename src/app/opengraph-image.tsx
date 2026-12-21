import { ImageResponse } from "next/og";

export const alt =
  "Tatak Asfarian Kurniadi — Full-Stack Web Developer · Semarang, ID · ID / EN / JP";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const BLUE = "#1658A8";
const RED = "#C82337";

const NAME_WORDS: ReadonlyArray<{ text: string; color: string }> = [
  { text: "Tatak", color: BLUE },
  { text: "Asfarian", color: RED },
  { text: "Kurniadi", color: BLUE },
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FCFBF8",
          color: "#18222F",
          padding: "64px 80px",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontFamily: "monospace",
            fontSize: "18px",
            letterSpacing: "2px",
            color: "#526071",
          }}
        >
          <span>SEMARANG, ID · 6.97°S, 110.42°E</span>
          <span>ID / EN / JP</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "26px" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              fontSize: "104px",
              fontWeight: 600,
              letterSpacing: "-2px",
              lineHeight: 1.04,
            }}
          >
            {NAME_WORDS.map((word) => (
              <span
                key={word.text}
                style={{ color: word.color, marginRight: "26px" }}
              >
                {word.text}
              </span>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              fontFamily: "sans-serif",
              fontSize: "30px",
              color: BLUE,
            }}
          >
            Full-Stack Web Developer · Semarang, ID · ID / EN / JP
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ display: "flex", width: "100%", gap: "6px" }}>
            <div
              style={{
                display: "flex",
                flex: 1,
                height: "4px",
                backgroundColor: BLUE,
              }}
            />
            <div
              style={{
                display: "flex",
                width: "160px",
                height: "4px",
                backgroundColor: RED,
              }}
            />
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontFamily: "monospace",
              fontSize: "18px",
              letterSpacing: "1.5px",
              color: "#7B8794",
            }}
          >
            <span>LARAVEL · NEXT.JS · REST API</span>
            <span>@CookieTaberu</span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
