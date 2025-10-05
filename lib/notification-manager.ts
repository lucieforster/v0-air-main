export class NotificationManager {
  private static REMINDER_KEY = "air_reminder_scheduled"

  static async requestPermission(): Promise<NotificationPermission> {
    if (!("Notification" in window)) {
      return "denied"
    }

    if (Notification.permission === "granted") {
      return "granted"
    }

    if (Notification.permission === "denied") {
      return "denied"
    }

    const permission = await Notification.requestPermission()
    return permission
  }

  static scheduleReminder(time: string): void {
    if (!("Notification" in window) || Notification.permission !== "granted") {
      return
    }

    // Cancel existing reminders
    this.cancelReminders()

    // Calculate next reminder time
    const [hours, minutes] = time.split(":").map(Number)
    const now = new Date()
    const reminderTime = new Date()
    reminderTime.setHours(hours, minutes, 0, 0)

    // If the time has passed today, schedule for tomorrow
    if (reminderTime <= now) {
      reminderTime.setDate(reminderTime.getDate() + 1)
    }

    const timeUntilReminder = reminderTime.getTime() - now.getTime()

    // Schedule the reminder
    const timeoutId = setTimeout(() => {
      this.showReminder()
      // Schedule the next day's reminder
      this.scheduleReminder(time)
    }, timeUntilReminder)

    // Store the timeout ID for cancellation
    localStorage.setItem(this.REMINDER_KEY, timeoutId.toString())
  }

  static cancelReminders(): void {
    const timeoutId = localStorage.getItem(this.REMINDER_KEY)
    if (timeoutId) {
      clearTimeout(Number(timeoutId))
      localStorage.removeItem(this.REMINDER_KEY)
    }
  }

  private static showReminder(): void {
    if (!("Notification" in window) || Notification.permission !== "granted") {
      return
    }

    const notification = new Notification("Time for your AIR practice", {
      body: "Take 3 minutes to center yourself and find your calm.",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: "air-reminder",
      requireInteraction: false,
      silent: false,
    })

    // Auto-close after 10 seconds
    setTimeout(() => {
      notification.close()
    }, 10000)

    // Handle click to open app
    notification.onclick = () => {
      window.focus()
      notification.close()
    }
  }

  static testNotification(): void {
    if (!("Notification" in window) || Notification.permission !== "granted") {
      return
    }

    new Notification("AIR Test Notification", {
      body: "Notifications are working correctly!",
      icon: "/icon-192.png",
    })
  }
}
