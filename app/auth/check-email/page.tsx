"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"

export default function CheckEmailPage() {
  const [isResending, setIsResending] = useState(false)
  const [resendMessage, setResendMessage] = useState<string | null>(null)
  const [storedEmail, setStoredEmail] = useState<string | null>(null)

  useEffect(() => {
    const email = localStorage.getItem("signup-email")
    setStoredEmail(email)
  }, [])

  const handleResendEmail = async () => {
    setIsResending(true)
    setResendMessage(null)

    try {
      const supabase = createClient()
      const email = localStorage.getItem("signup-email")

      if (!email) {
        setResendMessage("Please go back and sign up again to resend the confirmation email.")
        return
      }

      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email,
        options: {
          emailRedirectTo:
            process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ||
            `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      })

      if (error) throw error
      setResendMessage("Confirmation email sent! Please check your inbox and spam folder.")
    } catch (error: any) {
      console.error("[v0] Resend email error:", error)
      setResendMessage(error.message || "Failed to resend email. Please try again.")
    } finally {
      setIsResending(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-background to-muted/20">
      <div className="w-full max-w-md">
        <Card className="border-0 shadow-none bg-card/50 backdrop-blur-sm">
          <CardHeader className="text-center pb-6">
            <CardTitle className="luxury-text text-2xl font-light">Check your email</CardTitle>
            <CardDescription className="luxury-text text-muted-foreground">
              We've sent you a confirmation link
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            {storedEmail && (
              <div className="bg-muted/30 rounded-lg p-3 mb-4">
                <p className="luxury-text text-sm text-muted-foreground">Confirmation email sent to:</p>
                <p className="luxury-text text-sm font-medium">{storedEmail}</p>
              </div>
            )}

            <p className="luxury-text text-sm text-muted-foreground">
              Please check your email and click the confirmation link to complete your account setup.
            </p>
            <p className="luxury-text text-sm text-muted-foreground">
              After confirming your email, you'll be redirected to complete your onboarding and start using AIR.
            </p>

            <div className="bg-muted/30 rounded-lg p-4 text-left space-y-2">
              <h4 className="luxury-text text-sm font-medium">Not seeing the email?</h4>
              <ul className="luxury-text text-xs text-muted-foreground space-y-1">
                <li>• Check your spam/junk folder</li>
                <li>• Make sure you entered the correct email address</li>
                <li>• Wait a few minutes - emails can be delayed</li>
                <li>• Try resending the confirmation email</li>
              </ul>
            </div>

            {resendMessage && (
              <div
                className={`luxury-text text-sm p-3 rounded-lg ${
                  resendMessage.includes("sent") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                }`}
              >
                {resendMessage}
              </div>
            )}

            <div className="pt-4 space-y-3">
              <Button
                onClick={handleResendEmail}
                disabled={isResending}
                className="w-full luxury-text font-light bg-primary hover:bg-primary/90"
              >
                {isResending ? "Sending..." : "Resend confirmation email"}
              </Button>

              <Button
                variant="outline"
                onClick={() => (window.location.href = "/")}
                className="w-full luxury-text font-light"
              >
                Back to Login
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
