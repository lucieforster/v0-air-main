import { createServerClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  console.log("[v0] sync-weekly-progress API called")

  try {
    const requestBody = await request.json()
    console.log("[v0] sync-weekly-progress API received body:", requestBody)

    const { userId, date, completed, sessionDurationMinutes } = requestBody

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    if (!date) {
      return NextResponse.json({ error: "Date is required" }, { status: 400 })
    }

    console.log("[v0] sync-weekly-progress API: Creating Supabase client")
    const supabase = await createServerClient()
    if (!supabase) {
      return NextResponse.json({ error: "Supabase client not available" }, { status: 500 })
    }

    console.log("[v0] sync-weekly-progress API: Upserting weekly progress for user:", userId, "date:", date)

    const weeklyProgressData = {
      user_id: userId,
      date: date,
      completed: completed !== undefined ? completed : true,
      session_duration_minutes: sessionDurationMinutes || 0,
      updated_at: new Date().toISOString(),
    }

    console.log("[v0] sync-weekly-progress API: Data to upsert:", JSON.stringify(weeklyProgressData, null, 2))

    const { data, error } = await supabase
      .from("weekly_progress")
      .upsert(weeklyProgressData, {
        onConflict: "user_id,date",
        ignoreDuplicates: false,
      })
      .select()

    if (error) {
      console.log("[v0] sync-weekly-progress API: Error upserting to Supabase:", error.message)
      console.log("[v0] sync-weekly-progress API: Error details:", error)
      return NextResponse.json({ error: "Failed to sync weekly progress" }, { status: 500 })
    }

    console.log("[v0] sync-weekly-progress API: Successfully upserted weekly progress:", data)
    return NextResponse.json({ message: "Weekly progress synced successfully", data })
  } catch (error) {
    console.log("[v0] sync-weekly-progress API: Caught exception:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
