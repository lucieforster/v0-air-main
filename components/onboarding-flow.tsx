"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { DatabaseManager, type OnboardingData } from "@/lib/database-manager"
import { createClient } from "@/lib/supabase/client"
import { useToast } from "@/hooks/use-toast"

export function OnboardingFlow() {
  const [currentStep, setCurrentStep] = useState(1)
  const [data, setData] = useState<OnboardingData>({
    goal: "",
    timeAvailable: "",
    experienceLevel: "",
  })
  const [customGoal, setCustomGoal] = useState("")
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const handleNext = async () => {
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1)
    } else {
      setLoading(true)

      const finalData = {
        ...data,
        goal: data.goal === "other" ? customGoal : data.goal,
      }

      console.log("[v0] Saving onboarding data:", finalData)

      try {
        // Authentication temporarily disabled for development
        console.log("[v0] Development mode - saving onboarding data to localStorage")
        
        // Save to localStorage for development
        localStorage.setItem("onboardingData", JSON.stringify(finalData))
        localStorage.setItem("userSettings", JSON.stringify({
          goal: finalData.goal,
          timeAvailable: finalData.timeAvailable,
          experienceLevel: finalData.experienceLevel,
        }))

        console.log("[v0] Onboarding data saved to localStorage")

        toast({
          title: "Setup Complete!",
          description: "Your preferences have been saved.",
        })

        // Brief delay to show success message before redirect
        setTimeout(() => {
          window.location.href = "/home"
        }, 1500)
      } catch (error) {
        console.error("[v0] Error saving onboarding data:", error)
        toast({
          title: "Save Error",
          description: "There was an issue saving your preferences. Please try again.",
          variant: "destructive",
        })
        setLoading(false)
      }
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const isStepValid = () => {
    switch (currentStep) {
      case 1:
        return data.goal !== "" && (data.goal !== "other" || customGoal.trim() !== "")
      case 2:
        return data.timeAvailable !== ""
      case 3:
        return data.experienceLevel !== ""
      default:
        return false
    }
  }

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <Card className="border-0 shadow-none bg-card/50 backdrop-blur-sm">
            <CardHeader className="text-center pb-6">
              <CardTitle className="luxury-text text-2xl font-light">What brings you here?</CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={data.goal}
                onValueChange={(value) => setData({ ...data, goal: value })}
                className="space-y-2"
              >
                <div className="flex items-center space-x-3 p-4 rounded-lg hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="stress-reduction" id="stress-reduction" />
                  <Label htmlFor="stress-reduction" className="luxury-text flex-1 cursor-pointer">
                    <div className="font-medium">Reduce stress & anxiety</div>
                    <div className="text-sm text-muted-foreground">Find calm in busy moments</div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-4 rounded-lg hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="focus-clarity" id="focus-clarity" />
                  <Label htmlFor="focus-clarity" className="luxury-text flex-1 cursor-pointer">
                    <div className="font-medium">Improve focus & clarity</div>
                    <div className="text-sm text-muted-foreground">Sharpen mental performance</div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-4 rounded-lg hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="energy-vitality" id="energy-vitality" />
                  <Label htmlFor="energy-vitality" className="luxury-text flex-1 cursor-pointer">
                    <div className="font-medium">Boost energy & vitality</div>
                    <div className="text-sm text-muted-foreground">Feel more alive and present</div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-4 rounded-lg hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="sleep-recovery" id="sleep-recovery" />
                  <Label htmlFor="sleep-recovery" className="luxury-text flex-1 cursor-pointer">
                    <div className="font-medium">Better sleep & recovery</div>
                    <div className="text-sm text-muted-foreground">Optimize rest and restoration</div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-4 rounded-lg hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="other" id="other" />
                  <Label htmlFor="other" className="luxury-text flex-1 cursor-pointer">
                    <div className="font-medium">Other</div>
                    <div className="text-sm text-muted-foreground">Tell us your specific goal</div>
                  </Label>
                </div>
                {data.goal === "other" && (
                  <div className="ml-8 mt-2">
                    <Input
                      placeholder="Please describe your goal..."
                      value={customGoal}
                      onChange={(e) => setCustomGoal(e.target.value)}
                      className="luxury-text"
                    />
                  </div>
                )}
              </RadioGroup>
            </CardContent>
          </Card>
        )

      case 2:
        return (
          <Card className="border-0 shadow-none bg-card/50 backdrop-blur-sm">
            <CardHeader className="text-center pb-6">
              <CardTitle className="luxury-text text-2xl font-light">How much time do you have?</CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={data.timeAvailable}
                onValueChange={(value) => setData({ ...data, timeAvailable: value })}
                className="space-y-4"
              >
                <div className="flex items-center space-x-3 p-4 rounded-lg hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="3" id="3-minutes" />
                  <Label htmlFor="3-minutes" className="luxury-text flex-1 cursor-pointer">
                    <div className="font-medium">3 minutes</div>
                    <div className="text-sm text-muted-foreground">Perfect for busy schedules</div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-4 rounded-lg hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="5" id="5-minutes" />
                  <Label htmlFor="5-minutes" className="luxury-text flex-1 cursor-pointer">
                    <div className="font-medium">5 minutes</div>
                    <div className="text-sm text-muted-foreground">A bit more space to breathe</div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-4 rounded-lg hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="10" id="10-minutes" />
                  <Label htmlFor="10-minutes" className="luxury-text flex-1 cursor-pointer">
                    <div className="font-medium">10 minutes</div>
                    <div className="text-sm text-muted-foreground">Deeper practice when time allows</div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-4 rounded-lg hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="1" id="1-minute" />
                  <Label htmlFor="1-minute" className="luxury-text flex-1 cursor-pointer">
                    <div className="font-medium">1 minute</div>
                    <div className="text-sm text-muted-foreground">Quick moments of mindfulness</div>
                  </Label>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>
        )

      case 3:
        return (
          <Card className="border-0 shadow-none bg-card/50 backdrop-blur-sm">
            <CardHeader className="text-center pb-6">
              <CardTitle className="luxury-text text-2xl font-light">What's your experience level?</CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={data.experienceLevel}
                onValueChange={(value) => setData({ ...data, experienceLevel: value })}
                className="space-y-4"
              >
                <div className="flex items-center space-x-3 p-4 rounded-lg hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="beginner" id="beginner" />
                  <Label htmlFor="beginner" className="luxury-text flex-1 cursor-pointer">
                    <div className="font-medium">New to this</div>
                    <div className="text-sm text-muted-foreground">I'm just getting started</div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-4 rounded-lg hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="some-experience" id="some-experience" />
                  <Label htmlFor="some-experience" className="luxury-text flex-1 cursor-pointer">
                    <div className="font-medium">Some experience</div>
                    <div className="text-sm text-muted-foreground">I've tried meditation or mindfulness before</div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-4 rounded-lg hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="experienced" id="experienced" />
                  <Label htmlFor="experienced" className="luxury-text flex-1 cursor-pointer">
                    <div className="font-medium">Experienced</div>
                    <div className="text-sm text-muted-foreground">I have a regular practice</div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-4 rounded-lg hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="advanced" id="advanced" />
                  <Label htmlFor="advanced" className="luxury-text flex-1 cursor-pointer">
                    <div className="font-medium">Advanced</div>
                    <div className="text-sm text-muted-foreground">I'm looking to deepen my practice</div>
                  </Label>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>
        )

      default:
        return null
    }
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <div className="flex justify-between text-sm luxury-text text-muted-foreground">
          <span>Step {currentStep} of 3</span>
          <span>{Math.round((currentStep / 3) * 100)}%</span>
        </div>
        <Progress value={(currentStep / 3) * 100} className="h-1" />
      </div>

      {renderStep()}

      <div className="flex justify-between">
        <Button
          variant="ghost"
          onClick={handleBack}
          disabled={currentStep === 1 || loading}
          className="luxury-text font-light"
        >
          Back
        </Button>
        <Button
          onClick={handleNext}
          disabled={!isStepValid() || loading}
          className="luxury-text font-light bg-primary hover:bg-primary/90 px-8"
        >
          {loading ? "Saving..." : currentStep === 3 ? "Complete Setup" : "Continue"}
        </Button>
      </div>
    </div>
  )
}
