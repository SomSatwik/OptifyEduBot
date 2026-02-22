"use client"

import React, { useEffect, useState, useRef } from "react"
import { useAuth } from "@/lib/auth-context"
import { useToast } from "@/hooks/use-toast"
import { motion, AnimatePresence } from "framer-motion"
import { Send, Pin } from "lucide-react"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"

interface Message {
  id: number
  user_id: string
  role: string
  message: string
  timestamp: string
}

export default function ChatScreen() {
  const { role, userId, logout } = useAuth()
  const { toast } = useToast()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(true)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchHistory()
    const interval = setInterval(fetchHistory, 3000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

  const fetchHistory = async () => {
    try {
      const res = await fetch(`${API_BASE}/chat/history`)
      const data = await res.json()
      // only update if different length to prevent excessive re-renders/scroll jumps
      setMessages((prev) => {
        if (prev.length !== data.length) return data
        return prev
      })
    } catch (e) {
      console.error("Polling error:", e)
    } finally {
      if (loading) setLoading(false)
    }
  }

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || !userId) return

    const tempMsg = {
      id: Date.now(),
      user_id: userId,
      role: role || "student",
      message: input,
      timestamp: new Date().toISOString()
    }

    // Check if Teacher triggers memory (optimistic UI)
    const isTeacher = role === "teacher"
    const inputLower = input.toLowerCase()

    const isNotInExam = inputLower.includes("not") && inputLower.includes("exam")
    const isExamRelevant = !isNotInExam && (inputLower.includes("important") || inputLower.includes("exam") || inputLower.includes("will come"))
    const triggersTag = isNotInExam || isExamRelevant

    setMessages(prev => [...prev, tempMsg])
    setInput("")

    try {
      const res = await fetch(`${API_BASE}/chat/send`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "user-id": userId,
          "user-role": role || "student"
        },
        body: JSON.stringify({ message: tempMsg.message })
      })
      const data = await res.json()

      // Replace temp msg with real one
      setMessages(prev => prev.map(m => m.id === tempMsg.id ? data : m))

      if (isTeacher && triggersTag) {
        setTimeout(() => {
          toast({
            title: "Memory stored successfully.",
            type: "success"
          })
        }, 500)
      }
    } catch (err) {
      console.error(err)
      toast({ title: "Failed to send message", type: "error" })
    }
  }

  if (loading) return <div className="flex h-full items-center justify-center p-8 text-gray-400">Loading chat...</div>

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <header className="px-4 py-3 border-b border-gray-800 bg-[#0E1117]/80 backdrop-blur sticky top-0 z-10 flex items-center justify-between">
        <h1 className="font-semibold text-white">Course Chat</h1>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="text-xs uppercase tracking-wider text-gray-300 border-gray-700">{role}</Badge>
          <button
            onClick={logout}
            className="text-[11px] uppercase tracking-wider font-semibold text-red-500/80 hover:text-red-400 transition-colors"
            title="Logout"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <AnimatePresence initial={false}>
          {messages.map((msg) => {
            const isMe = msg.user_id === userId
            const isTeacher = msg.role === "teacher"
            const msgLower = (msg.message || "").toLowerCase()

            const isMsgNotInExam = msgLower.includes("not") && msgLower.includes("exam")
            const isMsgExamRelevant = !isMsgNotInExam && (msgLower.includes("important") || msgLower.includes("exam") || msgLower.includes("will come"))
            const showImportantBadge = isTeacher && isMsgExamRelevant
            const showNotExamBadge = isTeacher && isMsgNotInExam

            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className={cn(
                  "flex flex-col w-full max-w-[85%]",
                  isMe ? "ml-auto items-end" : "mr-auto items-start"
                )}
              >
                <div className="mb-1 px-1 flex items-center gap-2">
                  <span className="text-[10px] text-gray-500 uppercase tracking-widest">{msg.role}</span>
                </div>
                <div className={cn(
                  "px-4 py-2.5 rounded-2xl relative",
                  isMe
                    ? "bg-[#3B82F6]/20 text-blue-50 border border-[#3B82F6]/30 rounded-br-sm"
                    : isTeacher
                      ? "bg-gray-800/80 text-gray-200 border border-gray-700/50 rounded-bl-sm"
                      : "bg-[#161B22] border border-gray-800 text-gray-200 rounded-bl-sm"
                )}>
                  <p className="text-[15px] leading-relaxed break-words">{msg.message}</p>
                </div>
                {showImportantBadge && (
                  <div className="mt-1 flex">
                    <Badge variant="secondary" className="text-[10px] gap-1 px-1.5 py-0 bg-[#22C55E]/10 text-[#22C55E] border-none shadow-none">
                      📌 Exam Relevant
                    </Badge>
                  </div>
                )}
                {showNotExamBadge && (
                  <div className="mt-1 flex">
                    <Badge variant="secondary" className="text-[10px] gap-1 px-1.5 py-0 bg-yellow-500/10 text-yellow-500 border-none shadow-none">
                      ⚠ Not in Exam
                    </Badge>
                  </div>
                )}
              </motion.div>
            )
          })}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      <div className="p-4 bg-[#0E1117] border-t border-gray-800 pb-6">
        <form onSubmit={sendMessage} className="flex gap-2 relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Send a message to class..."
            className="flex-1 bg-[#161B22] border border-gray-800 text-white rounded-full px-4 py-3 pr-12 focus:outline-none focus:border-[#3B82F6] transition-colors"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center rounded-full bg-[#3B82F6] text-white disabled:opacity-50 transition-opacities"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  )
}
