interface GoogleSheetsConfig {
  spreadsheetId: string
  apiKey: string
  range: string
}

export interface UserDataRow {
  userId: string
  email: string
  firstName: string
  goal: string
  timeAvailable: string
  experienceLevel: string
  currentStreak: number
  longestStreak: number
  totalSessions: number
  totalCheckins: number
  totalMinutes: number
  lastCompletedDate: string | null
  savedSessionsCount: number
  createdAt: string
  lastUpdated: string
}

export class GoogleSheetsManager {
  private config: GoogleSheetsConfig

  constructor(config: GoogleSheetsConfig) {
    this.config = config
  }

  async syncUserData(userData: UserDataRow): Promise<void> {
    try {
      // First, check if user already exists in the sheet
      const existingData = await this.getUserData(userData.userId)

      if (existingData) {
        // Update existing row
        await this.updateUserRow(userData)
      } else {
        // Add new row
        await this.addUserRow(userData)
      }
    } catch (error) {
      console.error("[v0] Error syncing to Google Sheets:", error)
      throw error
    }
  }

  private async getUserData(userId: string): Promise<UserDataRow | null> {
    try {
      const response = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${this.config.spreadsheetId}/values/${this.config.range}?key=${this.config.apiKey}`,
      )

      if (!response.ok) {
        throw new Error(`Google Sheets API error: ${response.statusText}`)
      }

      const data = await response.json()
      const rows = data.values || []

      // Find user by userId (assuming userId is in first column)
      const userRow = rows.find((row: string[]) => row[0] === userId)

      if (!userRow) return null

      return {
        userId: userRow[0],
        email: userRow[1],
        firstName: userRow[2],
        goal: userRow[3],
        timeAvailable: userRow[4],
        experienceLevel: userRow[5],
        currentStreak: Number.parseInt(userRow[6]) || 0,
        longestStreak: Number.parseInt(userRow[7]) || 0,
        totalSessions: Number.parseInt(userRow[8]) || 0,
        lastCompletedDate: userRow[9] || null,
        savedSessionsCount: Number.parseInt(userRow[10]) || 0,
        createdAt: userRow[11],
        lastUpdated: userRow[12],
      }
    } catch (error) {
      console.error("[v0] Error fetching user data from Google Sheets:", error)
      return null
    }
  }

  private async addUserRow(userData: UserDataRow): Promise<void> {
    const values = [
      [
        userData.userId,
        userData.email,
        userData.firstName,
        userData.goal,
        userData.timeAvailable,
        userData.experienceLevel,
        userData.currentStreak.toString(),
        userData.longestStreak.toString(),
        userData.totalSessions.toString(),
        userData.lastCompletedDate || "",
        userData.savedSessionsCount.toString(),
        userData.createdAt,
        userData.lastUpdated,
      ],
    ]

    const response = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${this.config.spreadsheetId}/values/${this.config.range}:append?valueInputOption=RAW&key=${this.config.apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          values,
        }),
      },
    )

    if (!response.ok) {
      throw new Error(`Failed to add row to Google Sheets: ${response.statusText}`)
    }
  }

  private async updateUserRow(userData: UserDataRow): Promise<void> {
    // For simplicity, we'll append a new row with updated data
    // In a production app, you'd want to find and update the specific row
    await this.addUserRow(userData)
  }

  static async createHeaderRow(config: GoogleSheetsConfig): Promise<void> {
    const headers = [
      "User ID",
      "Email",
      "First Name",
      "Goal",
      "Time Available",
      "Experience Level",
      "Current Streak",
      "Longest Streak",
      "Total Sessions",
      "Last Completed Date",
      "Saved Sessions Count",
      "Created At",
      "Last Updated",
    ]

    const response = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${config.spreadsheetId}/values/A1:M1?valueInputOption=RAW&key=${config.apiKey}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          values: [headers],
        }),
      },
    )

    if (!response.ok) {
      throw new Error(`Failed to create header row: ${response.statusText}`)
    }
  }
}

// Helper function to get Google Sheets manager instance
export function getGoogleSheetsManager(): GoogleSheetsManager | null {
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID
  const apiKey = process.env.GOOGLE_SHEETS_API_KEY

  if (!spreadsheetId || !apiKey) {
    console.warn("[v0] Google Sheets credentials not configured")
    return null
  }

  return new GoogleSheetsManager({
    spreadsheetId,
    apiKey,
    range: "Sheet1!A:M", // Adjust range as needed
  })
}
