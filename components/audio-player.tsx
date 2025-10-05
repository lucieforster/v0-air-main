"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Play, Pause } from "lucide-react"

interface AudioPlayerProps {
  title: string
  isPlaying: boolean
  onPlayPause: () => void
  onComplete: () => void
}

export function AudioPlayer({ title, isPlaying, onPlayPause, onComplete }: AudioPlayerProps) {
  const [progress, setProgress] = useState(0)
  const [duration] = useState(180) // 3 minutes in seconds
  const [currentTime, setCurrentTime] = useState(0)

  useEffect(() => {
    let interval: NodeJS.Timeout

    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentTime((prev) => {
          const newTime = prev + 1
          setProgress((newTime / duration) * 100)

          if (newTime >= duration) {
            onComplete()
            return 0
          }

          return newTime
        })
      }, 1000)
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [isPlaying, duration, onComplete])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  return (
    <div className="space-y-4 p-4 bg-muted/20 rounded-lg">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <h4 className="luxury-text font-medium text-sm">{title}</h4>
          <p className="luxury-text text-xs text-muted-foreground">
            {formatTime(currentTime)} / {formatTime(duration)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Removed download button */}
          <Button onClick={onPlayPause} size="icon" className="h-8 w-8 bg-primary hover:bg-primary/90">
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
          </Button>
        </div>
      </div>

      <Progress value={progress} className="h-1" />
    </div>
  )
}
