"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"
import { useToast } from "@/components/ui/use-toast"

export function AuthForm() {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [firstName, setFirstName] = useState("")
  const [loading, setLoading] = useState(false)
  const [emailLoading, setEmailLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [githubLoading, setGithubLoading] = useState(false)
  const [emailError, setEmailError] = useState("")
  const { toast } = useToast()

  const [otpCode, setOtpCode] = useState("")
  const [showOtpInput, setShowOtpInput] = useState(false)
  const [pendingEmail, setPendingEmail] = useState("")

  const isAnyLoading = loading || emailLoading || googleLoading || githubLoading

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!email.trim()) {
      setEmailError("Please enter your email address")
      return false
    }

    if (!emailRegex.test(email)) {
      setEmailError("Please enter a valid email address")
      return false
    }

    if (email.length > 254) {
      setEmailError("Email address is too long")
      return false
    }

    setEmailError("")
    return true
  }

  const validatePassword = (password: string): boolean => {
    if (!password.trim()) {
      toast({
        title: "Password required",
        description: "Please enter your password to continue",
        variant: "destructive",
      })
      return false
    }

    if (!isLogin && password.length < 6) {
      toast({
        title: "Password too short",
        description: "Please choose a password with at least 6 characters",
        variant: "destructive",
      })
      return false
    }

    return true
  }

  const validateName = (name: string): boolean => {
    if (!isLogin && !name.trim()) {
      toast({
        title: "Name required",
        description: "Please enter your first name to create your account",
        variant: "destructive",
      })
      return false
    }

    return true
  }

  const getPoliteErrorMessage = (error: any): { title: string; description: string } => {
    const message = error?.message?.toLowerCase() || ""

    if (
      message.includes("database error saving new user") ||
      message.includes("duplicate key") ||
      message.includes("already exists") ||
      message.includes("user already registered")
    ) {
      return {
        title: "Account already exists",
        description:
          "An account with this email address already exists. Please try signing in instead, or use a different email address.",
      }
    }

    if (message.includes("invalid login credentials") || message.includes("invalid password")) {
      return {
        title: "Incorrect password",
        description: "The password you entered is incorrect. Please check your password and try again.",
      }
    }

    if (message.includes("user not found") || message.includes("email not found")) {
      return {
        title: "Email not found",
        description:
          "We couldn't find an account with this email address. Please check the email or create a new account.",
      }
    }

    if (message.includes("email not confirmed")) {
      return {
        title: "Email verification needed",
        description: "Please check your email and click the verification link before signing in.",
      }
    }

    if (message.includes("password")) {
      return {
        title: "Password issue",
        description: "Please check your password and try again. Make sure it's at least 6 characters long.",
      }
    }

    if (message.includes("email")) {
      return {
        title: "Email issue",
        description: "There seems to be an issue with the email address. Please check it and try again.",
      }
    }

    if (message.includes("network") || message.includes("fetch")) {
      return {
        title: "Connection issue",
        description: "We're having trouble connecting. Please check your internet connection and try again.",
      }
    }

    return {
      title: "Something went wrong",
      description: "We encountered an unexpected issue. Please try again in a moment.",
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (isAnyLoading) {
      return
    }

    console.log("[v0] Auth form submission started", { isLogin, email: email.trim() })

    setEmailError("")

    const emailValid = validateEmail(email)
    const passwordValid = validatePassword(password)
    const nameValid = validateName(firstName)

    if (!emailValid || !passwordValid || !nameValid) {
      console.log("[v0] Validation failed", { emailValid, passwordValid, nameValid })
      return
    }

    setLoading(true)
    setEmailLoading(true)

    try {
      const supabase = createClient()

      if (isLogin) {
        console.log("[v0] Attempting sign in with Supabase")

        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })

        console.log("[v0] Sign in response", {
          hasUser: !!data.user,
          hasSession: !!data.session,
          error: error?.message,
        })

        if (error) {
          console.log("[v0] Sign in error:", error.message)
          setLoading(false)
          setEmailLoading(false)

          const { title, description } = getPoliteErrorMessage(error)
          toast({
            title,
            description,
            variant: "destructive",
          })
          return
        }

        if (data.user) {
          console.log("[v0] Sign in successful, redirecting to /home")
          toast({
            title: "Welcome back!",
            description: "You've been signed in successfully.",
          })
          setTimeout(() => {
            window.location.href = "/home"
          }, 1000)
        } else {
          console.log("[v0] No error but no user returned")
          setLoading(false)
          setEmailLoading(false)

          toast({
            title: "Sign in issue",
            description: "We couldn't complete your sign in. Please try again.",
            variant: "destructive",
          })
        }
      } else {
        localStorage.setItem("signup-email", email.trim())

        console.log("[v0] Starting signup process", {
          email: email.trim(),
          hasRedirectUrl: !!process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL,
          redirectUrl:
            process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ||
            `${window.location.origin}/auth/callback?next=/onboarding`,
        })

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo:
              process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ||
              `${window.location.origin}/auth/callback?next=/onboarding`,
            data: {
              display_name: firstName.trim(),
            },
          },
        })

        console.log("[v0] Signup response", {
          hasUser: !!data.user,
          userEmail: data.user?.email,
          userConfirmed: data.user?.email_confirmed_at,
          needsConfirmation: !data.user?.email_confirmed_at,
          error: error?.message,
        })

        if (error) {
          console.log("[v0] Signup error:", error.message)
          localStorage.removeItem("signup-email")
          setLoading(false)
          setEmailLoading(false)

          const { title, description } = getPoliteErrorMessage(error)
          toast({
            title,
            description,
            variant: "destructive",
          })
          return
        }

        if (data.user) {
          setPendingEmail(email.trim())
          setShowOtpInput(true)
          setLoading(false)
          setEmailLoading(false)

          toast({
            title: "Check your email!",
            description: "We've sent you a 6-digit verification code.",
          })
        }
      }
    } catch (error) {
      console.error("[v0] Auth error:", error)
      if (!isLogin) {
        localStorage.removeItem("signup-email")
      }
      setLoading(false)
      setEmailLoading(false)

      const { title, description } = getPoliteErrorMessage(error)
      toast({
        title,
        description,
        variant: "destructive",
      })
      return
    } finally {
      if (loading || emailLoading) {
        setLoading(false)
        setEmailLoading(false)
      }
    }
  }

  const handleOtpVerification = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!otpCode.trim() || otpCode.length !== 6) {
      toast({
        title: "Invalid code",
        description: "Please enter the 6-digit code from your email.",
        variant: "destructive",
      })
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()

      const { data, error } = await supabase.auth.verifyOtp({
        email: pendingEmail,
        token: otpCode.trim(),
        type: "signup",
      })

      if (error) {
        console.log("[v0] OTP verification error:", error.message)
        toast({
          title: "Verification failed",
          description: "The code you entered is incorrect or has expired. Please try again.",
          variant: "destructive",
        })
        setLoading(false)
        return
      }

      if (data.user) {
        toast({
          title: "Account verified!",
          description: "Welcome to AIR. Setting up your account...",
        })
        setTimeout(() => {
          window.location.href = "/onboarding"
        }, 1500)
      }
    } catch (error) {
      console.error("[v0] OTP verification error:", error)
      toast({
        title: "Verification failed",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      })
      setLoading(false)
    }
  }

  const handleResendOtp = async () => {
    setLoading(true)

    try {
      const supabase = createClient()

      const { error } = await supabase.auth.resend({
        type: "signup",
        email: pendingEmail,
      })

      if (error) {
        toast({
          title: "Resend failed",
          description: "We couldn't resend the code. Please try again.",
        })
      } else {
        toast({
          title: "Code sent!",
          description: "We've sent you a new verification code.",
        })
      }
    } catch (error) {
      toast({
        title: "Resend failed",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleEmailBlur = () => {
    if (email) {
      validateEmail(email)
    }
  }

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value)
    if (emailError) {
      setEmailError("")
    }
  }

  const handleGoogleAuth = async () => {
    if (isAnyLoading) {
      return
    }

    setLoading(true)
    setGoogleLoading(true)

    try {
      const supabase = createClient()

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || `${window.location.origin}/auth/callback`,
        },
      })

      if (error) {
        toast({
          title: "Google sign-in unavailable",
          description: "We're having trouble connecting with Google right now. Please try again or use email instead.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Google auth error:", error)
      toast({
        title: "Connection issue",
        description: "We couldn't connect to Google. Please try again or use email sign-in.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
      setGoogleLoading(false)
    }
  }

  const handleGitHubAuth = async () => {
    if (isAnyLoading) {
      return
    }

    setLoading(true)
    setGithubLoading(true)

    try {
      const supabase = createClient()

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "github",
        options: {
          redirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || `${window.location.origin}/auth/callback`,
        },
      })

      if (error) {
        toast({
          title: "GitHub sign-in unavailable",
          description: "We're having trouble connecting with GitHub right now. Please try again or use email instead.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("GitHub auth error:", error)
      toast({
        title: "Connection issue",
        description: "We couldn't connect to GitHub. Please try again or use email sign-in.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
      setGithubLoading(false)
    }
  }

  return (
    <Card className="border-0 shadow-none bg-card/50 backdrop-blur-sm">
      <CardHeader className="text-center pb-8">
        <CardTitle className="luxury-text text-2xl font-light">
          {isLogin ? "Welcome back" : "Begin your journey"}
        </CardTitle>
        <CardDescription className="luxury-text text-muted-foreground">
          {isLogin ? "" : "Create your AIR account"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {!isLogin && !showOtpInput && (
          <div className="bg-muted/30 rounded-lg p-4 text-center space-y-2">
            <h4 className="luxury-text text-sm font-medium text-muted-foreground">
              📧 Check your email after signing up
            </h4>
            <p className="luxury-text text-xs text-muted-foreground">
              We'll send you a 6-digit verification code to complete your account setup
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && !showOtpInput && (
            <div className="space-y-2">
              <Input
                type="text"
                placeholder="First name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="border-0 bg-muted/50 h-12 luxury-text"
                disabled={isAnyLoading}
                required
              />
            </div>
          )}
          <div className="space-y-2">
            <Input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={handleEmailChange}
              onBlur={handleEmailBlur}
              className={`border-0 bg-muted/50 h-12 luxury-text ${emailError ? "ring-2 ring-destructive" : ""}`}
              disabled={isAnyLoading}
              required
            />
            {emailError && <p className="text-sm text-destructive luxury-text">{emailError}</p>}
          </div>
          <div className="space-y-2">
            <Input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="border-0 bg-muted/50 h-12 luxury-text"
              disabled={isAnyLoading}
              required
            />
          </div>

          <Button
            type="submit"
            className="w-full h-12 luxury-text font-light bg-primary hover:bg-primary/90 transition-all duration-200"
            disabled={isAnyLoading}
          >
            {emailLoading
              ? isLogin
                ? "Signing in..."
                : "Creating account..."
              : isAnyLoading
                ? "Please wait..."
                : isLogin
                  ? "Sign in"
                  : "Create account"}
          </Button>
        </form>

        {showOtpInput && (
          <form onSubmit={handleOtpVerification} className="space-y-4">
            <div className="text-center space-y-2">
              <h3 className="luxury-text text-lg font-light">Check your email</h3>
              <p className="luxury-text text-sm text-muted-foreground">We sent a 6-digit code to {pendingEmail}</p>
            </div>

            <div className="space-y-2">
              <Input
                type="text"
                placeholder="Enter 6-digit code"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="border-0 bg-muted/50 h-12 luxury-text text-center text-lg tracking-widest"
                disabled={loading}
                maxLength={6}
                required
              />
            </div>

            <Button
              type="submit"
              className="w-full h-12 luxury-text font-light bg-primary hover:bg-primary/90 transition-all duration-200"
              disabled={loading || otpCode.length !== 6}
            >
              {loading ? "Verifying..." : "Verify Account"}
            </Button>

            <div className="text-center space-y-2">
              <button
                type="button"
                onClick={handleResendOtp}
                className="luxury-text text-sm text-muted-foreground hover:text-foreground transition-colors"
                disabled={loading}
              >
                Didn't receive the code? Resend
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowOtpInput(false)
                  setPendingEmail("")
                  setOtpCode("")
                }}
                className="luxury-text text-sm text-muted-foreground hover:text-foreground transition-colors block w-full"
                disabled={loading}
              >
                Use a different email
              </button>
            </div>
          </form>
        )}

        {!showOtpInput && (
          <>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground luxury-text">Or continue with</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={handleGoogleAuth}
                variant="outline"
                className="h-12 luxury-text font-light border-border hover:bg-muted/50 transition-all duration-200 bg-transparent"
                disabled={isAnyLoading}
              >
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                {googleLoading ? "Connecting..." : "Google"}
              </Button>

              <Button
                onClick={handleGitHubAuth}
                variant="outline"
                className="h-12 luxury-text font-light border-border hover:bg-muted/50 transition-all duration-200 bg-transparent"
                disabled={isAnyLoading}
              >
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-6.627-5.373-12-12-12z" />
                </svg>
                {githubLoading ? "Connecting..." : "GitHub"}
              </Button>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="luxury-text text-sm text-muted-foreground hover:text-foreground transition-colors"
                disabled={isAnyLoading}
              >
                {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
              </button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
