"use client"

import { Button } from "@/components/ui/button"
import { Play, Pause, Edit, Trash2, Plus } from "lucide-react"
import type { SavedAudioFile } from "@/lib/audio-manager"

interface SavedSession {
  id: string
  title: string
  duration: string
  prompt: string
  techniques: string[]
  voice?: string
  backgroundMusic?: string
  guidanceType?: string
  sessionDuration?: number
  createdAt: string
}

interface SavedSessionsTabProps {
  savedSessions: SavedSession[]
  savedAudioFiles: SavedAudioFile[]
  editingSessionId: string | null
  editingTitle: string
  setEditingTitle: (title: string) => void
  playingSessionId: string | null
  currentTrack: any
  globalIsPlaying: boolean
  globalCurrentTime: number
  onPlaySavedAudio: (audioFile: SavedAudioFile) => void
  onAddToQueue: (audioFile: SavedAudioFile) => void
  onPlaySession: (session: SavedSession) => void
  onEditSession: (session: SavedSession) => void
  onSaveEdit: (sessionId: string) => void
  onCancelEdit: () => void
  onDeleteClick: (sessionId: string) => void
}

// Helper to format time in MM:SS format
function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
}

export function SavedSessionsTab({
  savedSessions,
  savedAudioFiles,
  editingSessionId,
  editingTitle,
  setEditingTitle,
  playingSessionId,
  currentTrack,
  globalIsPlaying,
  globalCurrentTime,
  onPlaySavedAudio,
  onAddToQueue,
  onPlaySession,
  onEditSession,
  onSaveEdit,
  onCancelEdit,
  onDeleteClick,
}: SavedSessionsTabProps) {
  return (
    <div className="p-3 space-y-3">
      {savedSessions.length === 0 && savedAudioFiles.length === 0 ? (
        <div className="text-center py-6">
          <p className="text-muted-foreground/60 text-xs">No saved sessions yet</p>
          <p className="text-muted-foreground/50 text-[10px] mt-0.5">
            Create your first custom session or complete a daily check-in to get started
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {/* All Saved Audio Files */}
          {savedAudioFiles.map((audioFile) => (
            <div
              key={audioFile.id}
              className="group flex flex-col p-2.5 rounded-md bg-background/50 border border-border/10 hover:bg-muted/30 transition-all"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h4 className="text-xs font-normal text-foreground mb-0.5">{audioFile.title}</h4>
                  <p className="text-[10px] text-muted-foreground/60">
                    {audioFile.voice_used && `${audioFile.voice_used}`}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    onClick={() => onPlaySavedAudio(audioFile)}
                    variant="ghost"
                    size="icon"
                    className="ml-2 hover:bg-muted/50 h-7 w-7 transition-all"
                  >
                    {currentTrack?.id === audioFile.id && globalIsPlaying ? (
                      <Pause className="h-3 w-3 transition-all hover:fill-[var(--color-sage)] hover:text-[var(--color-sage)] fill-[var(--color-sage)] text-[var(--color-sage)]" />
                    ) : (
                      <Play className="h-3 w-3 transition-all hover:fill-[var(--color-sage)] hover:text-[var(--color-sage)]" />
                    )}
                  </Button>
                  <Button
                    onClick={() => onAddToQueue(audioFile)}
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 hover:bg-muted/50 transition-all"
                    title={!currentTrack ? "Play now" : "Add to queue"}
                  >
                    <Plus className="h-3 w-3 transition-all hover:fill-[var(--color-sage)] hover:text-[var(--color-sage)]" />
                  </Button>
                  <Button
                    onClick={() => onDeleteClick(audioFile.id)}
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-all hover:border hover:border-white rounded-full"
                  >
                    <Trash2 className="h-3 w-3 text-red-500 hover:text-white" />
                  </Button>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>{formatTime(currentTrack?.id === audioFile.id ? globalCurrentTime : 0)}</span>
                <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      backgroundColor: "var(--color-sage)",
                      width:
                        currentTrack?.id === audioFile.id && audioFile.audio_duration
                          ? `${(globalCurrentTime / audioFile.audio_duration) * 100}%`
                          : "0%",
                    }}
                  />
                </div>
                <span>{audioFile.audio_duration ? formatTime(audioFile.audio_duration) : "Unknown"}</span>
              </div>
            </div>
          ))}

          {/* Saved Custom Sessions */}
          {savedSessions.map((session) => (
            <div
              key={session.id}
              className="group flex items-center justify-between p-2.5 rounded-md bg-background/50 border border-border/10 hover:bg-muted/30 transition-all"
            >
              <div className="flex-1">
                {editingSessionId === session.id ? (
                  <input
                    type="text"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        onSaveEdit(session.id)
                      } else if (e.key === "Escape") {
                        onCancelEdit()
                      }
                    }}
                    onBlur={() => onSaveEdit(session.id)}
                    className="text-xs font-normal text-foreground bg-transparent border-none outline-none w-full"
                    autoFocus
                  />
                ) : (
                  <h4 className="text-xs font-normal text-foreground mb-0.5">{session.title}</h4>
                )}
                <p className="text-[10px] text-muted-foreground/60">{session.duration} • Custom</p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  onClick={() => onPlaySession(session)}
                  variant="ghost"
                  size="icon"
                  className="ml-2 hover:bg-muted/50 h-7 w-7 transition-all"
                >
                  {playingSessionId === session.id ? (
                    <Pause className="h-3 w-3 transition-all hover:fill-[var(--color-sage)] hover:text-[var(--color-sage)] fill-[var(--color-sage)] text-[var(--color-sage)]" />
                  ) : (
                    <Play className="h-3 w-3 transition-all hover:fill-[var(--color-sage)] hover:text-[var(--color-sage)]" />
                  )}
                </Button>
                <Button
                  onClick={() => onEditSession(session)}
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-all hover:bg-[var(--color-sage)] hover:text-white rounded-full"
                >
                  <Edit className="h-3 w-3 text-muted-foreground hover:text-white transition-colors" />
                </Button>
                <Button
                  onClick={() => onDeleteClick(session.id)}
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-all hover:border hover:border-white rounded-full"
                >
                  <Trash2 className="h-3 w-3 text-red-500 hover:text-white" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
