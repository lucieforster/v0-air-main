"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function AuthCodeError() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="border-0 shadow-none bg-card/50 backdrop-blur-sm">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <CardTitle className="luxury-text text-2xl font-light text-destructive">Verification Failed</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="luxury-text text-muted-foreground">
              Sorry, there was an error verifying your email. This could happen if:
            </p>

            <div className="bg-muted/30 rounded-lg p-4 text-left space-y-2">
              <ul className="luxury-text text-sm text-muted-foreground space-y-1">
                <li>• The verification link has expired</li>
                <li>• The link has already been used</li>
                <li>• There was a temporary connection issue</li>
              </ul>
            </div>

            <div className="space-y-3 pt-4">
              <Button
                onClick={() => (window.location.href = "/auth/check-email")}
                className="w-full luxury-text font-light bg-primary hover:bg-primary/90"
              >
                Resend verification email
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
