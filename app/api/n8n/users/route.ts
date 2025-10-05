import { createServerClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

// GET /api/n8n/users - Fetch all users with their data for n8n
export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClient()

    // Get all users with their related data
    const { data: users, error } = await supabase.from("profiles").select(`
        id,
        display_name,
        email,
        created_at,
        updated_at,
        onboarding_data (
          goal,
          time_available,
          experience_level,
          completed_at
        ),
        user_progress (
          current_streak,
          longest_streak,
          total_sessions,
          last_completed_date
        ),
        user_settings (
          notifications_enabled,
          reminder_time,
          dark_mode
        )
      `)

    if (error) {
      console.error("Error fetching users:", error)
      return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
    }

    return NextResponse.json({ users })
  } catch (error) {
    console.error("API Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
