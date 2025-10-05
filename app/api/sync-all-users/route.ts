import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST() {
  try {
    const supabase = await createClient()
    const { data: profiles } = await supabase.from("profiles").select("id")

    if (!profiles) {
      return NextResponse.json({ message: "No profiles found" })
    }

    // Sync each user by calling the sync-user-data endpoint
    for (const profile of profiles) {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/api/sync-user-data`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ userId: profile.id }),
          },
        )

        if (!response.ok) {
          console.error(`[v0] Failed to sync user ${profile.id}`)
        }

        // Add small delay to avoid rate limiting
        await new Promise((resolve) => setTimeout(resolve, 100))
      } catch (error) {
        console.error(`[v0] Error syncing user ${profile.id}:`, error)
      }
    }

    return NextResponse.json({ message: "All users sync completed" })
  } catch (error) {
    console.error("[v0] Error syncing all users to Google Sheets:", error)
    return NextResponse.json({ error: "Failed to sync all users" }, { status: 500 })
  }
}
