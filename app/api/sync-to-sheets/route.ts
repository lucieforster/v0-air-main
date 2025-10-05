import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { DataSyncManager } from "@/lib/data-sync"

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { userId } = body

    // Only allow users to sync their own data
    if (userId && userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const targetUserId = userId || user.id
    await DataSyncManager.syncUserToGoogleSheets(targetUserId)

    return NextResponse.json({ success: true, message: "Data synced to Google Sheets" })
  } catch (error) {
    console.error("[v0] Error in sync-to-sheets API:", error)
    return NextResponse.json({ error: "Failed to sync data to Google Sheets" }, { status: 500 })
  }
}
