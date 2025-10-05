"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"

export default function VerificationSuccessPage() {
  const [countdown, setCountdown] = useState(3)
  const searchParams = useSearchParams()
  const next = searchParams.get("next") || "/onboarding"

  useEffect(() => {
    localStorage.removeItem("signup-email")

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          window.location.href = next
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [next])

  const handleContinue = () => {
    window.location.href = next
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-background to-muted/20">
      <div className="w-full max-w-md">
        <Card className="border-0 shadow-none bg-card/50 backdrop-blur-sm">
          <CardHeader className="text-center pb-6">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <CardTitle className="luxury-text text-2xl font-light">Email verified!</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="luxury-text text-muted-foreground">
              Great! Your email has been successfully verified. You're all set to start your AIR journey.
            </p>

            <div className="bg-muted/30 rounded-lg p-4">
              <p className="luxury-text text-sm text-muted-foreground mb-2">Next: Complete your personalized setup</p>
              <p className="luxury-text text-xs text-muted-foreground">
                Redirecting in {countdown} second{countdown !== 1 ? "s" : ""}...
              </p>
            </div>

            <Button onClick={handleContinue} className="w-full luxury-text font-light bg-primary hover:bg-primary/90">
              Continue to Setup
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
