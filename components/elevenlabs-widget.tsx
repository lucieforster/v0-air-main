"use client"

import { useEffect } from "react"

export function ElevenLabsWidget() {
  useEffect(() => {
    const agentId = process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID || "agent_5101k6fyyt6xetc9at7bvc9151j3"

    // Load the ElevenLabs widget script
    const script = document.createElement("script")
    script.src = "https://unpkg.com/@elevenlabs/convai-widget-embed"
    script.async = true
    script.type = "text/javascript"
    document.body.appendChild(script)

    // Create the widget element after script loads
    script.onload = () => {
      const widget = document.createElement("elevenlabs-convai")
      widget.setAttribute("agent-id", agentId)
      document.body.appendChild(widget)
    }

    return () => {
      // Cleanup: remove widget and script on unmount
      const widget = document.querySelector("elevenlabs-convai")
      if (widget) {
        widget.remove()
      }
      const existingScript = document.querySelector(
        'script[src="https://unpkg.com/@elevenlabs/convai-widget-embed"]'
      )
      if (existingScript) {
        existingScript.remove()
      }
    }
  }, [])

  return null
}
