import { createServerClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

// GET /api/n8n/analytics - Fetch analytics data for n8n
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()

    // Get overall analytics
    const [
      { count: totalUsers },
      { count: totalSessions },
      { data: activeUsers },
      { data: popularGoals },
      { data: sessionsByDay },
    ] = await Promise.all([
      // Total users
      supabase
        .from("profiles")
        .select("*", { count: "exact", head: true }),

      // Total sessions completed
      supabase
        .from("session_completions")
        .select("*", { count: "exact", head: true }),

      // Active users (completed session in last 7 days)
      supabase
        .from("session_completions")
        .select("user_id")
        .gte("completed_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .group("user_id"),

      // Popular goals from onboarding
      supabase
        .from("onboarding_data")
        .select("goal")
        .not("goal", "is", null),

      // Sessions by day (last 30 days)
      supabase
        .from("session_completions")
        .select("completed_at")
        .gte("completed_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
    ])

    // Process goal popularity
    const goalCounts =
      popularGoals?.reduce((acc: any, { goal }) => {
        acc[goal] = (acc[goal] || 0) + 1
        return acc
      }, {}) || {}

    // Process sessions by day
    const sessionsByDayProcessed =
      sessionsByDay?.reduce((acc: any, { completed_at }) => {
        const date = new Date(completed_at).toISOString().split("T")[0]
        acc[date] = (acc[date] || 0) + 1
        return acc
      }, {}) || {}

    const analytics = {
      totalUsers: totalUsers || 0,
      totalSessions: totalSessions || 0,
      activeUsers: activeUsers?.length || 0,
      popularGoals: goalCounts,
      sessionsByDay: sessionsByDayProcessed,
      generatedAt: new Date().toISOString(),
    }

    return NextResponse.json({ analytics })
  } catch (error) {
    console.error("API Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
