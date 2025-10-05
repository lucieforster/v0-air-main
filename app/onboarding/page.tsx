import { OnboardingFlow } from "@/components/onboarding-flow"

export default function OnboardingPage() {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg lg:max-w-xl xl:max-w-2xl">
        <OnboardingFlow />
      </div>
    </main>
  )
}
