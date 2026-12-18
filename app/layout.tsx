import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { SITE } from "./lib/site";
import Header from "./components/Header";
import Footer from "./components/Footer";
import ChatLauncher from "./components/chatbot/ChatLauncher";
import Reveal from "./components/Reveal";
import SiteChrome from "./components/SiteChrome";
import Toaster from "./components/ui/toast";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.title, template: `%s | ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: [
    "web development San Ramon",
    "website design",
    "Google Workspace setup",
    "G Suite migration",
    "cloud computing AWS Azure Google Cloud",
    "Microsoft 365 setup",
    "remote IT support",
    "computer repair remote",
    "IT consulting San Ramon CA",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: SITE.title, description: SITE.description },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0033a0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: browser extensions (e.g. grammar checkers) add attributes to <html>.
    <html lang="en" data-scroll-behavior="smooth" className={`${jakarta.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded focus:bg-white focus:px-4 focus:py-2 focus:text-ink">
          Skip to content
        </a>
        <SiteChrome>
          <Header />
        </SiteChrome>
        {children}
        <SiteChrome>
          <Footer />
          <ChatLauncher />
        </SiteChrome>
        <Toaster />
        <Reveal />
      </body>
    </html>
  );
}
