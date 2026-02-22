"use client"

import React, { useState, useRef, useEffect } from "react"
import { useAuth } from "@/lib/auth-context"
import { motion, AnimatePresence } from "framer-motion"
import { Send, Sparkles, ChevronDown, ChevronUp } from "lucide-react"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"

interface AiResponse {
    answer: string
    confidence_score: number
    confidence_level: "HIGH" | "MEDIUM" | "LOW"
    exam_note?: string
    used_teacher_tag: boolean
    refusal: boolean
    message?: string
    confidence_reason?: string
}

export default function AskAiScreen() {
    const { userId, role, logout } = useAuth()
    const [question, setQuestion] = useState("")
    const [loading, setLoading] = useState(false)
    const [response, setResponse] = useState<AiResponse | null>(null)
    const [sourcesOpen, setSourcesOpen] = useState(false)
    const { toast } = useToast()

    const bottomRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (response) {
            bottomRef.current?.scrollIntoView({ behavior: "smooth" })
        }
    }, [response])

    const askModel = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!question.trim()) return

        setLoading(true)
        setResponse(null)
        setSourcesOpen(false)

        const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

        try {
            const res = await fetch(`${API_BASE}/ask/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(userId ? { "user-id": userId, "user-role": role || "student" } : {})
                },
                body: JSON.stringify({ question, mode: "step" })
            })
            const data = await res.json()
            setResponse(data)
        } catch (err) {
            console.error(err)
            toast({ title: "Failed to fetch AI response", type: "error" })
        } finally {
            setLoading(false)
        }
    }

    // Determine styles based on confidence
    const isHigh = response?.confidence_level === "HIGH"
    const isLow = response?.confidence_level === "LOW"
    const isMed = response?.confidence_level === "MEDIUM"

    const glowClass = isHigh ? "shadow-[0_0_15px_rgba(34,197,94,0.3)] border-[#22C55E]/50"
        : isLow ? "shadow-[0_0_15px_rgba(239,68,68,0.3)] border-[#EF4444]/50"
            : "border-[#F59E0B]/50"

    const barColor = isHigh ? "bg-[#22C55E]" : isLow ? "bg-[#EF4444]" : "bg-[#F59E0B]"
    const badgeVariant = isHigh ? "success" : isLow ? "danger" : "warning"

    return (
        <div className="flex flex-col h-[calc(100vh-4rem)]">
            <header className="px-4 py-3 border-b border-gray-800 bg-[#0E1117]/80 backdrop-blur sticky top-0 z-10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#3B82F6]" />
                    <h1 className="font-semibold text-white">Ask AI</h1>
                </div>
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

            <div className="flex-1 overflow-y-auto p-4 space-y-6 flex flex-col items-center">
                {!response && !loading && (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-500 w-full">
                        <Sparkles className="w-12 h-12 mb-4 opacity-20" />
                        <p>Ask a syllabus-backed question.</p>
                    </div>
                )}

                {loading && (
                    <div className="flex-1 flex items-center justify-center text-[#3B82F6]">
                        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }}>
                            <Sparkles className="w-8 h-8" />
                        </motion.div>
                    </div>
                )}

                <AnimatePresence>
                    {response && (
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={isLow ? { opacity: 1, y: 0, x: [-10, 10, -10, 10, 0] } : { opacity: 1, y: 0 }}
                            transition={isLow ? { duration: 0.4 } : { duration: 0.5 }}
                            className="w-full"
                        >
                            <Card className={cn("transition-all duration-700 overflow-hidden", glowClass)}>
                                <div className="p-5">
                                    <div className="flex justify-between items-start mb-4">
                                        <h3 className="font-semibold text-lg text-white">Response</h3>
                                        <Badge variant={badgeVariant as any} className="ml-auto">
                                            {response.confidence_level} CONFIDENCE
                                        </Badge>
                                    </div>

                                    {/* Confidence Bar Animation */}
                                    <div className="w-full bg-gray-800 h-1.5 rounded-full mb-2 overflow-hidden">
                                        <motion.div
                                            className={cn("h-full", barColor)}
                                            initial={{ width: 0 }}
                                            animate={{ width: `${response.confidence_score * 100}%` }}
                                            transition={{ duration: 1.2, ease: "easeOut" }}
                                        />
                                    </div>
                                    {response.confidence_reason && (
                                        <p className="text-xs text-gray-400 mb-6 italic">{response.confidence_reason}</p>
                                    )}

                                    <div className="prose prose-invert max-w-none text-[15px] leading-relaxed mb-6">
                                        {response.refusal ? (
                                            <p className="text-[#EF4444] font-medium">{response.message}</p>
                                        ) : (
                                            <p className="whitespace-pre-wrap">{response.answer}</p>
                                        )}
                                    </div>

                                    {response.exam_note && (
                                        <div className="bg-[#3B82F6]/10 border border-[#3B82F6]/20 rounded-lg p-3 mb-4 flex items-start gap-2">
                                            <Sparkles className="w-4 h-4 text-[#3B82F6] mt-0.5 shrink-0" />
                                            <p className="text-sm text-[#3B82F6]">{response.exam_note}</p>
                                        </div>
                                    )}

                                    {!response.refusal && (
                                        <div className="border border-gray-800 rounded-lg overflow-hidden">
                                            <button
                                                onClick={() => setSourcesOpen(!sourcesOpen)}
                                                className="w-full flex justify-between items-center p-3 bg-gray-900/50 hover:bg-gray-800 transition-colors text-sm font-medium"
                                            >
                                                Source Breakdown
                                                {sourcesOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                            </button>
                                            <AnimatePresence>
                                                {sourcesOpen && (
                                                    <motion.div
                                                        initial={{ height: 0 }}
                                                        animate={{ height: "auto" }}
                                                        exit={{ height: 0 }}
                                                        className="bg-[#161B22] border-t border-gray-800 overflow-hidden"
                                                    >
                                                        <div className="p-3 text-sm text-gray-400 space-y-2">
                                                            {response.used_teacher_tag && <p>• Aligned with teacher tags memory</p>}
                                                            <p>• Retrieved from indexed Syllabus</p>
                                                            <p>• Cross-referenced with OCR notes</p>
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    )}
                                </div>
                            </Card>
                        </motion.div>
                    )}
                </AnimatePresence>
                <div ref={bottomRef} className="h-4" />
            </div>

            <div className="p-4 bg-[#0E1117] border-t border-gray-800 pb-6 relative z-10">
                <form onSubmit={askModel} className="flex gap-2 relative shadow-2xl">
                    <input
                        type="text"
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        placeholder="Ask AI a question..."
                        className="flex-1 bg-[#161B22] border border-gray-800 text-white rounded-full px-5 py-3 pr-12 focus:outline-none focus:border-[#3B82F6] transition-colors shadow-inner"
                    />
                    <button
                        type="submit"
                        disabled={!question.trim() || loading}
                        className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center rounded-full bg-[#3B82F6] text-white disabled:opacity-50 transition-opacities"
                    >
                        <Send className="w-4 h-4" />
                    </button>
                </form>
            </div>
        </div>
    )
}
