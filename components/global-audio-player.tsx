"use client"

import { useState, useEffect, useRef, createContext, useContext, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Play, Pause, X, SkipForward } from "lucide-react"
import type { SavedAudioFile } from "@/lib/audio-manager"

interface QueuedTrack {
  track: SavedAudioFile
  onComplete?: () => void
}

interface AudioPlayerState {
  currentTrack: SavedAudioFile | null
  isPlaying: boolean
  currentTime: number
  duration: number
  progress: number
  queue: QueuedTrack[]
}

interface AudioPlayerContextType {
  playTrack: (track: SavedAudioFile, onComplete?: () => void) => void
  addToQueue: (track: SavedAudioFile, onComplete?: () => void) => void
  playDirectly: (track: SavedAudioFile, onComplete?: () => void) => void
  pauseTrack: () => void
  resumeTrack: () => void
  stopTrack: () => void
  skipToNext: () => void
  clearQueue: () => void
  isPlaying: boolean
  currentTrack: SavedAudioFile | null
  currentTime: number
  duration: number
  progress: number
  queueLength: number
}

const AudioPlayerContext = createContext<AudioPlayerContextType | undefined>(undefined)

export function useAudioPlayer() {
  const context = useContext(AudioPlayerContext)
  if (!context) {
    throw new Error("useAudioPlayer must be used within an AudioPlayerProvider")
  }
  return context
}

interface AudioPlayerProviderProps {
  children: ReactNode
}

export function AudioPlayerProvider({ children }: AudioPlayerProviderProps) {
  const [state, setState] = useState<AudioPlayerState>({
    currentTrack: null,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    progress: 0,
    queue: [],
  })

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const currentOnCompleteRef = useRef<(() => void) | null>(null)

  // Helper function to convert base64 to blob
  const b64toBlob = (b64Data: string, contentType = "", sliceSize = 512) => {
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

    const blob = new Blob(byteArrays, { type: contentType })
    return blob
  }

  const playNextFromQueue = () => {
    setState((prev) => {
      if (prev.queue.length === 0) {
        return {
          ...prev,
          currentTrack: null,
          isPlaying: false,
          currentTime: 0,
          duration: 0,
          progress: 0,
        }
      }

      const [nextQueuedTrack, ...remainingQueue] = prev.queue
      // Start playing the next track
      setTimeout(() => {
        playTrackInternal(nextQueuedTrack.track, nextQueuedTrack.onComplete)
      }, 100)

      return {
        ...prev,
        queue: remainingQueue,
      }
    })
  }

  const playTrackInternal = (track: SavedAudioFile, onComplete?: () => void) => {
    console.log("[v0] Playing track:", track.title)

    // Store the completion callback
    currentOnCompleteRef.current = onComplete || null

    // Stop current audio if playing
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }

    try {
      // Create audio from base64 data
      const audioBlob = b64toBlob(track.audio_data_base64, "audio/mp3")
      const audioUrl = URL.createObjectURL(audioBlob)
      const audio = new Audio(audioUrl)

      audioRef.current = audio

      // Set up event listeners
      audio.onloadeddata = () => {
        console.log("[v0] Audio loaded successfully, duration:", audio.duration)
        setState((prev) => ({
          ...prev,
          duration: audio.duration,
          currentTrack: track,
        }))
      }

      audio.onerror = (e) => {
        console.error("[v0] Error playing audio:", e)
        URL.revokeObjectURL(audioUrl)
        setState((prev) => ({
          ...prev,
          currentTrack: null,
          isPlaying: false,
        }))
      }

      audio.onended = () => {
        console.log("[v0] Audio playback ended for:", track.title)
        URL.revokeObjectURL(audioUrl)

        // Call the completion callback if provided
        if (currentOnCompleteRef.current) {
          console.log("[v0] Calling completion callback for:", track.title)
          currentOnCompleteRef.current()
          currentOnCompleteRef.current = null
        }

        // Play next track from queue
        playNextFromQueue()
      }

      audio.ontimeupdate = () => {
        const progress = audio.duration > 0 ? (audio.currentTime / audio.duration) * 100 : 0
        setState((prev) => ({
          ...prev,
          currentTime: audio.currentTime,
          progress,
        }))
      }

      // Start playing
      audio
        .play()
        .then(() => {
          setState((prev) => ({
            ...prev,
            isPlaying: true,
            currentTrack: track,
          }))
        })
        .catch((error) => {
          console.error("[v0] Error starting audio playback:", error)
          URL.revokeObjectURL(audioUrl)
        })
    } catch (error) {
      console.error("[v0] Error creating audio:", error)
    }
  }

  const playTrack = (track: SavedAudioFile, onComplete?: () => void) => {
    console.log("[v0] playTrack called, clearing queue and playing:", track.title)
    setState((prev) => ({ ...prev, queue: [] }))
    playTrackInternal(track, onComplete)
  }

  const addToQueue = (track: SavedAudioFile, onComplete?: () => void) => {
    console.log("[v0] addToQueue called for:", track.title)
    setState((prev) => {
      // If nothing is currently playing, play this track immediately
      if (!prev.currentTrack) {
        setTimeout(() => {
          playTrackInternal(track, onComplete)
        }, 100)
        return prev
      }

      // Otherwise add to queue
      return {
        ...prev,
        queue: [...prev.queue, { track, onComplete }],
      }
    })
  }

  const playDirectly = (track: SavedAudioFile, onComplete?: () => void) => {
    console.log("[v0] playDirectly called, clearing queue and playing:", track.title)
    setState((prev) => ({ ...prev, queue: [] }))
    playTrackInternal(track, onComplete)
  }

  // Pause current track
  const pauseTrack = () => {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause()
      setState((prev) => ({
        ...prev,
        isPlaying: false,
      }))
    }
  }

  // Resume current track
  const resumeTrack = () => {
    if (audioRef.current && audioRef.current.paused) {
      audioRef.current
        .play()
        .then(() => {
          setState((prev) => ({
            ...prev,
            isPlaying: true,
          }))
        })
        .catch((error) => {
          console.error("Error resuming audio:", error)
        })
    }
  }

  const skipToNext = () => {
    console.log("[v0] Skipping to next track")
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }

    // Call completion callback for current track
    if (currentOnCompleteRef.current) {
      currentOnCompleteRef.current()
      currentOnCompleteRef.current = null
    }

    playNextFromQueue()
  }

  // Stop current track and clear queue
  const stopTrack = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    setState({
      currentTrack: null,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      progress: 0,
      queue: [],
    })
  }

  const clearQueue = () => {
    setState((prev) => ({
      ...prev,
      queue: [],
    }))
  }

  // Cleanup on unmount - only clean up blob URLs, not the audio playback
  useEffect(() => {
    return () => {
      // Don't pause or stop audio during navigation
      // Only clean up if the audio has ended or there's an error
      if (audioRef.current && audioRef.current.ended) {
        audioRef.current = null
      }
    }
  }, [])

  const contextValue: AudioPlayerContextType = {
    playTrack,
    addToQueue,
    playDirectly,
    pauseTrack,
    resumeTrack,
    stopTrack,
    skipToNext,
    clearQueue,
    isPlaying: state.isPlaying,
    currentTrack: state.currentTrack,
    currentTime: state.currentTime,
    duration: state.duration,
    progress: state.progress,
    queueLength: state.queue.length,
  }

  return (
    <AudioPlayerContext.Provider value={contextValue}>
      {children}
      <GlobalAudioPlayerDrawer />
    </AudioPlayerContext.Provider>
  )
}

