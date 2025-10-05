"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { StreakTracker } from "@/components/streak-tracker"
import { ArrowLeft } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

export default function ProgressPage() {
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Authentication temporarily disabled for development
    console.log("[v0] Development mode - bypassing authentication for progress page")
    setIsLoading(false)
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background max-w-md mx-auto lg:max-w-lg xl:max-w-xl flex items-center justify-center">
        <div className="text-sm text-muted-foreground">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto lg:max-w-lg xl:max-w-xl">
      {/* Header */}
      <header className="flex items-center justify-between p-6">
        <Button variant="ghost" size="icon" onClick={() => (window.location.href = "/home")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="luxury-heading text-xl font-light text-foreground">Progress</h1>
        <div className="w-10" /> {/* Spacer for center alignment */}
      </header>

      {/* Main Content */}
      <main className="px-6 pb-6">
        <StreakTracker />
      </main>
    </div>
  )
}
