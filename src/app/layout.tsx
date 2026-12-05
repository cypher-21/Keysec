import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/toaster";
import { HydrationFix } from "@/components/hydration-fix";
import { ServiceWorkerRegistration } from "@/components/service-worker-registration";
import { StructuredData } from "@/components/structured-data";
import { Suspense } from "react";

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

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#EDEAE3" },
    { media: "(prefers-color-scheme: dark)", color: "#0D0D0C" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: {
    default: "KeySec - Cryptography & Developer Toolkit",
    template: "%s | KeySec"
  },
  description: "Cryptographic operations, encoding transformations, and security analysis tools. Featuring client-side processing, real-time operations, and a modern interface for developers and security researchers.",
  keywords: [
    // Brand
    "keysec", "key sec", "keysec.in", "keysec toolkit",
    // Core Features
    "cryptography", "encryption", "decryption", "encoding", "decoding",
    "hash functions", "cipher", "security tools", "cryptographic algorithms",
    // Specific Tools
    "base64 encoder", "base64 decoder", "base64 encode online", "base64 decode online",
    "hex to text", "text to hex", "hex encoder", "hex decoder",
    "md5 hash generator", "md5 hash online", "sha256 hash generator", "sha256 online",
    "aes encryption online", "aes decryption online", "rsa encryption",
    "jwt decoder", "jwt encoder", "jwt decode online",
    "url encoder", "url decoder", "url encode online",
    "binary to text", "text to binary", "binary converter",
    "morse code translator", "morse code decoder", "morse code encoder",
    "caesar cipher", "vigenere cipher", "rot13 decoder",
    "qr code reader", "barcode reader", "qr code decoder",
    // Categories  
    "online hashing tools", "online encoding tools", "online decoding tools",
    "online cipher tools", "online encryption tools", "online decryption tools",
    "cryptography toolkit online", "security analysis tools", "developer tools",
    "data transformation", "client-side crypto", "web crypto tools"
  ],
  authors: [{ name: "Parosh Biswas" }],
  creator: "Parosh Biswas",
  publisher: "Parosh Biswas",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "KeySec",
  },

  alternates: {
    canonical: "/",
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://keysec.in'),
  openGraph: {
    title: "KeySec - Cryptography & Developer Toolkit",
    description: "Professional cryptographic operations and security tools with modern interface and client-side processing.",
    type: "website",
    locale: "en_US",
    siteName: "KeySec",
    images: [
      {
        url: "/icons/icon-512.png",
        width: 512,
        height: 512,
        alt: "KeySec Application Icon",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "KeySec - Cryptography & Developer Toolkit",
    description: "Professional cryptographic operations and security tools with modern interface.",
    images: ["/icons/icon-512.png"],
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

  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/icon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icons/icon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
  },
};

import { TopProgressBar } from "@/components/top-progress-bar";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${jetbrainsMono.variable}`} data-scroll-behavior="smooth">
      <head />
      <body suppressHydrationWarning className={inter.className} data-no-hydrate>
        <Suspense fallback={null}>
          <TopProgressBar />
        </Suspense>
        <ThemeProvider
          defaultTheme="dark"
          storageKey="keysec-theme"
        >
          <StructuredData />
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
