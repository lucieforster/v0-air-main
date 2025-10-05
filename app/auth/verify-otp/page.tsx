"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { createClient } from "@/lib/supabase/client"

export default function VerifyOTPPage() {
  const [otp, setOtp] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [email, setEmail] = useState("")
  const [resending, setResending] = useState(false)

  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    // Get email from URL params or localStorage
    const emailParam = searchParams.get("email")
    const storedEmail = localStorage.getItem("signup-email")

    if (emailParam) {
      setEmail(emailParam)
    } else if (storedEmail) {
      setEmail(storedEmail)
    } else {
      // Redirect back to signup if no email found
      router.push("/auth")
    }
  }, [searchParams, router])

  const handleVerifyOTP = async () => {
    if (otp.length !== 6) {
      setError("Please enter the complete 6-digit code")
      return
    }

    setLoading(true)
    setError(null)

    try {
      const supabase = createClient()

      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: "signup",
      })

      if (error) throw error

      console.log("[v0] OTP verification successful:", data)

      // Clear stored email
      localStorage.removeItem("signup-email")

      // Redirect to onboarding
      router.push("/onboarding")
    } catch (error: any) {
      console.error("[v0] OTP verification error:", error)
      setError(error.message || "Invalid verification code. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleResendOTP = async () => {
    if (!email) return

    setResending(true)
    setError(null)

    try {
      const supabase = createClient()

      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email,
      })

      if (error) throw error

      console.log("[v0] OTP resent successfully")
      setError("New verification code sent to your email!")
    } catch (error: any) {
      console.error("[v0] Resend OTP error:", error)
      setError(error.message || "Failed to resend verification code")
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-background to-muted/20">
      <Card className="w-full max-w-md border-0 shadow-none bg-card/50 backdrop-blur-sm">
        <CardHeader className="text-center pb-8">
          <CardTitle className="luxury-text text-2xl font-light">Verify your email</CardTitle>
          <CardDescription className="luxury-text text-muted-foreground">
            Enter the 6-digit code sent to
            <br />
            <span className="font-medium">{email}</span>
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="flex justify-center">
            <InputOTP
              maxLength={6}
              value={otp}
              onChange={(value) => {
                setOtp(value)
                setError(null)
              }}
            >
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
          </div>

          {error && <div className="text-sm text-center luxury-text text-destructive">{error}</div>}

          <Button
            onClick={handleVerifyOTP}
            className="w-full h-12 luxury-text font-light bg-primary hover:bg-primary/90 transition-all duration-200"
            disabled={loading || otp.length !== 6}
          >
            {loading ? "Verifying..." : "Verify Email"}
          </Button>

          <div className="text-center space-y-2">
            <p className="luxury-text text-sm text-muted-foreground">Didn't receive the code?</p>
            <Button
              variant="ghost"
              onClick={handleResendOTP}
              disabled={resending}
              className="luxury-text text-sm hover:bg-muted/50"
            >
              {resending ? "Sending..." : "Resend code"}
            </Button>
          </div>

          <div className="text-center">
            <Button
              variant="ghost"
              onClick={() => router.push("/auth")}
              className="luxury-text text-sm text-muted-foreground hover:text-foreground"
            >
              ← Back to sign up
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
