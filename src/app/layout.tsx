import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/features/recipe-journal/AuthProvider";
import { TopBar } from "@/components/layout/TopBar";
import { ToastHost } from "@/components/layout/ToastHost";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "The Backyard Barista — Specialty Coffee Companion",
  description:
    "AI-assisted specialty coffee crafting studio powered by Gemini Live API: custom recipes, hands-free voice guidance, interactive brew timer, shopping lists, recipe journal, and AI coffee portraits.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${jakarta.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F6F1E9] text-[#1E1815]">
        <AuthProvider>
          <TopBar />
          <main className="flex-1">{children}</main>
          <ToastHost />
        </AuthProvider>
      </body>
    </html>
  );
}
