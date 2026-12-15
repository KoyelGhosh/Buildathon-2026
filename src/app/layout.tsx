import type { Metadata } from "next";
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "@/app/globals.css";
import { getConfig } from "@/lib/config/load";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { AppToastContainer } from "@/components/feedback/AppToastContainer";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap"
});

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap"
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap"
});

export function generateMetadata(): Metadata {
  const config = getConfig();
  return {
    title: {
      default: `${config.meta.appName} — ${config.brand.tagline}`,
      template: config.meta.titleTemplate
    },
    description: config.meta.description
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const config = getConfig();
  const themeScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
    config.theme.storageKey
  )});var m=t==='dark'?'dark':'light';document.documentElement.classList.remove('light','dark');document.documentElement.classList.add(m);}catch(e){document.documentElement.classList.add(${JSON.stringify(
    config.theme.defaultMode
  )});}})();`;

  return (
    <html
      lang="en"
      className={`${sans.variable} ${serif.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={sans.className}>
        <ThemeProvider
          defaultMode={config.theme.defaultMode as "light" | "dark"}
          storageKey={config.theme.storageKey}
        >
          {children}
        </ThemeProvider>
        <AppToastContainer />
      </body>
    </html>
  );
}
