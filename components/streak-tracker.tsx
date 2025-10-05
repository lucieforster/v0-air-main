"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { StreakManager } from "@/lib/streak-manager"
import type { StreakData } from "@/lib/database-manager"
import { Trophy, Target, CheckCircle } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

export function StreakTracker() {
  const [streakData, setStreakData] = useState<StreakData>({
    currentStreak: 0,
    longestStreak: 0,
    totalSessions: 0,
    totalCheckins: 0,
    totalMinutes: 0,
    lastCompletedDate: null,
    weeklyData: [],
  })
  const [isHydrated, setIsHydrated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const refreshData = async () => {
      try {
        const supabase = createClient()

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser()

        if (userError || !user) {
          console.error("[v0] User not authenticated:", userError)
          return
        }

        console.log("[v0] Loading streak data for user:", user.id)
        const streakInfo = await StreakManager.getStreakData(user.id)
        console.log("[v0] Loaded streak data:", streakInfo)
        setStreakData(streakInfo)
      } catch (error) {
        console.error("[v0] Error loading streak data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    // Set hydrated flag and refresh data
    setIsHydrated(true)
    refreshData()

    // Refresh when page becomes visible (user switches back to tab/app)
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        refreshData()
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)

    // Cleanup
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [])

  const generateCalendarData = () => {
    const today = new Date()
    const year = today.getFullYear()
    const month = today.getMonth() // Current month (0-indexed)
    const currentDate = today.getDate()
    const todayStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(currentDate).padStart(2, "0")}`

    const getCompletedDays = (): number[] => {
      const completedDays: number[] = []

      // Check weeklyData for completed days in this month
      streakData.weeklyData.forEach((entry) => {
        if (entry.completed && entry.date.startsWith(`${year}-${String(month + 1).padStart(2, "0")}`)) {
          const day = Number.parseInt(entry.date.split("-")[2])
          completedDays.push(day)
        }
      })

      // Also check if lastCompletedDate is in this month
      if (
        streakData.lastCompletedDate &&
        streakData.lastCompletedDate.startsWith(`${year}-${String(month + 1).padStart(2, "0")}`)
      ) {
        const day = Number.parseInt(streakData.lastCompletedDate.split("-")[2])
        if (!completedDays.includes(day)) {
          completedDays.push(day)
        }
      }

      return completedDays
    }

    const completedDays = getCompletedDays()

    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const startingDayOfWeek = firstDay.getDay()

    const calendar = []

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      calendar.push(null)
    }

    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const isCompleted = completedDays.includes(day)
      const isToday = day === currentDate && month === today.getMonth() && year === today.getFullYear()

      calendar.push({
        day,
        isCompleted,
        isToday,
        isTodayCompleted: isToday && isCompleted,
      })
    }

    return calendar
  }

  const calendarData = generateCalendarData()
  const completedThisMonth = calendarData.filter((day) => day?.isCompleted).length
  const today = new Date()
  const totalDaysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  const progressPercentage = (completedThisMonth / totalDaysInMonth) * 100
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
  const currentMonthName = `${monthNames[today.getMonth()]} ${today.getFullYear()}`

  // Don't render until hydrated to prevent hydration mismatch
  if (!isHydrated || isLoading) {
    return (
      <div className="space-y-4 py-2">
        <div className="flex items-center justify-center py-8">
          <div className="text-sm text-muted-foreground">Loading progress...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 py-2">
      {/* Current Streak Section */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Trophy className="h-5 w-5 text-foreground" />
          <div>
            <h2 className="text-base font-normal text-foreground">Current Streak</h2>
            <p className="text-xs text-muted-foreground">Keep the momentum going!</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-normal text-foreground">{streakData.currentStreak}</div>
          <div className="text-sm text-muted-foreground">days</div>
        </div>
      </div>

      {/* Monthly Progress */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">This month</span>
          <span className="text-sm font-normal text-foreground">
            {completedThisMonth}/{totalDaysInMonth} complete
          </span>
        </div>
        <Progress value={progressPercentage} className="h-2" />
      </div>

      {/* Calendar View */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-normal text-foreground">{currentMonthName}</h3>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-sage"></div>
              <span>Completed</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full border-2 border-foreground"></div>
              <span>Today</span>
            </div>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="space-y-1">
          {/* Day headers */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-normal text-muted-foreground mb-1">
            <div>S</div>
            <div>M</div>
            <div>T</div>
            <div>W</div>
            <div>T</div>
            <div>F</div>
            <div>S</div>
          </div>

          {/* Calendar days */}
          <div className="grid grid-cols-7 gap-1">
            {calendarData.map((dayData, index) => (
              <div key={index} className="aspect-square flex items-center justify-center">
                {dayData ? (
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-normal ${
                      dayData.isTodayCompleted
                        ? "bg-sage border-2 border-foreground text-white"
                        : dayData.isToday
                          ? "border-2 border-foreground text-foreground"
                          : dayData.isCompleted
                            ? "bg-sage text-white"
                            : "text-muted-foreground"
                    }`}
                  >
                    {dayData.day}
                  </div>
                ) : (
                  <div className="w-7 h-7"></div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="border border-border/50 bg-background">
          <CardContent className="p-2 text-center space-y-0.5">
            <Target className="h-5 w-5 text-muted-foreground mx-auto" />
            <div className="text-xl font-normal text-foreground">{streakData.longestStreak}</div>
            <div className="text-xs text-muted-foreground">Longest Streak</div>
          </CardContent>
        </Card>

        <Card className="border border-border/50 bg-background">
          <CardContent className="p-2 text-center space-y-0.5">
            <CheckCircle className="h-5 w-5 text-muted-foreground mx-auto" />
            <div className="text-xl font-normal text-foreground">{streakData.totalSessions}</div>
            <div className="text-xs text-muted-foreground">Total Sessions</div>
          </CardContent>
        </Card>
      </div>

      {/* Additional Stats Cards */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="border border-border/50 bg-background">
          <CardContent className="p-2 text-center space-y-0.5">
            <CheckCircle className="h-5 w-5 text-muted-foreground mx-auto" />
            <div className="text-xl font-normal text-foreground">{streakData.totalCheckins}</div>
            <div className="text-xs text-muted-foreground">Total Check-ins</div>
          </CardContent>
        </Card>

        <Card className="border border-border/50 bg-background">
          <CardContent className="p-2 text-center space-y-0.5">
            <Trophy className="h-5 w-5 text-muted-foreground mx-auto" />
            <div className="text-xl font-normal text-foreground">{streakData.totalMinutes}</div>
            <div className="text-xs text-muted-foreground">Total Minutes</div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
