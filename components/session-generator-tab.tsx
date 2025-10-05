"use client"

import type React from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { VOICES } from "@/lib/voice-config"
import { Lightbulb, Loader2 } from "lucide-react"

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

interface SessionGeneratorTabProps {
  prompt: string
  setPrompt: (prompt: string) => void
  selectedTechniques: string[]
  setSelectedTechniques: (techniques: string[]) => void
  selectedVoice: string
  setSelectedVoice: (voice: string) => void
  selectedBackgroundMusic: string
  setSelectedBackgroundMusic: (music: string) => void
  selectedGuidanceType: string
  setSelectedGuidanceType: (type: string) => void
  sessionDuration: number
  setSessionDuration: (duration: number) => void
  onGenerateSession: () => void
  onSuggestPrompt: () => void
  isAudioLoading: boolean
  canGenerate: boolean
}

export function SessionGeneratorTab({
  prompt,
  setPrompt,
  selectedTechniques,
  setSelectedTechniques,
  selectedVoice,
  setSelectedVoice,
  selectedBackgroundMusic,
  setSelectedBackgroundMusic,
  selectedGuidanceType,
  setSelectedGuidanceType,
  sessionDuration,
  setSessionDuration,
  onGenerateSession,
  onSuggestPrompt,
  isAudioLoading,
  canGenerate,
}: SessionGeneratorTabProps) {
  const handleTechniqueToggle = (technique: string) => {
    setSelectedTechniques(
      selectedTechniques.includes(technique)
        ? selectedTechniques.filter((t) => t !== technique)
        : [...selectedTechniques, technique],
    )
  }

  const handleVoiceSelect = (voice: string) => {
    setSelectedVoice(selectedVoice === voice ? "" : voice)
  }

  const handleBackgroundMusicSelect = (music: string) => {
    setSelectedBackgroundMusic(selectedBackgroundMusic === music ? "" : music)
  }

  const handleGuidanceTypeSelect = (guidanceType: string) => {
    setSelectedGuidanceType(selectedGuidanceType === guidanceType ? "" : guidanceType)
  }

  const handleDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSessionDuration(Number.parseInt(e.target.value))
  }

  return (
    <div className="p-3 space-y-5">
      {/* Prompt Input */}
      <div className="space-y-2">
        <Textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="What do you need? Type your prompt to get started - or press the button to generate."
          className="min-h-[80px] resize-none border border-green-500 rounded-md p-2.5 text-xs bg-background/50 focus:border-green-600 focus:ring-1 focus:ring-green-500/20"
        />
      </div>

      {/* Suggest a prompt button */}
      <Button
        onClick={onSuggestPrompt}
        variant="outline"
        className="w-full rounded-md py-2.5 text-xs font-normal border-border/20 bg-transparent hover:bg-muted/50 transition-all flex items-center justify-center gap-1.5"
      >
        <Lightbulb className="h-3 w-3" />
        Suggest a prompt
      </Button>

      {/* Generate Session Button */}
      <Button
        onClick={onGenerateSession}
        disabled={!canGenerate || isAudioLoading}
        className={`w-full rounded-md py-2.5 text-xs font-normal transition-all ${
          canGenerate && !isAudioLoading ? "text-white shadow-sm" : "bg-muted text-muted-foreground cursor-not-allowed"
        }`}
        style={
          canGenerate && !isAudioLoading
            ? {
                backgroundColor: "var(--color-sage)",
              }
            : {}
        }
      >
        {isAudioLoading ? (
          <div className="flex items-center gap-2">
            <Loader2 className="h-3 w-3 animate-spin" />
            Generating...
          </div>
        ) : (
          "Generate Session"
        )}
      </Button>

      {/* Techniques */}
      <div className="space-y-2">
        <h3 className="text-xs font-medium text-muted-foreground">Techniques</h3>
        <div className="grid grid-cols-2 gap-1.5">
          {TECHNIQUES.slice(0, -1).map((technique) => (
            <Button
              key={technique}
              onClick={() => handleTechniqueToggle(technique)}
              variant="outline"
              className={`rounded-md py-2 text-xs font-normal border-border/20 transition-all ${
                selectedTechniques.includes(technique) ? "text-white border-sage/30" : "hover:bg-muted/50"
              }`}
              style={
                selectedTechniques.includes(technique)
                  ? {
                      backgroundColor: "var(--color-sage)",
                    }
                  : {}
              }
            >
              {technique}
            </Button>
          ))}
        </div>
        {/* Unguided - full width */}
        <Button
          onClick={() => handleTechniqueToggle("Unguided")}
          variant="outline"
          className={`w-full rounded-md py-2 text-xs font-normal border-border/20 transition-all ${
            selectedTechniques.includes("Unguided") ? "text-white border-sage/30" : "hover:bg-muted/50"
          }`}
          style={
            selectedTechniques.includes("Unguided")
              ? {
                  backgroundColor: "var(--color-sage)",
                }
              : {}
          }
        >
          Unguided
        </Button>
      </div>

      {/* Voice */}
      <div className="space-y-2">
        <h3 className="text-xs font-medium text-muted-foreground">Voice</h3>
        <div className="grid grid-cols-2 gap-1.5">
          {VOICES.map((voice) => (
            <Button
              key={voice.name}
              onClick={() => handleVoiceSelect(voice.name)}
              variant="outline"
              className={`rounded-md p-2 text-left h-auto border-border/20 transition-all ${
                selectedVoice === voice.name ? "text-white border-sage/30" : "hover:bg-muted/50"
              }`}
              style={
                selectedVoice === voice.name
                  ? {
                      backgroundColor: "var(--color-sage)",
                    }
                  : {}
              }
            >
              <div>
                <div className="text-xs font-normal">{voice.name}</div>
                <div className="text-[10px] text-muted-foreground/60 mt-0.5 leading-tight">{voice.description}</div>
              </div>
            </Button>
          ))}
        </div>
      </div>

      {/* Background Music */}
      <div className="space-y-2">
        <h3 className="text-xs font-medium text-muted-foreground">Background Music</h3>
        <div className="grid grid-cols-2 gap-1.5">
          {BACKGROUND_MUSIC.map((music) => (
            <Button
              key={music}
              onClick={() => handleBackgroundMusicSelect(music)}
              variant="outline"
              className={`rounded-md py-2 text-xs font-normal border-border/20 transition-all ${
                selectedBackgroundMusic === music ? "text-white border-sage/30" : "hover:bg-muted/50"
              }`}
              style={
                selectedBackgroundMusic === music
                  ? {
                      backgroundColor: "var(--color-sage)",
                    }
                  : {}
              }
            >
              {music}
            </Button>
          ))}
        </div>
      </div>

      {/* Guidance Type */}
      <div className="space-y-2">
        <h3 className="text-xs font-medium text-muted-foreground">Guidance Type</h3>
        <div className="space-y-1.5">
          {GUIDANCE_TYPES.map((guidance) => (
            <Button
              key={guidance.name}
              onClick={() => handleGuidanceTypeSelect(guidance.name)}
              variant="outline"
              className={`w-full rounded-md p-2 h-auto border-border/20 transition-all justify-start text-left ${
                selectedGuidanceType === guidance.name ? "text-white border-sage/30" : "hover:bg-muted/50"
              }`}
              style={
                selectedGuidanceType === guidance.name
                  ? {
                      backgroundColor: "var(--color-sage)",
                    }
                  : {}
              }
            >
              <div className="w-full text-left">
                <div className="text-xs font-normal text-left">{guidance.name}</div>
                <div className="text-[10px] text-muted-foreground/60 leading-tight break-words hyphens-auto text-left">
                  {guidance.description}
                </div>
              </div>
            </Button>
          ))}
        </div>
      </div>

      {/* Duration */}
      <div className="space-y-2">
        <h3 className="text-xs font-medium text-muted-foreground">
          Duration: {sessionDuration} minute{sessionDuration !== 1 ? "s" : ""}
        </h3>
        <div className="px-0.5">
          <input
            type="range"
            min="1"
            max="20"
            value={sessionDuration}
            onChange={handleDurationChange}
            className="w-full h-1 bg-muted rounded appearance-none cursor-pointer slider"
            style={{
              background: `linear-gradient(to right, var(--color-sage) 0%, var(--color-sage) ${((sessionDuration - 1) / 19) * 100}%, var(--muted) ${((sessionDuration - 1) / 19) * 100}%, var(--muted) 100%)`,
            }}
          />
          <style jsx>{`
            .slider::-webkit-slider-thumb {
              appearance: none;
              height: 16px;
              width: 16px;
              border-radius: 50%;
              background: var(--color-sage);
              cursor: pointer;
              border: 2px solid white;
              box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            }
            .slider::-moz-range-thumb {
              height: 16px;
              width: 16px;
              border-radius: 50%;
              background: var(--color-sage);
              cursor: pointer;
              border: 2px solid white;
              box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            }
          `}</style>
          <div className="flex justify-between text-[10px] text-muted-foreground/60 mt-1">
            <span>1 min</span>
            <span>20 min</span>
          </div>
        </div>
      </div>

      {/* Second Generate Session button */}
      <div className="pt-1">
        <Button
          onClick={onGenerateSession}
          disabled={!canGenerate || isAudioLoading}
          className={`w-full rounded-md py-2.5 text-xs font-normal transition-all ${
            canGenerate && !isAudioLoading
              ? "text-white shadow-sm"
              : "bg-muted text-muted-foreground cursor-not-allowed"
          }`}
          style={
            canGenerate && !isAudioLoading
              ? {
                  backgroundColor: "var(--color-sage)",
                }
              : {}
          }
        >
          {isAudioLoading ? (
            <div className="flex items-center gap-2">
              <Loader2 className="h-3 w-3 animate-spin" />
              Generating...
            </div>
          ) : (
            "Generate Session"
          )}
        </Button>
      </div>
    </div>
  )
}
