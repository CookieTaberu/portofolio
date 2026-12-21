import type { Metadata } from "next";
import {
  JetBrains_Mono,
  Newsreader,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import { LocaleProvider } from "@/context/LocaleContext";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains",
  display: "swap",
});

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://tatak.dev").replace(
  /\/+$/,
  ""
);

const description =
  "Tatak Asfarian Kurniadi — Full-Stack Web Developer in Semarang, Indonesia. Laravel, Next.js, and REST APIs. Portfolio available in Indonesian, English, and Japanese.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Tatak Asfarian Kurniadi — Full-Stack Web Developer",
    template: "%s · Tatak Asfarian Kurniadi",
  },
  description,
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Tatak Asfarian Kurniadi",
    title: "Tatak Asfarian Kurniadi — Full-Stack Web Developer",
    description:
      "Full-Stack Web Developer in Semarang — Laravel, Next.js, REST APIs. ID / EN / JP.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tatak Asfarian Kurniadi — Full-Stack Web Developer",
    description:
      "Full-Stack Web Developer in Semarang — Laravel, Next.js, REST APIs. ID / EN / JP.",
  },
};

const themeInitScript = `
(function() {
  var root = document.documentElement;
  var isJp = location.hostname.startsWith("jlpt.") || location.hostname.startsWith("jp.");
  try {
    if (isJp) {
      var jpTheme = localStorage.getItem("jp_study_theme");
      root.dataset.theme = jpTheme === "day" ? "day" : "night";
    } else {
      var stored = localStorage.getItem("theme");
      root.dataset.theme = stored === "dusk" ? "dusk" : "day";
    }
  } catch (e) {
    root.dataset.theme = "day";
  }
  try {
    if (isJp) {
      root.lang = "en";
    } else {
      var loc = localStorage.getItem("locale");
      root.lang = loc === "id" ? "id" : loc === "ja" ? "ja" : "en";
    }
  } catch (e) {
    root.lang = "en";
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${newsreader.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
      style={{ "--font-mincho": "'Shippori Mincho'" } as React.CSSProperties}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* Loaded via stylesheet to avoid next/font/google hanging on 360+ CJK unicode slices */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;600;700&family=Shippori+Mincho:wght@400;500;600&display=swap"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-paper text-ink font-sans antialiased">
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  );
}
