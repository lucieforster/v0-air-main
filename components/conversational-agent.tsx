"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { X, Mic, MicOff, Loader2 } from "lucide-react"
import { useConversation } from "@elevenlabs/react"

interface Message {
  id: string
  type: "user" | "assistant"
  content: string
  timestamp: Date
}

interface ConversationalAgentProps {
  onClose: () => void
}

export function ConversationalAgent({ onClose }: ConversationalAgentProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [connectionStatus, setConnectionStatus] = useState<"disconnected" | "connecting" | "connected">("disconnected")
  const [agentStatus, setAgentStatus] = useState<"speaking" | "listening" | "thinking">("listening")
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  const agentId = process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID || "a1TnjruAs5jTzdrjL8Vd"

  const conversation = useConversation({
    onConnect: () => {
      console.log("[ElevenLabs] Connected to conversation")
      setConnectionStatus("connected")
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          type: "assistant",
          content: "Connected! How can I support your wellness journey today?",
          timestamp: new Date(),
        },
      ])
    },
    onDisconnect: () => {
      console.log("[ElevenLabs] Disconnected from conversation")
      setConnectionStatus("disconnected")
    },
    onMessage: (message) => {
      console.log("[ElevenLabs] Message received:", message)

      // Handle user messages (speech-to-text transcription)
      if (message.source === "user" && message.message) {
        setMessages((prev) => [
          ...prev,
          {
            id: `${Date.now()}-user`,
            type: "user",
            content: message.message,
            timestamp: new Date(),
          },
        ])
      }

      // Handle AI assistant messages
      if (message.source === "ai" && message.message) {
        setMessages((prev) => [
          ...prev,
          {
            id: `${Date.now()}-assistant`,
            type: "assistant",
            content: message.message,
            timestamp: new Date(),
          },
        ])
      }
    },
    onError: (error) => {
      console.error("[ElevenLabs] Error:", error)
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          type: "assistant",
          content: "I encountered an error. Please try reconnecting.",
          timestamp: new Date(),
        },
      ])
    },
    onModeChange: (mode) => {
      console.log("[ElevenLabs] Mode changed:", mode)
      // Mode can be "speaking" or "listening"
      setAgentStatus(mode.mode as "speaking" | "listening")
    },
  })

  useEffect(() => {
    // Scroll to bottom when new messages are added
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
    }
  }, [messages])

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (conversation.status === "connected") {
        conversation.endSession()
      }
    }
  }, [conversation])

  const handleStartConversation = async () => {
    try {
      setConnectionStatus("connecting")
      await conversation.startSession({
        agentId: agentId,
      })
    } catch (error) {
      console.error("[ElevenLabs] Failed to start conversation:", error)
      setConnectionStatus("disconnected")
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          type: "assistant",
          content: "Failed to connect. Please check your microphone permissions and try again.",
          timestamp: new Date(),
        },
      ])
    }
  }

  const handleEndConversation = () => {
    conversation.endSession()
    setConnectionStatus("disconnected")
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        type: "assistant",
        content: "Conversation ended. Take care!",
        timestamp: new Date(),
      },
    ])
  }

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-end justify-center p-4">
      <Card className="w-full max-w-md h-[70vh] border-0 shadow-xl bg-card/95 backdrop-blur-sm">
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <div className="flex items-center gap-3">
            <CardTitle className="luxury-text text-lg font-light">AIR Assistant</CardTitle>
            {connectionStatus === "connected" && (
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="luxury-text text-xs text-muted-foreground">
                  {agentStatus === "speaking" ? "Speaking..." : "Listening"}
                </span>
              </div>
            )}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent className="flex flex-col h-full p-0">
          <ScrollArea className="flex-1 px-4" ref={scrollAreaRef}>
            <div className="space-y-4 pb-4">
              {messages.length === 0 && connectionStatus === "disconnected" && (
                <div className="text-center py-8">
                  <p className="luxury-text text-muted-foreground mb-4">
                    Start a voice conversation with your AIR wellness assistant
                  </p>
                  <Button
                    onClick={handleStartConversation}
                    className="bg-primary hover:bg-primary/90"
                    disabled={connectionStatus === "connecting"}
                  >
                    {connectionStatus === "connecting" ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4 mr-2" />
                        Start Conversation
                      </>
                    )}
                  </Button>
                  <p className="luxury-text text-xs text-muted-foreground mt-4">
                    Make sure to allow microphone access when prompted
                  </p>
                </div>
              )}

              {messages.map((message) => (
                <div key={message.id} className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.type === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    <p className="luxury-text text-sm">{message.content}</p>
                  </div>
                </div>
              ))}

              {agentStatus === "thinking" && connectionStatus === "connected" && (
                <div className="flex justify-start">
                  <div className="bg-muted text-muted-foreground rounded-lg p-3">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-current rounded-full animate-bounce" />
                        <div
                          className="w-2 h-2 bg-current rounded-full animate-bounce"
                          style={{ animationDelay: "0.1s" }}
                        />
                        <div
                          className="w-2 h-2 bg-current rounded-full animate-bounce"
                          style={{ animationDelay: "0.2s" }}
                        />
                      </div>
                      <span className="luxury-text text-xs">Thinking...</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          {connectionStatus === "connected" && (
            <div className="p-4 border-t border-border">
              <div className="flex items-center justify-center gap-4">
                <div className="text-center flex-1">
                  {agentStatus === "listening" && (
                    <div className="flex items-center justify-center gap-2 text-muted-foreground">
                      <Mic className="h-5 w-5" />
                      <span className="luxury-text text-sm">Speak now...</span>
                    </div>
                  )}
                  {agentStatus === "speaking" && (
                    <div className="flex items-center justify-center gap-2 text-muted-foreground">
                      <div className="flex gap-1">
                        <div className="w-1 h-4 bg-current rounded-full animate-pulse" />
                        <div
                          className="w-1 h-4 bg-current rounded-full animate-pulse"
                          style={{ animationDelay: "0.1s" }}
                        />
                        <div
                          className="w-1 h-4 bg-current rounded-full animate-pulse"
                          style={{ animationDelay: "0.2s" }}
                        />
                      </div>
                      <span className="luxury-text text-sm">Speaking...</span>
                    </div>
                  )}
                </div>
                <Button
                  onClick={handleEndConversation}
                  variant="destructive"
                  size="sm"
                  className="bg-red-500 hover:bg-red-600"
                >
                  <MicOff className="h-4 w-4 mr-2" />
                  End
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
