import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    return supabaseResponse
  }

  try {
    // With Fluid compute, don't put this client in a global environment
    // variable. Always create a new one on each request.
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options))
        },
      },
    })

    // Do not run code between createServerClient and
    // supabase.auth.getUser(). A simple mistake could make it very hard to debug
    // issues with users being randomly logged out.

    // IMPORTANT: If you remove getUser() and you use server-side rendering
    // with the Supabase client, your users may be randomly logged out.
    const {
      data: { user },
    } = await supabase.auth.getUser()

    const protectedRoutes = ["/home", "/settings", "/progress", "/custom-session"]
    const isProtectedRoute = protectedRoutes.some((route) => request.nextUrl.pathname.startsWith(route))

    if (isProtectedRoute && !user) {
      // no user, potentially respond by redirecting the user to the login page
      const url = request.nextUrl.clone()
      url.pathname = "/"
      return NextResponse.redirect(url)
    }

    // Check if authenticated user accessing protected routes has completed onboarding
    if (isProtectedRoute && user) {
      try {
        const { data: onboardingData } = await supabase
          .from("onboarding_data")
          .select("goal, time_available, experience_level")
          .eq("user_id", user.id)
          .single()

        const hasCompletedOnboarding =
          onboardingData && onboardingData.goal && onboardingData.time_available && onboardingData.experience_level

        if (!hasCompletedOnboarding) {
          const url = request.nextUrl.clone()
          url.pathname = "/onboarding"
          return NextResponse.redirect(url)
        }
      } catch (error) {
        console.error("Error checking onboarding status for protected route:", error)
        // If we can't check onboarding status, redirect to onboarding to be safe
        const url = request.nextUrl.clone()
        url.pathname = "/onboarding"
        return NextResponse.redirect(url)
      }
    }

    // Redirect authenticated users away from login page
    if (user && request.nextUrl.pathname === "/") {
      // Check if user has completed onboarding
      try {
        const { data: onboardingData } = await supabase
          .from("onboarding_data")
          .select("goal, time_available, experience_level")
          .eq("user_id", user.id)
          .single()

        const hasCompletedOnboarding =
          onboardingData && onboardingData.goal && onboardingData.time_available && onboardingData.experience_level

        const url = request.nextUrl.clone()
        url.pathname = hasCompletedOnboarding ? "/home" : "/onboarding"
        return NextResponse.redirect(url)
      } catch (error) {
        console.error("Error checking onboarding status:", error)
        // If we can't check onboarding status, redirect to onboarding to be safe
        const url = request.nextUrl.clone()
        url.pathname = "/onboarding"
        return NextResponse.redirect(url)
      }
    }
  } catch (error) {
    console.error("Middleware - Error in auth check:", error)
    // Continue without auth check if there's an error
  }

  return supabaseResponse
}
