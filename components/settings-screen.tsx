"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { NotificationManager } from "@/lib/notification-manager"
import { DatabaseManager } from "@/lib/database-manager"
import { createClient } from "@/lib/supabase/client"
import { VOICES, DEFAULT_VOICE, DEFAULT_VOICE_AGENT_ID } from "@/lib/voice-config"
import { ArrowLeft, User, Bell, Sun, Trash2, LogOut, ChevronDown } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { useRouter } from "next/navigation"

interface UserSettings {
  displayName: string
  email: string
  notificationsEnabled: boolean
  reminderTime: string
  darkMode: boolean
  goal: string
  timeAvailable: string
  experienceLevel: string
  voice: string // Added voice preference
  voiceAgentId: string // Added voice agent ID
}

export function SettingsScreen() {
  const [settings, setSettings] = useState<UserSettings>({
    displayName: "",
    email: "",
    notificationsEnabled: false,
    reminderTime: "09:00",
    darkMode: false,
    goal: "Reduce stress & anxiety",
    timeAvailable: "3", // Changed default to numeric value
    experienceLevel: "Complete beginner",
    voice: DEFAULT_VOICE, // Added default voice
    voiceAgentId: DEFAULT_VOICE_AGENT_ID, // Added default voice agent ID
  })
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>("default")
  const [preferencesExpanded, setPreferencesExpanded] = useState(false)
  const [loading, setLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [showSuccessDialog, setShowSuccessDialog] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  useEffect(() => {
    const loadUserSettings = async () => {
      try {
        // Authentication temporarily disabled for development
        console.log("[v0] Development mode - using mock settings")
        setIsAuthenticated(true)
        
        // Mock settings for development
        const mockSettings: UserSettings = {
          displayName: "Developer",
          email: "developer@example.com",
          notificationsEnabled: false,
          reminderTime: "09:00",
          darkMode: false,
          goal: "General wellness",
          timeAvailable: "10",
          experienceLevel: "Beginner",
          voice: DEFAULT_VOICE,
          voiceAgentId: DEFAULT_VOICE_AGENT_ID,
        }
        setSettings(mockSettings)
        
        // Check for saved settings in localStorage as fallback
        const savedSettings = localStorage.getItem("userSettings")
        if (savedSettings) {
          try {
            const parsed = JSON.parse(savedSettings)
            setSettings((prev) => ({
              ...prev,
              ...parsed,
              displayName: parsed.displayName || parsed.firstName || parsed.name || prev.displayName,
            }))
          } catch (parseError) {
            console.error("Error parsing saved settings:", parseError)
          }
        }
      } catch (error) {
        console.error("[v0] Error loading user settings:", error)
        // Fallback to localStorage
        const savedSettings = localStorage.getItem("userSettings")
        if (savedSettings) {
          setSettings(JSON.parse(savedSettings))
        }
      } finally {
        setLoading(false)
      }
    }

    loadUserSettings()

    if ("Notification" in window) {
      setNotificationPermission(Notification.permission)
    }
  }, [])

  const saveSettings = async (newSettings: UserSettings) => {
    setSettings(newSettings)

    try {
      if (isAuthenticated) {
        const supabase = createClient()
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (user) {
          console.log("[v0] Saving settings for user:", user.id)
          console.log("[v0] Settings data:", {
            display_name: newSettings.displayName,
            settings: {
              notificationsEnabled: newSettings.notificationsEnabled,
              reminderTime: newSettings.reminderTime,
              darkMode: newSettings.darkMode,
              voice: newSettings.voice,
              voiceAgentId: newSettings.voiceAgentId,
            },
            onboarding_data: {
              goal: newSettings.goal,
              timeAvailable: newSettings.timeAvailable,
              experienceLevel: newSettings.experienceLevel,
            },
          })

          await DatabaseManager.updateUserSettingsAtomic(user.id, {
            display_name: newSettings.displayName,
            settings: {
              notificationsEnabled: newSettings.notificationsEnabled,
              reminderTime: newSettings.reminderTime,
              darkMode: newSettings.darkMode,
              voice: newSettings.voice,
              voiceAgentId: newSettings.voiceAgentId,
            },
            onboarding_data: {
              goal: newSettings.goal,
              timeAvailable: newSettings.timeAvailable,
              experienceLevel: newSettings.experienceLevel,
            },
          })

          console.log("[v0] Settings saved successfully to database")
        }
      } else {
        localStorage.setItem("userSettings", JSON.stringify(newSettings))
        localStorage.setItem("userFirstName", newSettings.displayName)
      }
    } catch (error) {
      console.error("[v0] Error saving settings:", error)
      toast({
        title: "Error saving settings",
        description: "There was a problem saving your settings. Please try again.",
        variant: "destructive",
      })
      localStorage.setItem("userSettings", JSON.stringify(newSettings))
      localStorage.setItem("userFirstName", newSettings.displayName)
    }
  }

  const handleUpdateDetails = async () => {
    await saveSettings(settings)
    setShowSuccessDialog(true)
  }

  const handleCloseSuccessDialog = () => {
    setShowSuccessDialog(false)
  }

  const handleEditPreferences = () => {
    setPreferencesExpanded(!preferencesExpanded)
  }

  const handleResetData = async () => {
    if (confirm("Are you sure you want to reset all data? This action cannot be undone.")) {
      try {
        if (isAuthenticated) {
          const supabase = createClient()
          const {
            data: { user },
          } = await supabase.auth.getUser()

          if (user) {
            await DatabaseManager.resetUserData(user.id)
          }
        }

        localStorage.clear()
        alert("All data has been reset.")
        window.location.reload()
      } catch (error) {
        console.error("[v0] Error resetting data:", error)
        localStorage.clear()
        alert("Data has been reset locally.")
        window.location.reload()
      }
    }
  }

  const handleSignOut = async () => {
    if (confirm("Are you sure you want to sign out?")) {
      try {
        if (isAuthenticated) {
          const supabase = createClient()
          await supabase.auth.signOut()
        }
        localStorage.clear()
        window.location.href = "/"
      } catch (error) {
        console.error("[v0] Error signing out:", error)
        localStorage.clear()
        window.location.href = "/"
      }
    }
  }

  const handleDeleteAccount = async () => {
    if (
      confirm(
        "Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently lost.",
      )
    ) {
      try {
        if (isAuthenticated) {
          const supabase = createClient()
          const {
            data: { user },
          } = await supabase.auth.getUser()

          if (user) {
            await DatabaseManager.deleteUserAccount(user.id)
            await supabase.auth.signOut()
          }
        }

        localStorage.clear()
        alert("Account deleted.")
        window.location.href = "/"
      } catch (error) {
        console.error("[v0] Error deleting account:", error)
        localStorage.clear()
        alert("Account data cleared locally.")
        window.location.href = "/"
      }
    }
  }

  const handleNotificationToggle = async (enabled: boolean) => {
    if (enabled && notificationPermission !== "granted") {
      const permission = await NotificationManager.requestPermission()
      setNotificationPermission(permission)

      if (permission !== "granted") {
        return
      }
    }

    const newSettings = { ...settings, notificationsEnabled: enabled }
    await saveSettings(newSettings)

    if (enabled) {
      NotificationManager.scheduleReminder(settings.reminderTime)
    } else {
      NotificationManager.cancelReminders()
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center max-w-md mx-auto lg:max-w-lg xl:max-w-xl">
        <div className="text-center">
          <div className="luxury-text text-muted-foreground">Loading settings...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto lg:max-w-lg xl:max-w-xl">
      <header className="flex items-center gap-4 p-6">
        <Button variant="ghost" size="icon" onClick={() => router.push("/home")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-xl font-normal text-foreground">Settings</h1>
      </header>

      <main className="px-6 space-y-8">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <User className="h-5 w-5 text-muted-foreground" />
            <div>
              <h2 className="text-base font-normal text-foreground">Profile</h2>
              <p className="text-sm text-muted-foreground">Manage your personal information</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="displayName" className="text-sm font-normal text-foreground">
                Display Name
              </Label>
              <Input
                id="displayName"
                value={settings.displayName}
                onChange={(e) => setSettings({ ...settings, displayName: e.target.value })}
                placeholder="Name"
                className="border-0 bg-muted/30 text-sm h-12 rounded-lg"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-normal text-foreground">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                placeholder="hello@theair.app"
                className="border-0 bg-muted/30 text-sm h-12 rounded-lg"
                disabled={isAuthenticated} // Email can't be changed for authenticated users
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="goal" className="text-sm font-normal text-foreground">
                What brings you to AIR?
              </Label>
              <div className="relative">
                <select
                  id="goal"
                  value={settings.goal}
                  onChange={async (e) => {
                    const newSettings = { ...settings, goal: e.target.value }
                    setSettings(newSettings)
                    await saveSettings(newSettings)
                  }}
                  className="w-full h-12 px-3 bg-muted/30 border-0 rounded-lg text-sm text-foreground appearance-none cursor-pointer pr-10"
                >
                  <option value="Reduce stress & anxiety">Reduce stress & anxiety</option>
                  <option value="Improve focus">Improve focus</option>
                  <option value="Better sleep">Better sleep</option>
                  <option value="Emotional balance">Emotional balance</option>
                  <option value="General wellness">General wellness</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="timeAvailable" className="text-sm font-normal text-foreground">
                How much time do you have?
              </Label>
              <div className="relative">
                <select
                  id="timeAvailable"
                  value={settings.timeAvailable}
                  onChange={async (e) => {
                    const newSettings = { ...settings, timeAvailable: e.target.value }
                    setSettings(newSettings)
                    await saveSettings(newSettings)
                  }}
                  className="w-full h-12 px-3 bg-muted/30 border-0 rounded-lg text-sm text-foreground appearance-none cursor-pointer pr-10"
                >
                  <option value="1">1 minute</option>
                  <option value="3">3 minutes</option>
                  <option value="5">5 minutes</option>
                  <option value="10">10 minutes</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="experienceLevel" className="text-sm font-normal text-foreground">
                Your experience level?
              </Label>
              <div className="relative">
                <select
                  id="experienceLevel"
                  value={settings.experienceLevel}
                  onChange={async (e) => {
                    const newSettings = { ...settings, experienceLevel: e.target.value }
                    setSettings(newSettings)
                    await saveSettings(newSettings)
                  }}
                  className="w-full h-12 px-3 bg-muted/30 border-0 rounded-lg text-sm text-foreground appearance-none cursor-pointer pr-10"
                >
                  <option value="Complete beginner">Complete beginner</option>
                  <option value="Some experience">Some experience</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="voice" className="text-sm font-normal text-foreground">
                Preferred voice
              </Label>
              <div className="relative">
                <select
                  id="voice"
                  value={settings.voice}
                  onChange={async (e) => {
                    const selectedVoice = VOICES.find((v) => v.name === e.target.value)
                    const newSettings = {
                      ...settings,
                      voice: e.target.value,
                      voiceAgentId: selectedVoice?.agentId || DEFAULT_VOICE_AGENT_ID,
                    }
                    setSettings(newSettings)
                    await saveSettings(newSettings)
                  }}
                  className="w-full h-12 px-3 bg-muted/30 border-0 rounded-lg text-sm text-foreground appearance-none cursor-pointer pr-10"
                >
                  {VOICES.map((voice) => (
                    <option key={voice.name} value={voice.name}>
                      {voice.name} - {voice.description}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              </div>
            </div>

            <Button
              onClick={handleUpdateDetails}
              className="px-6 py-3 rounded-lg text-sm font-normal mt-4 bg-black text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
            >
              Update Details
            </Button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5 text-muted-foreground" />
            <div>
              <h2 className="text-base font-normal text-foreground">Notifications</h2>
              <p className="text-sm text-muted-foreground">Configure your practice reminders</p>
            </div>
          </div>

          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm font-normal text-foreground">Daily Reminders</p>
              <p className="text-xs text-muted-foreground">Get notified when it's time for your practice</p>
            </div>
            <Switch checked={settings.notificationsEnabled} onCheckedChange={handleNotificationToggle} />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Sun className="h-5 w-5 text-muted-foreground" />
            <div>
              <h2 className="text-base font-normal text-foreground">Appearance</h2>
              <p className="text-sm text-muted-foreground">Customize how AIR looks</p>
            </div>
          </div>

          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm font-normal text-foreground">Dark Mode</p>
              <p className="text-xs text-muted-foreground">Switch between light and dark themes</p>
            </div>
            <Switch
              checked={settings.darkMode}
              onCheckedChange={async (checked) => {
                const newSettings = { ...settings, darkMode: checked }
                await saveSettings(newSettings)
                document.documentElement.classList.toggle("dark", checked)
              }}
            />
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <h2 className="text-base font-normal text-foreground">Account</h2>
            <p className="text-sm text-muted-foreground">Manage your account and data</p>
          </div>

          <div className="space-y-3">
            <button
              onClick={handleResetData}
              className="w-full flex items-center gap-3 p-4 bg-muted/30 rounded-xl hover:bg-muted/50 transition-colors"
            >
              <Trash2 className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm font-normal text-foreground">Reset All Data</span>
            </button>

            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 p-4 bg-muted/30 rounded-xl hover:bg-muted/50 transition-colors"
            >
              <LogOut className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm font-normal text-foreground">Sign Out</span>
            </button>

            <button
              onClick={handleDeleteAccount}
              className="w-full flex items-center gap-3 p-4 bg-red-500 rounded-xl hover:bg-red-600 transition-colors"
            >
              <Trash2 className="h-5 w-5 text-white" />
              <span className="text-sm font-normal text-white">Delete Account</span>
            </button>
          </div>
        </div>

        <div className="text-center py-8">
          <p className="text-xs text-muted-foreground">AIR v1.0 MVP • Made with care for your wellness journey</p>
        </div>
      </main>

      {showSuccessDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background border border-border/20 rounded-lg p-6 max-w-sm w-full mx-4 shadow-lg">
            <h3 className="text-sm font-medium text-foreground mb-2">Settings Saved</h3>
            <p className="text-xs text-muted-foreground mb-4">Your settings have been successfully updated.</p>
            <div className="flex justify-end">
              <Button
                onClick={handleCloseSuccessDialog}
                className="px-4 py-1.5 text-xs bg-black text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
              >
                OK
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
