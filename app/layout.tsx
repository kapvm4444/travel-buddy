import type { Metadata, Viewport } from "next";
import { Anek_Gujarati, Inter, Noto_Sans_Devanagari, Noto_Sans_Gujarati } from "next/font/google";
import { cookies } from "next/headers";
import { Providers } from "@/components/providers";
import { APP_NAME, APP_SHORT_NAME } from "@/lib/app-config";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext"] });
const anek = Anek_Gujarati({ variable: "--font-anek", subsets: ["latin", "gujarati"] });
const gu = Noto_Sans_Gujarati({ variable: "--font-gu", subsets: ["gujarati"] });
const dev = Noto_Sans_Devanagari({ variable: "--font-dev", subsets: ["devanagari"], preload: false });

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Plan trips together and share costs fairly.",
  appleWebApp: { capable: true, title: APP_SHORT_NAME, statusBarStyle: "default" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f4f5" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

// Sets the theme before first paint so there is no white flash.
const themeScript = `try{var t=localStorage.getItem('theme');var d=t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.dataset.theme=d?'dark':'light'}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = (await cookies()).get("lang")?.value === "gu" ? "gu" : "en";
  return (
    <html lang={lang} className={`${inter.variable} ${anek.variable} ${gu.variable} ${dev.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <Providers
          lang={lang}
          features={{ themeToggle: process.env.HIDE_THEME_TOGGLE !== "true" }}
        >{children}</Providers>
      </body>
    </html>
  );
}
