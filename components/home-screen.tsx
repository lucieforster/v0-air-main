"use client"

import type React from "react"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"

import { useState, useEffect, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { DatabaseManager, type StreakData } from "@/lib/database-manager"
import { AudioManager } from "@/lib/audio-manager"
import { DEFAULT_VOICE, DEFAULT_VOICE_AGENT_ID, DEFAULT_SESSION_DURATION } from "@/lib/voice-config"
import { useAudioPlayer } from "@/components/global-audio-player"
import { Play, Pause, Settings, TrendingUp, Check, Sparkles, Loader2, Heart } from "lucide-react"

interface OnboardingData {
  goal: string
  timeAvailable: string
  experienceLevel: string
}

interface AIResponse {
  responseText: string
  responseAudioUrl?: string
  responseAudioBase64?: string
  responseAudio?: string
  responseType: string
  metadata?: any
}

// Helper to convert base64 to Blob
function b64toBlob(b64Data: string, contentType = "", sliceSize = 512) {
  const byteCharacters = atob(b64Data)
  const byteArrays = []
  for (let offset = 0; offset < byteCharacters.length; offset += sliceSize) {
    const slice = byteCharacters.slice(offset, offset + sliceSize)
    const byteNumbers = new Array(slice.length)
    for (let i = 0; i < slice.length; i++) {
      byteNumbers[i] = slice.charCodeAt(i)
    }
    const byteArray = new Uint8Array(byteNumbers)
    byteArrays.push(byteArray)
  }
  return new Blob(byteArrays, { type: contentType })
}

// Helper to format time in MM:SS format
function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
}

