import { createServerClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

// GET /api/weekly-progress - Fetch user's weekly progress data
export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClient()
    if (!supabase) {
      return NextResponse.json({ error: "Supabase client not available" }, { status: 500 })
    }

    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("user_id")
    const daysBack = parseInt(searchParams.get("days_back") || "30", 10)

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    // Calculate date range (last N days)
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - daysBack)

    const startDateStr = startDate.toISOString().split("T")[0]
    const endDateStr = endDate.toISOString().split("T")[0]

    console.log("[v0] Fetching weekly progress for user:", userId, "from", startDateStr, "to", endDateStr)

    const { data: weeklyProgress, error } = await supabase
      .from("weekly_progress")
      .select("date, completed, session_duration_minutes")
      .eq("user_id", userId)
      .gte("date", startDateStr)
      .lte("date", endDateStr)
      .order("date", { ascending: true })

    if (error) {
      console.error("[v0] Error fetching weekly progress:", error)
      return NextResponse.json({ error: "Failed to fetch weekly progress" }, { status: 500 })
    }

    console.log("[v0] Found", weeklyProgress?.length || 0, "weekly progress entries")

    return NextResponse.json({ weeklyProgress: weeklyProgress || [] })
  } catch (error) {
    console.error("[v0] API Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