function GlobalAudioPlayerDrawer() {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    progress,
    queueLength,
    pauseTrack,
    resumeTrack,
    stopTrack,
    skipToNext,
  } = useAudioPlayer()

  // Don't render if no track is loaded
  if (!currentTrack) return null

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  const handlePlayPause = () => {
    if (isPlaying) {
      pauseTrack()
    } else {
      resumeTrack()
    }
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-t border-border shadow-lg">
      <div className="px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          {/* Track info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="luxury-text font-medium text-sm truncate">{currentTrack.title}</h4>
              {queueLength > 0 && (
                <span className="bg-primary text-primary-foreground text-xs px-1.5 py-0.5 rounded-full font-medium">
                  +{queueLength}
                </span>
              )}
            </div>
            <p className="luxury-text text-xs text-muted-foreground">
              {formatTime(currentTime)} / {formatTime(duration)}
            </p>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2">
            <Button onClick={handlePlayPause} size="icon" className="h-8 w-8 bg-primary hover:bg-primary/90">
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
            </Button>

            {queueLength > 0 && (
              <Button onClick={skipToNext} size="icon" variant="ghost" className="h-8 w-8 hover:bg-muted/50">
                <SkipForward className="h-4 w-4" />
              </Button>
            )}

            <Button onClick={stopTrack} size="icon" variant="ghost" className="h-8 w-8 hover:bg-muted/50">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-3">
          <Progress value={progress} className="h-1" />
        </div>
      </div>
    </div>
  )
}
