export interface OnboardingData {
  goal: string
  timeAvailable: string
  experienceLevel: string
}

export interface StreakData {
  currentStreak: number
  longestStreak: number
  totalSessions: number
  totalCheckins: number
  totalMinutes: number
  lastCompletedDate: string | null
  weeklyData: Array<{
    date: string
    completed: boolean
  }>
}

export interface SavedSession {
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

export interface UserSettings {
  displayName: string
  notificationsEnabled: boolean
  reminderTime: string
  theme: string
  voice: string
  voiceAgentId: string
}

export class DatabaseManager {
  static async saveOnboardingData(data: OnboardingData): Promise<void> {
    if (typeof window !== "undefined") {
      localStorage.setItem("onboardingData", JSON.stringify(data))
    }
  }

  static async getOnboardingData(): Promise<OnboardingData | null> {
    if (typeof window === "undefined") return null

    const stored = localStorage.getItem("onboardingData")
    return stored ? JSON.parse(stored) : null
  }

  static async getStreakData(userId?: string): Promise<StreakData> {
    const { StreakManager } = await import("@/lib/streak-manager")
    return StreakManager.getStreakData()
  }

  static async completeSession(userId?: string): Promise<StreakData> {
    const { StreakManager } = await import("@/lib/streak-manager")
    return StreakManager.completeSession()
  }

  static async getSavedSessions(): Promise<SavedSession[]> {
    console.log("[v0] Loading saved sessions from Supabase database...")

    try {
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()

      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        console.error("User not authenticated:", userError)
        // Fallback to localStorage if user not authenticated
        return this.getSavedSessionsFromLocalStorage()
      }

      const { data: sessions, error } = await supabase
        .from("saved_sessions")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })

      if (error) {
        console.error("Error loading saved sessions from Supabase:", error)
        // Fallback to localStorage on error
        return this.getSavedSessionsFromLocalStorage()
      }

