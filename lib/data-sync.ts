export class DataSyncManager {
  static async syncUserToGoogleSheets(userId: string): Promise<void> {
    try {
      const response = await fetch("/api/sync-user-data", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId }),
      })

      if (!response.ok) {
        throw new Error("Failed to sync user data")
      }

      console.log("[v0] Successfully synced user data to Google Sheets:", userId)
    } catch (error) {
      console.error("[v0] Error syncing user data to Google Sheets:", error)
      // Don't throw error to prevent breaking the main app flow
    }
  }

  static async syncAllUsersToGoogleSheets(): Promise<void> {
    try {
      const response = await fetch("/api/sync-all-users", {
        method: "POST",
      })

      if (!response.ok) {
        throw new Error("Failed to sync all users data")
      }
    } catch (error) {
      console.error("[v0] Error syncing all users to Google Sheets:", error)
    }
  }
}
