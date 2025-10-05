"use client"

import { useState, useEffect } from "react"
import { StreakManager } from "@/lib/streak-manager"

export function SimpleWeekIndicator() {
  const [weekData, setWeekData] = useState(StreakManager.getCurrentWeekData())

  useEffect(() => {
    const week = StreakManager.getCurrentWeekData()
    setWeekData(week)
  }, [])

  const isToday = (dateStr: string) => {
    const today = new Date().toISOString().split("T")[0]
    return dateStr === today
  }

  return (
    <div className="flex justify-center gap-3">
      {weekData.map((day, index) => (
        <div key={index} className="flex flex-col items-center space-y-1">
          <div className="luxury-text text-xs text-muted-foreground font-medium">{day.day}</div>
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs transition-all duration-200 ${
              day.completed
                ? "bg-primary text-primary-foreground shadow-sm"
                : isToday(day.date)
                  ? "bg-muted border-2 border-primary text-muted-foreground"
                  : "bg-muted text-muted-foreground"
            }`}
          >
            {day.completed ? "✓" : isToday(day.date) ? "•" : ""}
          </div>
        </div>
      ))}
    </div>
  )
}
