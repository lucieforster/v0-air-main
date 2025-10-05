import { createServerClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { AuthForm } from "@/components/auth-form"

export default async function LandingPage() {
  const supabase = await createServerClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // If user is authenticated, redirect to home
  if (user) {
    redirect("/home")
  }

  // Otherwise show auth form
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center">
          <h1 className="luxury-heading text-4xl font-light text-foreground mb-2">AIR</h1>
          <p className="luxury-text text-muted-foreground">Daily Micro-Rituals</p>
        </div>
        <AuthForm />
      </div>
    </div>
  )
}
