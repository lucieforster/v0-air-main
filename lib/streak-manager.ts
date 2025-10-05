interface StreakData {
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

export class StreakManager {
  private static getLocalDateString(): string {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, "0")
    const day = String(now.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
  }

  private static getLocalDateStringFromDate(date: Date): string {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
  }

  static async getStreakData(userId: string): Promise<StreakData> {
    console.log("[v0] StreakManager.getStreakData called for user:", userId)

    if (!userId || userId === "anonymous" || typeof userId !== "string" || userId.length < 10) {
      console.error("[v0] Invalid user ID provided to getStreakData:", userId)
      return this.getDefaultData()
    }

    try {
      // Fetch user progress data
      const progressResponse = await fetch(`/api/n8n/progress?user_id=${userId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      console.log("[v0] Progress API response status:", progressResponse.status)

      if (!progressResponse.ok) {
        console.error("[v0] Failed to fetch progress data:", progressResponse.statusText)
        return this.getDefaultData()
      }

      const progressData = await progressResponse.json()
      console.log("[v0] Progress API response data:", progressData)

      const progress = progressData.progress?.find((p: any) => p.user_id === userId) || progressData.progress?.[0]
      console.log("[v0] Found progress record:", progress)

      if (!progress) {
        console.log("[v0] No progress record found, returning default data")
        return this.getDefaultData()
      }

      // Fetch weekly progress data for calendar
      let weeklyData: Array<{ date: string; completed: boolean }> = []
      try {
        const weeklyResponse = await fetch(`/api/weekly-progress?user_id=${userId}&days_back=30`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        })

        if (weeklyResponse.ok) {
          const weeklyDataResponse = await weeklyResponse.json()
          weeklyData = weeklyDataResponse.weeklyProgress?.map((wp: any) => ({
            date: wp.date,
            completed: wp.completed,
          })) || []
          console.log("[v0] Loaded weekly progress data:", weeklyData.length, "entries")
        } else {
          console.log("[v0] No weekly progress data available")
        }
      } catch (weeklyError) {
        console.error("[v0] Error fetching weekly progress:", weeklyError)
      }

      const streakData = {
        currentStreak: progress.current_streak || 0,
        longestStreak: progress.longest_streak || 0,
        totalSessions: progress.total_sessions || 0,
        totalCheckins: progress.total_checkins || 0,
        totalMinutes: progress.total_minutes || 0,
        lastCompletedDate: progress.last_completed_date || null,
        weeklyData,
      }

      console.log("[v0] Returning streak data:", streakData)
      return streakData
    } catch (error) {
      console.error("[v0] Error fetching streak data:", error)
      return this.getDefaultData()
    }
  }

  private static getDefaultData(): StreakData {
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

  private static updateWeeklyData(
    weeklyData: Array<{ date: string; completed: boolean }>,
    completedDate: string,
  ): Array<{ date: string; completed: boolean }> {
    const weekData = [...weeklyData]
    const today = new Date(completedDate)
    const startOfWeek = new Date(today)
    startOfWeek.setDate(today.getDate() - today.getDay())

    // Generate 7 days starting from start of week
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek)
      date.setDate(startOfWeek.getDate() + i)
      const dateStr = this.getLocalDateStringFromDate(date)

      const existingIndex = weekData.findIndex((d) => d.date === dateStr)
      if (existingIndex >= 0) {
        weekData[existingIndex].completed = dateStr === completedDate
      } else {
        weekData.push({
          date: dateStr,
          completed: dateStr === completedDate,
        })
      }
    }

    return weekData
  }

  static async completeSession(userId: string): Promise<StreakData> {
    console.log("[v0] StreakManager.completeSession called for user:", userId)
    const data = await this.getStreakData(userId)
    const today = this.getLocalDateString()

    console.log("[v0] StreakManager.completeSession - today:", today, "lastCompletedDate:", data.lastCompletedDate)

    // Don't increment streak if already completed today
    if (data.lastCompletedDate === today) {
      console.log("[v0] Session already completed today, returning existing data")
      return data
    }

    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayStr = this.getLocalDateStringFromDate(yesterday)

    // Update streak
    if (data.lastCompletedDate === yesterdayStr) {
      // Continuing streak
      data.currentStreak += 1
      console.log("[v0] Continuing streak, new streak:", data.currentStreak)
    } else if (data.lastCompletedDate === null || data.lastCompletedDate < yesterdayStr) {
      // Starting new streak
      data.currentStreak = 1
      console.log("[v0] Starting new streak")
    }

    // Update longest streak
    if (data.currentStreak > data.longestStreak) {
      data.longestStreak = data.currentStreak
      console.log("[v0] New longest streak:", data.longestStreak)
    }

    // Update last completed date (but don't increment totalSessions here)
    data.lastCompletedDate = today

    console.log("[v0] Session completed, updated data:", data)

    // Update weekly data
    data.weeklyData = this.updateWeeklyData(data.weeklyData, today)

    return data
  }

  // Complete a check-in session (home page)
  static async completeCheckin(audioDurationSeconds = 0, userId: string): Promise<StreakData> {
    console.log(
      "[v0] StreakManager.completeCheckin called - audioDurationSeconds:",
      audioDurationSeconds,
      "userId:",
      userId,
    )

    if (!userId || userId === "anonymous" || typeof userId !== "string" || userId.length < 10) {
      console.error("[v0] Invalid user ID provided to completeCheckin:", userId)
      throw new Error("User must be authenticated to complete check-in")
    }

    const data = await this.completeSession(userId)

    // Always update check-in specific counters
    data.totalSessions += 1 // Home page audio counts as a session
    data.totalCheckins += 1 // Home page audio counts as a checkin
    data.totalMinutes += Math.round(audioDurationSeconds / 60) // Convert seconds to minutes

    console.log("[v0] Check-in completed, updated data:", data)

    // Save to database
    const saveResult = await this.saveStreakData(data, userId)
    console.log("[v0] Check-in save result:", saveResult)

    // Save to weekly progress table for calendar
    const today = this.getLocalDateString()
    const sessionMinutes = Math.round(audioDurationSeconds / 60)
    await this.saveWeeklyProgress(userId, today, true, sessionMinutes)

    return data
  }

  // Complete a custom session
  static async completeCustomSession(audioDurationSeconds = 0, userId: string): Promise<StreakData> {
    console.log(
      "[v0] StreakManager.completeCustomSession called - audioDurationSeconds:",
      audioDurationSeconds,
      "userId:",
      userId,
    )

    if (!userId || userId === "anonymous" || typeof userId !== "string" || userId.length < 10) {
      console.error("[v0] Invalid user ID provided to completeCustomSession:", userId)
      throw new Error("User must be authenticated to complete custom session")
    }

    const data = await this.getStreakData(userId)

    // Custom sessions only increment sessions and minutes (not checkins or streak)
    data.totalSessions += 1 // Custom audio counts as a session
    data.totalMinutes += Math.round(audioDurationSeconds / 60) // Convert seconds to minutes

    console.log("[v0] Custom session completed, updated data:", data)

    // Save to database
    const saveResult = await this.saveStreakData(data, userId)
    console.log("[v0] Custom session save result:", saveResult)

    return data
  }

  private static async saveStreakData(data: StreakData, userId: string): Promise<boolean> {
    console.log("[v0] StreakManager.saveStreakData called for user:", userId, "data:", data)

    if (!userId || userId === "anonymous" || typeof userId !== "string" || userId.length < 10) {
      console.error("[v0] Invalid user ID provided to saveStreakData:", userId)
      return false
    }

    try {
      console.log("[v0] About to call /api/sync-progress with payload:", {
        userId,
        currentStreak: data.currentStreak,
        longestStreak: data.longestStreak,
        totalSessions: data.totalSessions,
        totalCheckins: data.totalCheckins,
        totalMinutes: data.totalMinutes,
        lastCompletedDate: data.lastCompletedDate,
      })

      const response = await fetch("/api/sync-progress", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          currentStreak: data.currentStreak,
          longestStreak: data.longestStreak,
          totalSessions: data.totalSessions,
          totalCheckins: data.totalCheckins,
          totalMinutes: data.totalMinutes,
          lastCompletedDate: data.lastCompletedDate,
        }),
      })

      console.log("[v0] Sync progress API response status:", response.status)
      console.log("[v0] Sync progress API response headers:", Object.fromEntries(response.headers.entries()))

      if (!response.ok) {
        const errorText = await response.text()
        console.error("[v0] Failed to save progress to database:", response.statusText, errorText)
        console.error("[v0] Full response details:", {
          status: response.status,
          statusText: response.statusText,
          headers: Object.fromEntries(response.headers.entries()),
          body: errorText,
        })
        return false
      }

      const result = await response.json()
      console.log("[v0] Progress saved to database successfully:", result)
      return true
    } catch (error) {
      console.error("[v0] Error saving progress to database:", error)
      if (error instanceof Error) {
        console.error("[v0] Error stack:", error.stack)
      }
      return false
    }
  }

  private static async saveWeeklyProgress(
    userId: string,
    date: string,
    completed: boolean,
    sessionDurationMinutes: number,
  ): Promise<boolean> {
    console.log("[v0] StreakManager.saveWeeklyProgress called for user:", userId, "date:", date)

    if (!userId || userId === "anonymous" || typeof userId !== "string" || userId.length < 10) {
      console.error("[v0] Invalid user ID provided to saveWeeklyProgress:", userId)
      return false
    }

    try {
      const response = await fetch("/api/sync-weekly-progress", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          date,
          completed,
          sessionDurationMinutes,
        }),
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error("[v0] Failed to save weekly progress:", response.statusText, errorText)
        return false
      }

      const result = await response.json()
      console.log("[v0] Weekly progress saved successfully:", result)
      return true
    } catch (error) {
      console.error("[v0] Error saving weekly progress:", error)
      return false
    }
  }
}
