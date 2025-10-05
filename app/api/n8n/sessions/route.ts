import { createServerClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

// GET /api/n8n/sessions - Fetch all session data for n8n
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()

    // Get query parameters for filtering
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("user_id")
    const startDate = searchParams.get("start_date")
    const endDate = searchParams.get("end_date")

    let query = supabase
      .from("session_completions")
      .select(`
        id,
        user_id,
        session_type,
        session_id,
        duration_minutes,
        completed_at,
        created_at,
        profiles (
          first_name,
          email
        ),
        saved_sessions (
          title,
          prompt,
          techniques
        )
      `)
      .order("completed_at", { ascending: false })

    // Apply filters if provided
    if (userId) {
      query = query.eq("user_id", userId)
    }

    if (startDate) {
      query = query.gte("completed_at", startDate)
    }

    if (endDate) {
      query = query.lte("completed_at", endDate)
    }

    const { data: sessions, error } = await query

    if (error) {
      console.error("Error fetching sessions:", error)
      return NextResponse.json({ error: "Failed to fetch sessions" }, { status: 500 })
    }

    return NextResponse.json({ sessions })
  } catch (error) {
    console.error("API Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
