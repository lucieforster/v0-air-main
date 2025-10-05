export interface VoiceOption {
  name: string
  description: string
  agentId: string
}

export const VOICES: VoiceOption[] = [
  { name: "Marcus", description: "Rich, grounding tones", agentId: "a1TnjruAs5jTzdrjL8Vd" },
  { name: "Sarah", description: "A gentle, soothing voice", agentId: "zA6D7RyKdc2EClouEMkP" },
  { name: "Lucie", description: "Nurturing and comforting", agentId: "gt7R9unMYqdQYtFbuUW5" },
]

export const DEFAULT_VOICE = VOICES[0].name
export const DEFAULT_VOICE_AGENT_ID = VOICES[0].agentId
export const DEFAULT_SESSION_DURATION = 1 // minutes
