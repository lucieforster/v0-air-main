"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { VOICES, DEFAULT_VOICE, DEFAULT_VOICE_AGENT_ID, DEFAULT_SESSION_DURATION } from "@/lib/voice-config"
import { AudioManager, type SavedAudioFile } from "@/lib/audio-manager"
import { ArrowLeft } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAudioPlayer } from "@/components/global-audio-player"
import { useRouter } from "next/navigation" // Added useRouter import for proper navigation
import { SessionGeneratorTab } from "@/components/session-generator-tab"
import { GeneratedSessionCard } from "@/components/generated-session-card"
import { SavedSessionsTab } from "@/components/saved-sessions-tab"
import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"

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

interface GeneratedSession {
  title: string
  duration: string
  voice: string
  prompt: string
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

const TECHNIQUES = [
  "Visualization",
  "Mindfulness",
  "Sleep Story",
  "Loving-Kindness",
  "Breath Awareness",
  "Affirmations",
  "Concentration",
  "Body Scan",
  "Unguided",
]

const BACKGROUND_MUSIC = ["Forest Sounds", "Ocean Waves", "Gentle Rain", "Pure Silence"]

const GUIDANCE_TYPES = [
  { name: "Narrative", description: "Full guided experience with detailed instructions" },
  { name: "Minimal", description: "Light guidance with space for personal reflection" },
  { name: "Subtle Cues", description: "Gentle bell sounds to mark transitions" },
]

export function CustomSessionScreen() {
  const router = useRouter() // Added router for proper navigation
  const [activeTab, setActiveTab] = useState<"new" | "saved">("new")
  const [prompt, setPrompt] = useState("")
  const [selectedTechniques, setSelectedTechniques] = useState<string[]>([])
  const [selectedVoice, setSelectedVoice] = useState<string>("")
  const [selectedBackgroundMusic, setSelectedBackgroundMusic] = useState<string>("")
  const [selectedGuidanceType, setSelectedGuidanceType] = useState<string>("")
  const [sessionDuration, setSessionDuration] = useState<number>(DEFAULT_SESSION_DURATION)
  const [savedSessions, setSavedSessions] = useState<SavedSession[]>([])
  const [savedAudioFiles, setSavedAudioFiles] = useState<SavedAudioFile[]>([])
  const [generatedSession, setGeneratedSession] = useState<GeneratedSession | null>(null)
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState("")
  const [playingSessionId, setPlayingSessionId] = useState<string | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const { toast } = useToast()

  // Global audio player
  const {
    playTrack,
    addToQueue,
    pauseTrack,
    stopTrack,
    currentTrack,
    isPlaying: globalIsPlaying,
    currentTime: globalCurrentTime,
    duration: globalDuration,
    queueLength,
  } = useAudioPlayer()

  // Audio state management for custom session
  const [isAudioLoading, setIsAudioLoading] = useState(false)
  const [audioData, setAudioData] = useState<string | null>(null)
  const [isSaved, setIsSaved] = useState(false)

  // Refs for audio control
  const processingRef = useRef(false)

  // Load saved audio files from Supabase
  const loadSavedAudioFiles = useCallback(async () => {
    try {
      const audioFiles = await AudioManager.getSavedAudioFiles()
      setSavedAudioFiles(audioFiles)
    } catch (error) {
      console.error("Error loading saved audio files:", error)
    }
  }, [])

  useEffect(() => {
    // Load saved sessions from localStorage
    const saved = localStorage.getItem("savedMeditationSessions")
    if (saved) {
      setSavedSessions(JSON.parse(saved))
    }

    // Load saved audio files from Supabase
    loadSavedAudioFiles()
  }, [loadSavedAudioFiles])

  const handleBack = () => {
    router.push("/home") // Use router.push instead of window.location.href to prevent page reload
  }

  // Reset audio state
  const resetAudioState = useCallback(() => {
    // Global player handles reset
  }, [])

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      // Global player handles cleanup
    }
  }, [])

  const handleGenerateSession = async () => {
    if (!prompt.trim() || processingRef.current) return

    processingRef.current = true
    setIsAudioLoading(true)

    console.log("[v0] Starting session generation...")

    try {
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()

      const {
        data: { user },
      } = await supabase.auth.getUser()

      // Get user data from database
      let userData = {
        userEmail: "",
        firstName: "Bob",
        goals: "General wellness",
        experience: "Beginner",
        voice: DEFAULT_VOICE,
        voiceAgentId: DEFAULT_VOICE_AGENT_ID,
        techniques: [],
        backgroundMusic: "",
        guidanceType: "",
      }

      if (user?.id) {
        try {
          const { DatabaseManager } = await import("@/lib/database-manager")
          const dbUserData = await DatabaseManager.getUserData(user.id)
          console.log("[v0] Loaded user data from database:", dbUserData)

          if (dbUserData) {
            userData = {
              userEmail: user.email || "",
              firstName: dbUserData.display_name || "Bob",
              goals: dbUserData.onboarding_data?.goal || "General wellness",
              experience: dbUserData.onboarding_data?.experienceLevel || "Beginner",
              voice: dbUserData.settings?.voice || DEFAULT_VOICE,
              voiceAgentId: dbUserData.settings?.voiceAgentId || DEFAULT_VOICE_AGENT_ID,
              techniques: [],
              backgroundMusic: "",
              guidanceType: "",
            }
          }
        } catch (error) {
          console.log("[v0] Error loading user data from database, using defaults:", error)
        }
      } else {
        console.log("[v0] No authenticated user, using default data")
      }

      console.log("[v0] Final userData for session generation:", userData)

      // Use selected options or fall back to user settings/defaults
      const voiceName = selectedVoice || userData.voice
      const voiceAgentId = selectedVoice
        ? VOICES.find((v) => v.name === selectedVoice)?.agentId || userData.voiceAgentId
        : userData.voiceAgentId

      console.log(
        "[v0] Voice selection - selectedVoice:",
        selectedVoice,
        "userData.voice:",
        userData.voice,
        "final voiceName:",
        voiceName,
      )

      // Use selected techniques or user settings/defaults
      const techniquesToUse = selectedTechniques.length > 0 ? selectedTechniques : userData.techniques

      // Use selected background music or user settings/defaults
      const backgroundMusicToUse = selectedBackgroundMusic || userData.backgroundMusic || "Pure Silence"

      // Use selected guidance type or user settings/defaults
      const guidanceTypeToUse = selectedGuidanceType || userData.guidanceType || "Narrative"

      // Extract first name from voice selection (e.g., "Calm Sarah" -> "Sarah")
      const agentVoice = voiceName.split(" ").pop() || "Sarah"

      const requestPayload = {
        transcript: prompt,
        userEmail: userData.userEmail,
        firstName: userData.firstName,
        goals: userData.goals,
        experience: userData.experience,
        duration: sessionDuration.toString(), // Use the selected duration
        agentVoice: agentVoice,
        voiceAgent: voiceAgentId,
        techniques: techniquesToUse,
        backgroundMusic: backgroundMusicToUse,
        guidanceType: guidanceTypeToUse,
      }

      console.log("🚀 Sending custom session request to /api/ai/voice with payload:", requestPayload)

      const response = await fetch("/api/ai/voice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestPayload),
      })

      if (!response.ok) {
        throw new Error(`Failed to get audio response: ${response.status}`)
      }

      const aiResponse: AIResponse = await response.json()
      console.log("✅ Received AI Response:", aiResponse)

      // Play audio response if available
      const audioData = aiResponse.responseAudioBase64 || aiResponse.responseAudio

      if (audioData && typeof audioData === "string" && audioData.length > 100) {
        console.log("[v0] Found base64 audio data, length:", audioData.length)
        setAudioData(audioData)

        const sessionTitle = prompt.length > 25 ? prompt.slice(0, 25) + "..." : prompt
        const voiceDisplay = selectedVoice || userData.voice || DEFAULT_VOICE

        const newSession = {
          title: sessionTitle,
          duration: `${sessionDuration} minute${sessionDuration !== 1 ? "s" : ""}`,
          voice: voiceDisplay,
          prompt: prompt,
        }

        console.log("[v0] Setting generated session:", newSession)
        setGeneratedSession(newSession)
        setIsSaved(false) // Reset saved state for new audio

        const tempAudioFile: SavedAudioFile = {
          id: "temp-generated-session",
          title: sessionTitle,
          audio_data_base64: audioData,
          audio_duration: sessionDuration * 60, // Convert minutes to seconds
          voice_used: voiceDisplay,
          prompt: prompt,
          created_at: new Date().toISOString(),
          user_id: user?.id || "",
        }

        try {
          console.log("[v0] About to add audio to queue through global player...")
          addToQueue(tempAudioFile, () => {
            // Call updateProgressOnCompletion when audio ends
            updateProgressOnCompletion(sessionDuration * 60)
          })
          console.log("[v0] Audio added to queue successfully")
        } catch (error) {
          console.error("[v0] Failed to add audio to queue:", error)
        }
      } else {
        console.log("[v0] No valid audio found, audioData:", audioData ? "exists but invalid" : "null")
        // Still create the session even without audio
        const sessionTitle = prompt.length > 25 ? prompt.slice(0, 25) + "..." : prompt
        const voiceDisplay = selectedVoice || userData.voice || DEFAULT_VOICE

        const newSession = {
          title: sessionTitle,
          duration: `${sessionDuration} minute${sessionDuration !== 1 ? "s" : ""}`,
          voice: voiceDisplay,
          prompt: prompt,
        }

        console.log("[v0] Setting generated session without audio:", newSession)
        setGeneratedSession(newSession)
      }
    } catch (error) {
      console.error("[v0] Error generating custom session:", error)
    } finally {
      console.log("[v0] Finishing session generation, isAudioLoading will be set to false")
      setIsAudioLoading(false)
      processingRef.current = false
    }
  }

  const handleRegenerate = () => {
    setGeneratedSession(null)
    stopTrack()
    setPrompt("")
    setSelectedTechniques([])
    setSelectedVoice("")
    setSelectedBackgroundMusic("")
    setSelectedGuidanceType("")
    setSessionDuration(DEFAULT_SESSION_DURATION)
  }

  // Update progress when audio session completes
  const updateProgressOnCompletion = async (audioDurationSeconds?: number) => {
    try {
      const durationToUse = audioDurationSeconds || globalDuration || 0
      console.log("[v0] updateProgressOnCompletion called with duration:", durationToUse)

      const { StreakManager } = await import("@/lib/streak-manager")
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()

      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user?.id) {
        console.error("[v0] No authenticated user found for progress update")
        return
      }

      const userId = user.id
      console.log("[v0] Updating progress for user:", userId, "duration:", durationToUse)

      const updatedStreak = await StreakManager.completeCustomSession(durationToUse, userId)
      console.log("[v0] Progress updated after audio completion:", updatedStreak)

      console.log("[v0] updateProgressOnCompletion completed successfully")
    } catch (error) {
      console.error("[v0] Error updating progress after audio completion:", error)
    }
  }

  const handleSaveSession = () => {
    if (!generatedSession) return

    const newSession: SavedSession = {
      id: Date.now().toString(),
      title: generatedSession.title,
      duration: generatedSession.duration,
      prompt: generatedSession.prompt,
      techniques: selectedTechniques,
      voice: selectedVoice,
      backgroundMusic: selectedBackgroundMusic,
      guidanceType: selectedGuidanceType,
      sessionDuration: sessionDuration,
      createdAt: new Date().toISOString(),
    }

    const updatedSessions = [...savedSessions, newSession]
    setSavedSessions(updatedSessions)
    localStorage.setItem("savedMeditationSessions", JSON.stringify(updatedSessions))
    setActiveTab("saved")
  }

  const handleSaveAudio = async () => {
    if (!audioData || !generatedSession) return

    try {
      console.log("[v0] Saving custom session audio to database...")
      const title = generatedSession.title
      const result = await AudioManager.saveAudioFile({
        title,
        audioDataBase64: audioData,
        audioDuration: Math.round(globalDuration || sessionDuration * 60), // Use actual audio duration in seconds
        prompt: generatedSession.prompt,
        voiceUsed: generatedSession.voice,
      })

      if (result.success && result.data) {
        console.log("[v0] Custom session audio saved successfully to database")
        setIsSaved(true)

        // Refresh the saved audio files list
        loadSavedAudioFiles()

        toast({
          title: "Audio Saved",
          description: "Your custom session has been saved successfully.",
          variant: "default",
        })
      } else {
        console.error("[v0] Failed to save custom session audio:", result.error)
        toast({
          title: "Save Failed",
          description: result.error || "Failed to save your custom session. Please try again.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error saving custom session audio:", error)
      toast({
        title: "Save Error",
        description: "An error occurred while saving your session. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handlePlayPause = async () => {
    if (isAudioLoading) return

    if (!audioData) {
      // If no audio data, regenerate the session
      await handleGenerateSession()
      return
    }

    if (currentTrack?.id === "temp-generated-session" && globalIsPlaying) {
      // Pause if currently playing this track
      pauseTrack()
    } else {
      // Play or resume the generated session
      if (!generatedSession) return

      const tempAudioFile: SavedAudioFile = {
        id: "temp-generated-session",
        title: generatedSession.title,
        audio_data_base64: audioData,
        audio_duration: sessionDuration * 60,
        voice_used: generatedSession.voice,
        prompt: generatedSession.prompt,
        created_at: new Date().toISOString(),
        user_id: "", // Will be filled by the global player if needed
      }

      addToQueue(tempAudioFile, () => {
        updateProgressOnCompletion(sessionDuration * 60)
      })
    }
  }

  const handlePlaySession = (session: SavedSession) => {
    if (playingSessionId === session.id) {
      setPlayingSessionId(null)
    } else {
      setPlayingSessionId(session.id)
    }
    console.log("Playing session:", session)
  }

  // Play saved audio file using global audio player
  const handlePlaySavedAudio = useCallback(
    async (audioFile: SavedAudioFile) => {
      // If this track is already playing, the global player will handle pause/resume
      // If it's a different track, it will replace the current one
      playTrack(audioFile, () => {
        // Call updateProgressOnCompletion when audio ends
        updateProgressOnCompletion(audioFile.audio_duration)
      })

      // Update local state for UI consistency
      setPlayingSessionId(audioFile.id)
    },
    [playTrack],
  )

  const handleDeleteSession = (sessionId: string) => {
    const updatedSessions = savedSessions.filter((session) => session.id !== sessionId)
    setSavedSessions(updatedSessions)
    localStorage.setItem("savedMeditationSessions", JSON.stringify(updatedSessions))
    setDeleteConfirmId(null)
  }

  const handleDeleteClick = (sessionId: string) => {
    setDeleteConfirmId(sessionId)
  }

  const handleCancelDelete = () => {
    setDeleteConfirmId(null)
  }

  const handleSaveEdit = (sessionId: string) => {
    const updatedSessions = savedSessions.map((session) =>
      session.id === sessionId ? { ...session, title: editingTitle } : session,
    )
    setSavedSessions(updatedSessions)
    localStorage.setItem("savedMeditationSessions", JSON.stringify(updatedSessions))
    setEditingSessionId(null)
  }

  const handleCancelEdit = () => {
    setEditingSessionId(null)
  }

  const handleEditSession = (session: SavedSession) => {
    setEditingSessionId(session.id)
    setEditingTitle(session.title)
  }

  // Delete saved audio file
  const handleDeleteSavedAudio = async (audioId: string) => {
    try {
      const result = await AudioManager.deleteAudioFile(audioId)
      if (result.success) {
        setSavedAudioFiles((prev) => prev.filter((audio) => audio.id !== audioId))
        setDeleteConfirmId(null)
        toast({
          title: "Audio Deleted",
          description: "Your saved audio has been deleted successfully.",
          variant: "default",
        })
      } else {
        toast({
          title: "Delete Failed",
          description: result.error || "Failed to delete the audio file. Please try again.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error deleting saved audio:", error)
      toast({
        title: "Delete Error",
        description: "An error occurred while deleting the audio. Please try again.",
        variant: "destructive",
      })
    }
  }

  const canGenerate = prompt.trim().length > 0

  const handleAddToQueue = useCallback(
    async (audioFile: SavedAudioFile) => {
      if (!currentTrack) {
        // If nothing is playing, play immediately
        playTrack(audioFile, () => {
          updateProgressOnCompletion(audioFile.audio_duration)
        })
      } else {
        // If something is playing, add to queue
        addToQueue(audioFile, () => {
          updateProgressOnCompletion(audioFile.audio_duration)
        })
      }
    },
    [currentTrack, playTrack, addToQueue],
  )

  const handleSuggestPrompt = () => {
    const prompts = [
      "I need help releasing stress and anxiety from my day",
      "Help me cultivate gratitude and positive thinking",
      "I want to improve my focus and concentration",
      "Guide me through a body scan for relaxation",
      "I need support with sleep and winding down",
    ]
    const randomPrompt = prompts[Math.floor(Math.random() * prompts.length)]
    setPrompt(randomPrompt)
  }

  return (
    <div className="h-screen bg-background flex flex-col max-w-md mx-auto lg:max-w-lg xl:max-w-xl">
      {/* Header */}
      <header className="flex items-center p-3 border-b border-border/10">
        <Button variant="ghost" size="icon" onClick={handleBack} className="mr-2">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-sm font-normal text-foreground">Create a Custom Session</h1>
      </header>

      {/* Tab Toggle */}
      <div className="flex p-3 gap-1.5">
        <Button
          onClick={() => setActiveTab("new")}
          className={`flex-1 rounded-md h-7 text-xs font-normal transition-all ${
            activeTab === "new" ? "text-white shadow-sm" : "bg-transparent text-muted-foreground hover:bg-muted/50"
          }`}
          style={
            activeTab === "new"
              ? {
                  backgroundColor: "var(--color-sage)",
                }
              : {}
          }
        >
          New
        </Button>
        <Button
          onClick={() => setActiveTab("saved")}
          className={`flex-1 rounded-md h-7 text-xs font-normal transition-all ${
            activeTab === "saved" ? "text-white shadow-sm" : "bg-transparent text-muted-foreground hover:bg-muted/50"
          }`}
          style={
            activeTab === "saved"
              ? {
                  backgroundColor: "var(--color-sage)",
                }
              : {}
          }
        >
          Saved
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === "new" ? (
          generatedSession ? (
            <div className="p-3">
              <GeneratedSessionCard
                generatedSession={generatedSession}
                onPlayPause={handlePlayPause}
                onSaveAudio={handleSaveAudio}
                onRegenerate={handleRegenerate}
                isAudioLoading={isAudioLoading}
                isSaved={isSaved}
                isPlaying={currentTrack?.id === "temp-generated-session" && globalIsPlaying}
                currentTime={currentTrack?.id === "temp-generated-session" ? globalCurrentTime : 0}
                duration={globalDuration}
                sessionDuration={sessionDuration}
              />
            </div>
          ) : (
            <SessionGeneratorTab
              prompt={prompt}
              setPrompt={setPrompt}
              selectedTechniques={selectedTechniques}
              setSelectedTechniques={setSelectedTechniques}
              selectedVoice={selectedVoice}
              setSelectedVoice={setSelectedVoice}
              selectedBackgroundMusic={selectedBackgroundMusic}
              setSelectedBackgroundMusic={setSelectedBackgroundMusic}
              selectedGuidanceType={selectedGuidanceType}
              setSelectedGuidanceType={setSelectedGuidanceType}
              sessionDuration={sessionDuration}
              setSessionDuration={setSessionDuration}
              onGenerateSession={handleGenerateSession}
              onSuggestPrompt={handleSuggestPrompt}
              isAudioLoading={isAudioLoading}
              canGenerate={canGenerate}
            />
          )
        ) : (
          <SavedSessionsTab
            savedSessions={savedSessions}
            savedAudioFiles={savedAudioFiles}
            editingSessionId={editingSessionId}
            editingTitle={editingTitle}
            setEditingTitle={setEditingTitle}
            playingSessionId={playingSessionId}
            currentTrack={currentTrack}
            globalIsPlaying={globalIsPlaying}
            globalCurrentTime={globalCurrentTime}
            onPlaySavedAudio={handlePlaySavedAudio}
            onAddToQueue={handleAddToQueue}
            onPlaySession={handlePlaySession}
            onEditSession={handleEditSession}
            onSaveEdit={handleSaveEdit}
            onCancelEdit={handleCancelEdit}
            onDeleteClick={handleDeleteClick}
          />
        )}
      </div>

      <DeleteConfirmationModal
        isOpen={!!deleteConfirmId}
        onConfirm={() => {
          // Check if it's a saved audio file or a saved session
          const isAudioFile = savedAudioFiles.some((audio) => audio.id === deleteConfirmId)
          if (isAudioFile) {
            handleDeleteSavedAudio(deleteConfirmId!)
          } else {
            handleDeleteSession(deleteConfirmId!)
          }
        }}
        onCancel={handleCancelDelete}
      />
    </div>
  )
}
