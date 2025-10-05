import { createClient } from "@/lib/supabase/client"

export interface SavedAudioFile {
  id: string
  user_id: string
  title: string
  audio_data_base64: string
  audio_duration?: number
  prompt?: string
  voice_used?: string
  created_at: string
  updated_at: string
}

export class AudioManager {
  private static STORAGE_KEY = "savedAudioFiles"

  /**
   * Save audio file to Supabase database
   */
  static async saveAudioFile(data: {
    title: string
    audioDataBase64: string
    audioDuration?: number
    prompt?: string
    voiceUsed?: string
  }): Promise<{ success: boolean; data?: SavedAudioFile; error?: string }> {
    try {
      console.log("[v0] Saving audio file to Supabase database...")

      const supabase = createClient()

      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user?.id) {
        console.error("User not authenticated:", userError)
        return {
          success: false,
          error: "Authentication required to save audio files. Please log in and try again.",
        }
      }

      const audioFile = {
        user_id: user.id,
        title: data.title,
        audio_data_base64: data.audioDataBase64,
        audio_duration: data.audioDuration,
        prompt: data.prompt || null,
        voice_used: data.voiceUsed || null,
      }

      const { data: savedAudio, error } = await supabase.from("saved_audio_files").insert(audioFile).select().single()

      if (error) {
        console.error("Error saving to Supabase:", error)
        return { success: false, error: error.message || "Database error occurred" }
      }

      console.log("[v0] Audio file saved successfully to database:", savedAudio.id)
      return { success: true, data: savedAudio }
    } catch (error) {
      console.error("Error saving audio file to database:", error)
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error occurred",
      }
    }
  }

  // These methods are no longer needed since we require authentication

  /**
   * Get all saved audio files from Supabase database
   */
  static async getSavedAudioFiles(): Promise<SavedAudioFile[]> {
    try {
      console.log("[v0] Loading audio files from Supabase database...")

      const supabase = createClient()

      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user?.id) {
        console.error("User not authenticated:", userError)
        return []
      }

      const { data: audioFiles, error } = await supabase
        .from("saved_audio_files")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })

      if (error) {
        console.error("Error loading from Supabase:", error)
        return []
      }

      console.log("[v0] Loaded audio files from database:", audioFiles?.length || 0)
      return audioFiles || []
    } catch (error) {
      console.error("Error loading audio files from database:", error)
      return []
    }
  }

  /**
   * Delete a saved audio file from Supabase database
   */
  static async deleteAudioFile(audioId: string): Promise<{ success: boolean; error?: string }> {
    try {
      console.log("[v0] Deleting audio file from Supabase database:", audioId)

      const supabase = createClient()

      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user?.id) {
        console.error("User not authenticated:", userError)
        return { success: false, error: "Authentication required to delete audio files." }
      }

      const { error } = await supabase.from("saved_audio_files").delete().eq("id", audioId).eq("user_id", user.id) // Ensure user can only delete their own files

      if (error) {
        console.error("Error deleting from Supabase:", error)
        return { success: false, error: error.message || "Database error occurred" }
      }

      console.log("[v0] Audio file deleted successfully from database:", audioId)
      return { success: true }
    } catch (error) {
      console.error("Error deleting audio file from database:", error)
      return { success: false, error: error instanceof Error ? error.message : "Unknown error occurred" }
    }
  }
}
