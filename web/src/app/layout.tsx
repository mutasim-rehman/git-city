import type { Metadata } from "next";
import { Fraunces, Nunito, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Nunito({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const display = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Northstar · The Lost Frequency",
  description: "Explore cities built from GitHub activity",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Warm up Supabase connection before JS executes */}
        <link rel="preconnect" href="https://supabase.co" />
      </head>
      <body
        className={`${geistSans.variable} ${display.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}

