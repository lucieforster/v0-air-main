import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@/lib/supabase/server"
import { getGoogleSheetsManager, type UserDataRow } from "@/lib/google-sheets"

export async function POST(request: NextRequest) {
  try {
    const { userId } = await request.json()

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    const supabase = await createServerClient()
    if (!supabase) {
      return NextResponse.json({ error: "Supabase client not available" }, { status: 500 })
    }
    const sheetsManager = getGoogleSheetsManager()

    if (!sheetsManager) {
      console.log("[v0] Google Sheets not configured, skipping sync")
      return NextResponse.json({ message: "Google Sheets not configured" })
    }

    // Fetch all user data from Supabase
    const [profileResult, progressResult, sessionsResult] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).single(),
      supabase.from("user_progress").select("*").eq("user_id", userId).single(),
      supabase.from("sessions").select("id").eq("user_id", userId),
    ])

    const profile = profileResult.data
    const progress = progressResult.data
    const sessionsCount = sessionsResult.data?.length || 0

    if (!profile) {
      console.error("[v0] Profile not found for user:", userId)
      return NextResponse.json({ error: "Profile not found" }, { status: 404 })
    }

    const userData: UserDataRow = {
      userId: userId,
      email: profile.email || "",
      firstName: profile.display_name || "", // Using display_name consistently
      goal: "", // No onboarding table exists, so empty for now
      timeAvailable: "", // No onboarding table exists, so empty for now
      experienceLevel: "", // No onboarding table exists, so empty for now
      currentStreak: progress?.current_streak || 0,
      longestStreak: progress?.longest_streak || 0,
      totalSessions: progress?.total_sessions || 0,
      totalCheckins: progress?.total_checkins || 0,
      totalMinutes: progress?.total_minutes || 0,
      lastCompletedDate: progress?.last_completed_date || null,
      savedSessionsCount: sessionsCount,
      createdAt: profile.created_at,
      lastUpdated: new Date().toISOString(),
    }

    await sheetsManager.syncUserData(userData)

    return NextResponse.json({ message: "User data synced successfully" })
  } catch (error) {
    console.error("[v0] Error syncing user data to Google Sheets:", error)
    return NextResponse.json({ error: "Failed to sync user data" }, { status: 500 })
  }
}
