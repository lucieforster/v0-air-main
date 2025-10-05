import { createServerClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  console.log("[v0] sync-progress API called")

  try {
    const requestBody = await request.json()
    console.log("[v0] sync-progress API received body:", requestBody)

    const { userId, currentStreak, longestStreak, totalSessions, totalCheckins, totalMinutes, lastCompletedDate } =
      requestBody

    console.log("[v0] sync-progress API: userId value:", userId)
    console.log("[v0] sync-progress API: userId type:", typeof userId)
    console.log("[v0] sync-progress API: userId length:", userId?.length)

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    console.log("[v0] sync-progress API: Creating Supabase client")
    const supabase = await createServerClient()
    if (!supabase) {
      return NextResponse.json({ error: "Supabase client not available" }, { status: 500 })
    }

    console.log("[v0] sync-progress API: Upserting progress record for user:", userId)

    const progressData = {
      user_id: userId,
      current_streak: currentStreak || 0,
      longest_streak: longestStreak || 0,
      total_sessions: totalSessions || 0,
      total_checkins: totalCheckins || 0,
      total_minutes: totalMinutes || 0,
      last_completed_date: lastCompletedDate,
      updated_at: new Date().toISOString(),
    }

    console.log("[v0] sync-progress API: Progress data to upsert:", JSON.stringify(progressData, null, 2))
    console.log("[v0] sync-progress API: Progress data.user_id:", progressData.user_id)
    console.log("[v0] sync-progress API: Progress data.user_id type:", typeof progressData.user_id)

    const { data, error } = await supabase
      .from("user_progress")
      .upsert(progressData, {
        onConflict: "user_id", // Conflict on user_id since that's our primary key
        ignoreDuplicates: false,
      })
      .select()

    if (error) {
      console.log("[v0] sync-progress API: Error upserting progress to Supabase:", error.message)
      console.log("[v0] sync-progress API: Progress data was:", JSON.stringify(progressData, null, 2))
      console.log("[v0] sync-progress API: Error details:", error.message)
      return NextResponse.json({ error: "Failed to sync progress" }, { status: 500 })
    }

    console.log("[v0] sync-progress API: Successfully upserted progress:", data)
    return NextResponse.json({ message: "Progress synced successfully", data })
  } catch (error) {
    console.log("[v0] sync-progress API: Caught exception:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
