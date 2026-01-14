import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/toaster";
import { HydrationFix } from "@/components/hydration-fix";
import { ServiceWorkerRegistration } from "@/components/service-worker-registration";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Keyora - Next-Generation Cryptographic Toolkit",
    template: "%s | Keyora"
  },
  description: "Professional-grade cryptographic operations, encoding transformations, and security analysis tools. Featuring client-side processing, real-time operations, and a modern interface for developers and security researchers.",
  keywords: [
    "cryptography", "encryption", "decryption", "encoding", "decoding",
    "hash functions", "cipher", "base64", "hex", "security tools",
    "cryptographic algorithms", "data transformation", "security analysis",
    "client-side crypto", "web crypto tools"
  ],
  authors: [{ name: "Keyora Team" }],
  creator: "Keyora Team",
  publisher: "Keyora Team",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Keyora",
  },
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://keyora.vercel.app'),
  openGraph: {
    title: "Keyora - Next-Generation Cryptographic Toolkit",
    description: "Professional cryptographic operations and security tools with modern interface and client-side processing.",
    type: "website",
    locale: "en_US",
    siteName: "Keyora",
  },
  twitter: {
    card: "summary_large_image",
    title: "Keyora - Next-Generation Cryptographic Toolkit",
    description: "Professional cryptographic operations and security tools with modern interface.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${jetbrainsMono.variable}`} data-scroll-behavior="smooth">
      <body suppressHydrationWarning className={inter.className} data-no-hydrate>
        <ThemeProvider
          defaultTheme="system"
          storageKey="keyora-theme"
        >
          {children}
          {/* Removed footer credit and external link */}
          <Toaster />
          <HydrationFix />
          <ServiceWorkerRegistration />
        </ThemeProvider>
      </body>
    </html>
  );
}
