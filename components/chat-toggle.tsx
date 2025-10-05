"use client"

import { Button } from "@/components/ui/button"
import { MessageCircle, X } from "lucide-react"

interface ChatToggleProps {
  isOpen: boolean
  onToggle: () => void
  isGlobalPlayerActive?: boolean
}

export function ChatToggle({ isOpen, onToggle, isGlobalPlayerActive = false }: ChatToggleProps) {
  return (
    <div className={`fixed right-6 ${isGlobalPlayerActive ? "bottom-24" : "bottom-6"} z-40`}>
      <Button
        onClick={onToggle}
        size="lg"
        className="h-14 w-14 rounded-full bg-primary hover:bg-primary/90 shadow-lg transition-all duration-300 hover:scale-105"
      >
        {isOpen ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </Button>
    </div>
  )
}