export function HomeScreen() {
  const router = useRouter()

  const [onboardingData, setOnboardingData] = useState<OnboardingData | null>(null)
  const [streakData, setStreakData] = useState<StreakData>({
    currentStreak: 0,
    longestStreak: 0,
    totalSessions: 0,
    totalCheckins: 0,
    totalMinutes: 0,
    lastCompletedDate: null,
    weeklyData: [],
  })
  const [isLoadingStreak, setIsLoadingStreak] = useState(true)
  const [userFirstName, setUserFirstName] = useState<string>("")
  const [isCompletedToday, setIsCompletedToday] = useState(false)
  const [loading, setLoading] = useState(true)

  const { playDirectly, pauseTrack, resumeTrack, isPlaying, currentTrack, currentTime, duration } = useAudioPlayer()

  const [isAudioLoading, setIsAudioLoading] = useState(false)
  const [hasAudio, setHasAudio] = useState(false)
  const [currentAudioData, setCurrentAudioData] = useState<string | null>(null)
  const [isSaved, setIsSaved] = useState(false)

  const processingRef = useRef(false)

  const { toast } = useToast()

  const isGlobalPlayerActive = currentTrack !== null

  const getLocalDateString = (): string => {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, "0")
    const day = String(now.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
  }

  useEffect(() => {
    const loadUserData = async () => {
      try {
        const { createClient } = await import("@/lib/supabase/client")
        const supabase = createClient()

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser()

        if (userError || !user) {
          console.error("[v0] User not authenticated:", userError)
          router.push("/")
          return
        }

        console.log("[v0] Loading data for authenticated user:", user.id)

        // Load user data from database
        const userData = await DatabaseManager.getUserData(user.id)
        console.log("[v0] Loaded user data:", userData)

        setUserFirstName(userData?.display_name || user.email?.split("@")[0] || "User")
        setOnboardingData(userData?.onboarding_data || null)

        // Load streak data
        const { StreakManager } = await import("@/lib/streak-manager")
        const streakInfo = await StreakManager.getStreakData(user.id)
        console.log("[v0] Loaded streak data:", streakInfo)
        setStreakData(streakInfo)

        // Check if completed today
        const today = getLocalDateString()
        setIsCompletedToday(streakInfo.lastCompletedDate === today)
      } catch (error) {
        console.error("[v0] Error loading user data:", error)
        router.push("/")
      } finally {
        setLoading(false)
        setIsLoadingStreak(false)
      }
    }

    loadUserData()

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        loadUserData()
      }
    }

    const handleFocus = () => {
      loadUserData()
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)
    window.addEventListener("focus", handleFocus)

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      window.removeEventListener("focus", handleFocus)
    }
  }, [router])

  // Fetch audio from API (new daily session endpoint)
  const fetchAudioFromAPI = useCallback(async () => {
    if (processingRef.current) return

    processingRef.current = true
    setIsAudioLoading(true)

    // Track minimum animation time (10 seconds)
    const minAnimationStartTime = Date.now()
    const MIN_ANIMATION_DURATION = 10000 // 10 seconds

    try {
      // Get authenticated user data
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        console.error("[v0] User not authenticated, cannot fetch audio")
        toast({
          title: "Authentication Required",
          description: "Please sign in to generate audio sessions.",
          variant: "destructive",
        })

        // Wait for minimum animation time before hiding
        const elapsed = Date.now() - minAnimationStartTime
        if (elapsed < MIN_ANIMATION_DURATION) {
          await new Promise(resolve => setTimeout(resolve, MIN_ANIMATION_DURATION - elapsed))
        }

        setIsAudioLoading(false)
        processingRef.current = false
        return
      }

      const userData = await DatabaseManager.getUserData(user.id)
      const requestPayload = {
        userEmail: user.email || "user@test.com",
        firstName: userData?.display_name || userFirstName || "User",
      }

      console.log("[v0] Sending request to /api/n8n/daily-session with payload:", requestPayload)

      const response = await fetch("/api/n8n/daily-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestPayload),
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error("[v0] API error:", response.status, errorText)
        throw new Error(`Failed to get audio response: ${response.status}`)
      }

      const aiResponse: AIResponse = await response.json()
      console.log("✅ Received AI Response:", aiResponse)
      console.log("[v0] Response keys:", Object.keys(aiResponse))
      console.log("[v0] responseAudioBase64 type:", typeof aiResponse.responseAudioBase64)
      console.log("[v0] responseAudioBase64 length:", aiResponse.responseAudioBase64?.length)

      // Play audio response if available
      const audioData = aiResponse.responseAudioBase64 || aiResponse.responseAudio

      console.log("[v0] Extracted audioData:", audioData ? `${audioData.length} chars` : "null/undefined")

      if (audioData && typeof audioData === "string" && audioData.length > 100) {
        console.log("Found base64 audio data, length:", audioData.length)

        // Audio is ready - wait for minimum animation time if needed
        const elapsed = Date.now() - minAnimationStartTime
        if (elapsed < MIN_ANIMATION_DURATION) {
          console.log(`[v0] Audio ready early, waiting ${MIN_ANIMATION_DURATION - elapsed}ms more for animation`)
          await new Promise(resolve => setTimeout(resolve, MIN_ANIMATION_DURATION - elapsed))
        }

        setHasAudio(true)
        setCurrentAudioData(audioData)
        setIsSaved(false) // Reset saved state for new audio

        const homeAudioTrack = {
          id: `home-checkin-${Date.now()}`,
          title: `Daily Check-in - ${new Date().toLocaleDateString()}`,
          audio_data_base64: audioData,
          audio_duration: 0, // Will be set when audio loads
          created_at: new Date().toISOString(),
          prompt: "Daily check-in session",
          voice_used: DEFAULT_VOICE,
        }

        playDirectly(homeAudioTrack, () => {
          console.log("[v0] Home audio completed, calling completeCheckIn")
          completeCheckIn(duration)
        })

        console.log("Audio played successfully through global player")
        setIsAudioLoading(false)
      } else {
        console.log("No valid audio found in response")
        toast({
          title: "No Audio Available",
          description: "Unable to generate meditation session. Please try again.",
          variant: "destructive",
        })

        // Wait for minimum animation time before hiding
        const elapsed = Date.now() - minAnimationStartTime
        if (elapsed < MIN_ANIMATION_DURATION) {
          await new Promise(resolve => setTimeout(resolve, MIN_ANIMATION_DURATION - elapsed))
        }

        setIsAudioLoading(false)
      }
    } catch (error) {
      console.error("Error fetching audio:", error)
      toast({
        title: "Error",
        description: "Failed to generate meditation session. Please try again.",
        variant: "destructive",
      })

      // Wait for minimum animation time before hiding
      const elapsed = Date.now() - minAnimationStartTime
      if (elapsed < MIN_ANIMATION_DURATION) {
        await new Promise(resolve => setTimeout(resolve, MIN_ANIMATION_DURATION - elapsed))
      }

      setIsAudioLoading(false)
    } finally {
      processingRef.current = false
    }
  }, [playDirectly, userFirstName, onboardingData, duration, router, toast])

  const toggleAudio = useCallback(() => {
    if (isAudioLoading) return

    if (!hasAudio) {
      // First time - fetch audio from API
      fetchAudioFromAPI()
    } else if (isPlaying && currentTrack?.id?.startsWith("home-checkin-")) {
      // Pause audio (only if it's a home checkin audio)
      pauseTrack()
    } else {
      // Resume audio (only if it's a home checkin audio)
      if (currentTrack?.id?.startsWith("home-checkin-")) {
        resumeTrack()
      } else {
        // If no home audio is current, fetch new audio
        fetchAudioFromAPI()
      }
    }
  }, [isAudioLoading, hasAudio, isPlaying, currentTrack, fetchAudioFromAPI, pauseTrack, resumeTrack])

  const completeCheckIn = async (audioDurationSeconds?: number) => {
    console.log("[v0] completeCheckIn called with duration:", audioDurationSeconds)

    try {
      const { StreakManager } = await import("@/lib/streak-manager")
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()

      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user?.id) {
        console.error("[v0] User not authenticated, cannot complete check-in")
        router.push("/")
        return
      }

      const durationToUse = audioDurationSeconds || duration || 0
      console.log("[v0] completeCheckIn - userId:", user.id, "duration:", durationToUse)

      const updatedStreak = await StreakManager.completeCheckin(durationToUse, user.id)
      console.log("[v0] completeCheckIn - updated streak data:", updatedStreak)

      setStreakData(updatedStreak)
      setIsCompletedToday(true)
      setHasAudio(false)
      setCurrentAudioData(null)
      setIsSaved(false)

      console.log("[v0] completeCheckIn completed successfully")
    } catch (error) {
      console.error("[v0] Error completing check-in:", error)
    }
  }

  const handleSaveAudio = async () => {
    if (!currentAudioData) return

    try {
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()

      const {
        data: { user },
      } = await supabase.auth.getUser()

      let voiceUsed = DEFAULT_VOICE
      if (user?.id) {
        try {
          const userData = await DatabaseManager.getUserData(user.id)
          voiceUsed = userData?.settings?.voice || DEFAULT_VOICE
        } catch (error) {
          console.log("[v0] Using default voice due to error:", error)
        }
      }

      const title = `Daily Check-in - ${new Date().toLocaleDateString()}`
      const result = await AudioManager.saveAudioFile({
        title,
        audioDataBase64: currentAudioData,
        audioDuration: Math.round(duration),
        prompt: "Daily check-in session",
        voiceUsed,
      })

      if (result.success && result.data) {
        console.log("Daily check-in audio saved successfully")
        setIsSaved(true)
        toast({
          title: "Audio Saved",
          description: "Your daily check-in has been saved successfully.",
          variant: "default",
        })
      } else {
        console.error("Failed to save daily check-in audio:", result.error)
        toast({
          title: "Save Failed",
          description: result.error || "Failed to save your daily check-in. Please try again.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error saving daily check-in audio:", error)
      toast({
        title: "Save Error",
        description: "An error occurred while saving your check-in. Please try again.",
        variant: "destructive",
      })
    }
  }

  const generateCustomSession = () => {
    router.push("/custom-session")
  }

  const getWelcomeMessage = () => {
    const hour = new Date().getHours()
    let greeting = ""
    if (hour < 12) greeting = "Morning"
    else if (hour < 17) greeting = "Afternoon"
    else greeting = "Evening"

    return userFirstName ? `${greeting}, ${userFirstName}` : greeting
  }

  if (loading) {
    return (
      <div className="h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="luxury-text text-muted-foreground">Loading...</div>
        </div>
      </div>
    )
  }

  return (
    <div className={`h-screen bg-background flex flex-col ${isGlobalPlayerActive ? "pb-20" : ""}`}>
      <header className="flex items-center justify-between p-6 flex-shrink-0">
        <div>
          <h1
            className="luxury-heading text-2xl font-light text-foreground cursor-pointer hover:opacity-80 transition-opacity"
            onClick={() => router.push("/custom-session")}
          >
            AIR
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="frameless-button" onClick={() => router.push("/progress")}>
            <TrendingUp className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" className="frameless-button" onClick={() => router.push("/settings")}>
            <Settings className="h-5 w-5" />
          </Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center px-6 relative pb-32">
        {/* Fixed position header area */}
        <div className="w-full text-center pt-20">
          <h2 className="luxury-text text-xl text-foreground">{getWelcomeMessage()}</h2>
          <div className="h-8 mt-2">
            {!isCompletedToday && !isAudioLoading && (
              <p className="luxury-text text-muted-foreground">Ready for your daily check in?</p>
            )}
            {isCompletedToday && (
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2" style={{ color: "var(--color-sage)" }}>
                  <Check className="h-4 w-4" />
                  <p className="luxury-text">Check in completed for today</p>
                </div>
                <p className="luxury-text text-xs text-muted-foreground text-sm">
                  Come back tomorrow or press the 'for you' button below to generate a custom session now.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Centered animation/button area - perfectly centered in remaining space */}
        <div className="flex-1 flex items-center justify-center w-full">
          {!isCompletedToday && (
            <div className="flex flex-col items-center space-y-4">
              {isAudioLoading ? (
                <div className="relative flex items-center justify-center breathing-animation-container" style={{ width: 280, height: 280 }}>
                  <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" style={{ overflow: 'visible' }}>
                    <circle cx="200" cy="200" r="80" fill="none" stroke="#000000" strokeWidth="1" opacity="1" style={{ transformOrigin: 'center' }} />
                    <circle cx="200" cy="200" r="80" fill="none" stroke="#000000" strokeWidth="1" opacity="0.8" className="breathing-circle breathing-circle-2" />
                    <circle cx="200" cy="200" r="80" fill="none" stroke="#000000" strokeWidth="1" opacity="0.6" className="breathing-circle breathing-circle-3" />
                    <circle cx="200" cy="200" r="80" fill="none" stroke="#000000" strokeWidth="1" opacity="0.4" className="breathing-circle breathing-circle-4" />
                    <circle cx="200" cy="200" r="80" fill="none" stroke="#000000" strokeWidth="1" opacity="0.3" className="breathing-circle breathing-circle-5" />
                  </svg>
                  <div className="relative z-10 flex items-center justify-center">
                    <span className="breathing-text-inhale text-base font-light tracking-[0.4em] uppercase text-black text-center" style={{ marginRight: '-0.4em' }}>
                      INHALE
                    </span>
                    <span className="breathing-text-exhale absolute text-base font-light tracking-[0.4em] uppercase text-black text-center" style={{ marginRight: '-0.4em' }}>
                      EXHALE
                    </span>
                  </div>
                </div>
              ) : (
                <Button
                  onClick={toggleAudio}
                  disabled={isAudioLoading}
                  size="lg"
                  className="h-24 w-24 rounded-full bg-primary hover:bg-primary/90 transition-all duration-300 hover:scale-105 shadow-lg"
                >
                  {isPlaying && currentTrack?.id?.startsWith("home-checkin-") ? (
                    <Pause className="h-8 w-8" />
                  ) : (
                    <Play className="h-8 w-8 ml-1" />
                  )}
                </Button>
              )}

              {hasAudio && duration > 0 && (
                <div className="flex items-center gap-4">
                  <div className="text-sm text-muted-foreground font-mono">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </div>
                  <Button
                    onClick={handleSaveAudio}
                    disabled={isSaved}
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 hover:bg-muted/50 transition-all group"
                  >
                    <Heart
                      className={`h-4 w-4 transition-all group-hover:fill-[var(--color-sage)] group-hover:text-[var(--color-sage)] ${
                        isSaved ? "fill-[var(--color-sage)] text-[var(--color-sage)]" : ""
                      }`}
                    />
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="absolute bottom-8 left-6">
          <div className="text-center">
            <p className="luxury-text text-2xl font-light">{streakData.currentStreak}</p>
            <p className="luxury-text text-xs text-muted-foreground">day streak</p>
          </div>
        </div>

        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2">
          <Button
            onClick={generateCustomSession}
            className="px-6 py-3 rounded-full text-white transition-all duration-300 flex items-center gap-2 shadow-lg"
            style={
              {
                backgroundColor: "var(--color-sage)",
              } as React.CSSProperties
            }
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "var(--color-sage-hover)"
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "var(--color-sage)"
            }}
          >
            for <Sparkles className="h-4 w-4" /> you
          </Button>
        </div>

        <div className="absolute bottom-8 right-6"></div>
      </main>
    </div>
  )
}
