import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Toaster } from "@/components/ui/toaster"
import { AudioPlayerProvider } from "@/components/global-audio-player"
import { ElevenLabsWidget } from "@/components/elevenlabs-widget"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
})

export const metadata: Metadata = {
  title: "AIR - Daily Micro-Rituals",
  description: "Luxury-minimalist wellness app for high-performing individuals",
  manifest: "/manifest.json",
  themeColor: "#292524",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no",
    generator: 'v0.app'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} antialiased`}>
      <body className="font-sans">
        <AudioPlayerProvider>
          {children}
          <Toaster />
          <ElevenLabsWidget />
        </AudioPlayerProvider>
      </body>
    </html>
  )
}
