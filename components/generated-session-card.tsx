"use client"

import type React from "react"
import { Button } from "@/components/ui/button"
import { Play, Pause, Heart, Loader2 } from "lucide-react"

interface GeneratedSession {
  title: string
  duration: string
  voice: string
  prompt: string
}

interface GeneratedSessionCardProps {
  generatedSession: GeneratedSession
  onPlayPause: () => void
  onSaveAudio: () => void
  onRegenerate: () => void
  isAudioLoading: boolean
  isSaved: boolean
  isPlaying: boolean
  currentTime: number
  duration: number
  sessionDuration: number
}

// Helper to format time in MM:SS format
function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
}

export function GeneratedSessionCard({
  generatedSession,
  onPlayPause,
  onSaveAudio,
  onRegenerate,
  isAudioLoading,
  isSaved,
  isPlaying,
  currentTime,
  duration,
  sessionDuration,
}: GeneratedSessionCardProps) {
  return (
    <div className="space-y-4">
      {/* Generated Session Card */}
      <div className="border border-border/20 rounded-md p-3 bg-background/50">
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1">
            <h3 className="text-sm font-medium text-foreground mb-1">{generatedSession.title}</h3>
            <p className="text-xs text-muted-foreground">
              {generatedSession.duration} • {generatedSession.voice}
            </p>
          </div>
          <div className="flex items-center gap-2 ml-3">
            <Button
              onClick={onPlayPause}
              disabled={isAudioLoading}
              variant="ghost"
              size="icon"
              className="h-8 w-8 hover:bg-muted/50 transition-all group disabled:opacity-50"
            >
              {isAudioLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-4 w-4 transition-all group-hover:fill-[var(--color-sage)] group-hover:text-[var(--color-sage)] fill-[var(--color-sage)] text-[var(--color-sage)]" />
              ) : (
                <Play className="h-4 w-4 transition-all group-hover:fill-[var(--color-sage)] hover:text-[var(--color-sage)]" />
              )}
            </Button>
            <Button
              onClick={onSaveAudio}
              disabled={isSaved}
              variant="ghost"
              size="icon"
              className="h-8 w-8 hover:bg-muted/50 transition-colors group"
            >
              <Heart
                className={`h-4 w-4 transition-all group-hover:fill-[var(--color-sage)] group-hover:text-[var(--color-sage)] ${
                  isSaved ? "fill-[var(--color-sage)] text-[var(--color-sage)]" : ""
                }`}
              />
            </Button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{formatTime(currentTime)}</span>
          <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                backgroundColor: "var(--color-sage)",
                width: duration > 0 ? `${(currentTime / duration) * 100}%` : "0%",
              }}
            />
          </div>
          <span>{duration > 0 ? formatTime(duration) : `${sessionDuration}:00`}</span>
        </div>
      </div>

      <Button
        onClick={onRegenerate}
        variant="outline"
        className="w-full rounded-md py-2.5 text-xs font-normal border-border/20 bg-transparent transition-all hover:border-sage/30"
        style={
          {
            "--hover-bg": "var(--color-sage)",
          } as React.CSSProperties
        }
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = "var(--color-sage)"
          e.currentTarget.style.color = "white"
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = "transparent"
          e.currentTarget.style.color = ""
        }}
      >
        Regenerate
      </Button>
    </div>
  )
}