      console.log("[v0] Loaded saved sessions from database:", sessions?.length || 0)
      return sessions || []
    } catch (error) {
      console.error("Error loading saved sessions from database:", error)
      // Fallback to localStorage on error
      return this.getSavedSessionsFromLocalStorage()
    }
  }

  static async saveSession(
    session: Omit<SavedSession, "id" | "createdAt">,
  ): Promise<{ success: boolean; error?: string }> {
    console.log("[v0] Saving session to Supabase database...")

    try {
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()

      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        console.error("User not authenticated:", userError)
        // Fallback to localStorage if user not authenticated
        this.saveSessionToLocalStorage(session)
        return { success: true }
      }

      const sessionData = {
        user_id: user.id,
        title: session.title,
        duration: session.duration,
        prompt: session.prompt,
        techniques: session.techniques,
        voice: session.voice || null,
        background_music: session.backgroundMusic || null,
        guidance_type: session.guidanceType || null,
        session_duration: session.sessionDuration || null,
      }

      const { error } = await supabase.from("saved_sessions").insert(sessionData)

      if (error) {
        console.error("Error saving session to Supabase:", error)
        // Fallback to localStorage on error
        this.saveSessionToLocalStorage(session)
        return { success: false, error: error.message || "Database error occurred" }
      }

      console.log("[v0] Session saved successfully to database")
      return { success: true }
    } catch (error) {
      console.error("Error saving session to database:", error)
      // Fallback to localStorage on error
      this.saveSessionToLocalStorage(session)
      return { success: false, error: error instanceof Error ? error.message : "Unknown error occurred" }
    }
  }

  static async deleteSession(sessionId: string): Promise<void> {
    console.log("[v0] Deleting session from Supabase database:", sessionId)

    try {
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()

      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        console.error("User not authenticated:", userError)
        // Fallback to localStorage if user not authenticated
        return this.deleteSessionFromLocalStorage(sessionId)
      }

      const { error } = await supabase.from("saved_sessions").delete().eq("id", sessionId).eq("user_id", user.id) // Ensure user can only delete their own sessions

      if (error) {
        console.error("Error deleting session from Supabase:", error)
        // Fallback to localStorage on error
        return this.deleteSessionFromLocalStorage(sessionId)
      }

      console.log("[v0] Session deleted successfully from database:", sessionId)
    } catch (error) {
      console.error("Error deleting session from database:", error)
      // Fallback to localStorage on error
      return this.deleteSessionFromLocalStorage(sessionId)
    }
  }

  static async updateSession(sessionId: string, updates: Partial<SavedSession>): Promise<void> {
    console.log("[v0] Updating session in Supabase database:", sessionId)

    try {
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()

      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        console.error("User not authenticated:", userError)
        // Fallback to localStorage if user not authenticated
        return this.updateSessionInLocalStorage(sessionId, updates)
      }

      // Convert updates to database format
      const updateData: any = {}
      if (updates.title) updateData.title = updates.title
      if (updates.duration) updateData.duration = updates.duration
      if (updates.prompt) updateData.prompt = updates.prompt
      if (updates.techniques) updateData.techniques = updates.techniques
      if (updates.voice) updateData.voice = updates.voice
      if (updates.backgroundMusic) updateData.background_music = updates.backgroundMusic
      if (updates.guidanceType) updateData.guidance_type = updates.guidanceType
      if (updates.sessionDuration) updateData.session_duration = updates.sessionDuration

      const { error } = await supabase
        .from("saved_sessions")
        .update(updateData)
        .eq("id", sessionId)
        .eq("user_id", user.id) // Ensure user can only update their own sessions

      if (error) {
        console.error("Error updating session in Supabase:", error)
        // Fallback to localStorage on error
        return this.updateSessionInLocalStorage(sessionId, updates)
      }

      console.log("[v0] Session updated successfully in database:", sessionId)
    } catch (error) {
      console.error("Error updating session in database:", error)
      // Fallback to localStorage on error
      return this.updateSessionInLocalStorage(sessionId, updates)
    }
  }

  static async getUserSettings(): Promise<UserSettings | null> {
    if (typeof window === "undefined") return null

    const stored = localStorage.getItem("userSettings")
    return stored ? JSON.parse(stored) : null
  }

  static async saveUserSettings(settings: UserSettings): Promise<void> {
    if (typeof window !== "undefined") {
      localStorage.setItem("userSettings", JSON.stringify(settings))
      localStorage.setItem("userFirstName", settings.displayName)
    }
  }

  static async updateUserSettings(userId: string, userData: any): Promise<void> {
    console.log("[v0] updateUserSettings called with:", userData)

    try {
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()

      if (userData.display_name) {
        const { error: profileError } = await supabase
          .from("profiles")
          .update({
            display_name: userData.display_name,
          })
          .eq("id", userId)

        if (profileError) {
          console.error("[v0] Error updating profile:", profileError)
          throw profileError
        }
      }

      if (userData.settings) {
        const { error: settingsError } = await supabase.from("user_settings").upsert({
          user_id: userId,
          notifications_enabled: userData.settings.notificationsEnabled,
          reminder_time: userData.settings.reminderTime,
          dark_mode: userData.settings.darkMode,
          voice: userData.settings.voice || "Sage",
          voice_agent_id: userData.settings.voiceAgentId || "sage-agent-id",
          updated_at: new Date().toISOString(),
        })

        if (settingsError) {
          console.error("[v0] Error updating user settings:", settingsError)
          throw settingsError
        }
      }

      if (userData.onboarding_data) {
        const { error: onboardingError } = await supabase.from("onboarding_data").upsert(
          {
            user_id: userId,
            goal: userData.onboarding_data.goal,
            time_available: userData.onboarding_data.timeAvailable,
            experience_level: userData.onboarding_data.experienceLevel,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "user_id",
          },
        )

        if (onboardingError) {
          console.error("[v0] Error updating onboarding data:", onboardingError)
          throw onboardingError
        }
      }

      console.log("[v0] Successfully updated user settings in database")
    } catch (error) {
      console.error("[v0] Error in updateUserSettings:", error)
      throw error
    }
  }

  static async resetUserData(userId: string): Promise<void> {
    if (typeof window !== "undefined") {
      localStorage.removeItem("onboardingData")
      localStorage.removeItem("savedSessions")
      localStorage.removeItem("userSettings")
      localStorage.removeItem("userFirstName")
      localStorage.removeItem("air_streak_data")
    }
  }

  static async deleteUserAccount(userId: string): Promise<void> {
    await this.resetUserData(userId)
  }

  // Atomic update function for transaction-safe updates
  static async updateUserSettingsAtomic(userId: string, userData: any): Promise<void> {
    console.log("[v0] updateUserSettingsAtomic called with:", userData)

    try {
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()

      const { data, error } = await supabase.rpc("update_user_data", {
        p_user_id: userId,
        p_display_name: userData.display_name,
        p_settings: userData.settings
          ? {
              notificationsEnabled: userData.settings.notificationsEnabled,
              reminderTime: userData.settings.reminderTime,
              darkMode: userData.settings.darkMode,
              voice: userData.settings.voice,
              voiceAgentId: userData.settings.voiceAgentId,
            }
          : null,
        p_onboarding_data: userData.onboarding_data
          ? {
              goal: userData.onboarding_data.goal,
              timeAvailable: userData.onboarding_data.timeAvailable,
              experienceLevel: userData.onboarding_data.experienceLevel,
            }
          : null,
      })

      if (error) {
        console.error("[v0] Error in atomic update:", error)
        throw error
      }

      console.log("[v0] Successfully updated user data atomically:", data)
    } catch (error) {
      console.error("[v0] Error in updateUserSettingsAtomic:", error)
      throw error
    }
  }

  static async getUserData(userId: string): Promise<any> {
    console.log("[v0] getUserData called for user:", userId)
    console.log("[v0] User ID type:", typeof userId)
    console.log("[v0] User ID length:", userId.length)
    console.log("[v0] getUserData call stack:", new Error().stack)

    if (userId === "local-user") {
      console.error("[v0] INVALID: getUserData called with 'local-user' - this should not happen!")
      console.error("[v0] Call stack:", new Error().stack)
      throw new Error("Invalid user ID: 'local-user' is not a valid UUID")
    }

    try {
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()

      // Fetch user profile data
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", userId)
        .single()

      if (profileError && profileError.code !== "PGRST116") {
        console.error("[v0] Error fetching profile:", profileError)
      }

      const { data: settingsData, error: settingsError } = await supabase
        .from("user_settings")
        .select("notifications_enabled, reminder_time, dark_mode, voice, voice_agent_id")
        .eq("user_id", userId)
        .single()

      if (settingsError && settingsError.code !== "PGRST116") {
        console.error("[v0] Error fetching settings:", settingsError)
      }

      const { data: onboardingData, error: onboardingError } = await supabase
        .from("onboarding_data")
        .select("goal, time_available, experience_level")
        .eq("user_id", userId)
        .single()

      if (onboardingError && onboardingError.code !== "PGRST116") {
        console.error("[v0] Error fetching onboarding data:", onboardingError)
      }

      const userData = {
        display_name: profileData?.display_name || "",
        settings: settingsData
          ? {
              notificationsEnabled: settingsData.notifications_enabled || false,
              reminderTime: settingsData.reminder_time || "09:00",
              darkMode: settingsData.dark_mode || false,
              voice: settingsData.voice || "Sage",
              voiceAgentId: settingsData.voice_agent_id || "sage-agent-id",
            }
          : null,
        onboarding_data: onboardingData
          ? {
              goal: onboardingData.goal || "Reduce stress & anxiety",
              timeAvailable: onboardingData.time_available || "3-5 minutes when possible",
              experienceLevel: onboardingData.experience_level || "Complete beginner",
            }
          : null,
      }

      console.log("[v0] Successfully fetched user data from database:", userData)
      return userData
    } catch (error) {
      console.error("[v0] Error fetching user data from database:", error)

      // Fallback to localStorage
      console.log("[v0] Falling back to localStorage")
      const onboardingData = await this.getOnboardingData()
      const userSettings = await this.getUserSettings()
      const firstName = typeof window !== "undefined" ? localStorage.getItem("userFirstName") : null

      return {
        display_name: firstName || userSettings?.displayName || "",
        settings: userSettings
          ? {
              notificationsEnabled: userSettings.notificationsEnabled,
              reminderTime: userSettings.reminderTime,
              darkMode: userSettings.theme === "dark",
              voice: "Sage",
              voiceAgentId: "sage-agent-id",
            }
          : null,
        onboarding_data: onboardingData,
      }
    }
  }

  private static getDefaultStreakData(): StreakData {
    return {
      currentStreak: 0,
      longestStreak: 0,
      totalSessions: 0,
      totalCheckins: 0,
      totalMinutes: 0,
      lastCompletedDate: null,
      weeklyData: [],
    }
  }

  private static getSavedSessionsFromLocalStorage(): SavedSession[] {
    if (typeof window === "undefined") return []
    const stored = localStorage.getItem("savedSessions")
    return stored ? JSON.parse(stored) : []
  }

  private static saveSessionToLocalStorage(session: Omit<SavedSession, "id" | "createdAt">): void {
    if (typeof window === "undefined") return

    const sessions = this.getSavedSessionsFromLocalStorage()
    const newSession: SavedSession = {
      ...session,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
    }

    sessions.push(newSession)
    localStorage.setItem("savedSessions", JSON.stringify(sessions))
    console.log("Session saved to localStorage:", newSession.id)
  }

  private static deleteSessionFromLocalStorage(sessionId: string): void {
    if (typeof window === "undefined") return

    const sessions = this.getSavedSessionsFromLocalStorage()
    const filtered = sessions.filter((s) => s.id !== sessionId)
    localStorage.setItem("savedSessions", JSON.stringify(filtered))
    console.log("Session deleted from localStorage:", sessionId)
  }

  private static updateSessionInLocalStorage(sessionId: string, updates: Partial<SavedSession>): void {
    if (typeof window === "undefined") return

    const sessions = this.getSavedSessionsFromLocalStorage()
    const index = sessions.findIndex((s) => s.id === sessionId)

    if (index >= 0) {
      sessions[index] = { ...sessions[index], ...updates }
      localStorage.setItem("savedSessions", JSON.stringify(sessions))
      console.log("Session updated in localStorage:", sessionId)
    }
  }
}
