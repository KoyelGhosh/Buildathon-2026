import type { Metadata, Viewport } from "next";
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "@/app/globals.css";
import { getConfig } from "@/lib/config/load";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ThemeInitScript } from "@/components/theme/ThemeInitScript";
import { AppToastContainer } from "@/components/feedback/AppToastContainer";
import { LoadingOverlay } from "@/components/feedback/LoadingOverlay";
import { SiteBackground } from "@/components/ui/SiteBackground";

const BRAND_COLOR = "#0E8F63";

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

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: BRAND_COLOR },
    { media: "(prefers-color-scheme: dark)", color: BRAND_COLOR }
  ]
};

export function generateMetadata(): Metadata {
  const config = getConfig();
  return {
    metadataBase: new URL(process.env.AUTH_URL ?? "http://localhost:3000"),
    title: {
      default: `${config.meta.appName} : ${config.brand.tagline}`,
      template: config.meta.titleTemplate
    },
    description: config.meta.description,
    applicationName: config.meta.appName,
    manifest: "/site.webmanifest",
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
        { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
        { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" }
      ],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
      other: [{ rel: "mask-icon", url: "/safari-pinned-tab.svg", color: BRAND_COLOR }]
    },
    appleWebApp: {
      title: config.meta.appName,
      capable: true,
      statusBarStyle: "default"
    },
    openGraph: {
      title: config.meta.appName,
      description: config.meta.description,
      siteName: config.meta.appName,
      type: "website",
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: config.meta.appName
        }
      ]
    },
    twitter: {
      card: "summary_large_image",
      title: config.meta.appName,
      description: config.meta.description,
      images: ["/og-image.png"]
    },
    other: { "msapplication-config": "/browserconfig.xml" }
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
      data-scroll-behavior="smooth"
      className={`${sans.variable} ${serif.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <body className={sans.className}>
        <ThemeInitScript html={themeScript} />
        <ThemeProvider
          defaultMode={config.theme.defaultMode as "light" | "dark"}
          storageKey={config.theme.storageKey}
        >
          <SiteBackground />
          <LoadingOverlay>{children}</LoadingOverlay>
        </ThemeProvider>
        <AppToastContainer />
      </body>
    </html>
  );
}
