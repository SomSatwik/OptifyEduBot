"use client"

import React, { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { motion, AnimatePresence } from "framer-motion"
import { FolderClock, ChevronDown, ChevronUp, Clock, Shield } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface StudentQuestion {
    id: number
    user_id: string
    question: string
    answer: string
    confidence_level: "HIGH" | "MEDIUM" | "LOW"
    timestamp: string
}

export default function DoubtsScreen() {
    const { userId, role, logout } = useAuth()
    const [history, setHistory] = useState<StudentQuestion[]>([])
    const [loading, setLoading] = useState(true)
    const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set())

    useEffect(() => {
        if (!userId) {
            setLoading(false)
            return
        }

        const fetchHistory = async () => {
            const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
            try {
                const res = await fetch(`${API_BASE}/ask/my_history?user_id=${userId}`)
                if (!res.ok) {
                    throw new Error(`API returned ${res.status}`)
                }
                const data = await res.json()
                setHistory(data || [])
            } catch (err) {
                console.error("Failed to fetch history:", err)
                setHistory([])
            } finally {
                setLoading(false)
            }
        }

        fetchHistory()
    }, [userId])

    const toggleExpand = (id: number) => {
        const next = new Set(expandedIds)
        if (next.has(id)) {
            next.delete(id)
        } else {
            next.add(id)
        }
        setExpandedIds(next)
    }

    if (loading) return <div className="flex h-[calc(100vh-4rem)] items-center justify-center text-gray-400">Loading history...</div>

    return (
        <div className="flex flex-col h-[calc(100vh-4rem)]">
            <header className="px-4 py-3 border-b border-gray-800 bg-[#0E1117]/80 backdrop-blur sticky top-0 z-10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <FolderClock className="w-5 h-5 text-[#3B82F6]" />
                    <h1 className="font-semibold text-white">My Doubts</h1>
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

            <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-12">
                {history.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-gray-500">
                        <FolderClock className="w-12 h-12 mb-4 opacity-20" />
                        <p>No doubts history found.</p>
                        <p className="text-sm mt-2 opacity-70">Questions you ask the AI will appear here.</p>
                    </div>
                ) : (
                    <AnimatePresence>
                        {history.map((item) => {
                            const isExpanded = expandedIds.has(item.id)
                            return (
                                <motion.div
                                    key={item.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                >
                                    <Card className="bg-[#161B22] border-gray-800 overflow-hidden">
                                        <div
                                            className="p-4 cursor-pointer hover:bg-gray-800/50 transition-colors"
                                            onClick={() => toggleExpand(item.id)}
                                        >
                                            <div className="flex justify-between items-start gap-4">
                                                <div className="flex-1 space-y-1.5">
                                                    <h3 className="font-medium text-[15px] text-gray-100 leading-snug">
                                                        "{item.question}"
                                                    </h3>
                                                    <Badge
                                                        variant={item.confidence_level === "HIGH" ? "success" : item.confidence_level === "LOW" ? "danger" : "warning" as any}
                                                        className="text-[10px] py-0 px-1.5 h-4"
                                                    >
                                                        {item.confidence_level} CONFIDENCE
                                                    </Badge>
                                                </div>
                                                {isExpanded ? (
                                                    <ChevronUp className="w-5 h-5 text-gray-500 shrink-0" />
                                                ) : (
                                                    <ChevronDown className="w-5 h-5 text-gray-500 shrink-0" />
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1.5 mt-3 text-xs text-gray-500">
                                                <Clock className="w-3 h-3" />
                                                <span>{new Date(item.timestamp).toLocaleDateString()} at {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                            </div>
                                        </div>

                                        <AnimatePresence>
                                            {isExpanded && (
                                                <motion.div
                                                    initial={{ height: 0 }}
                                                    animate={{ height: "auto" }}
                                                    exit={{ height: 0 }}
                                                    className="overflow-hidden border-t border-gray-800/50 bg-[#0a0c10]"
                                                >
                                                    <div className="p-4 prose prose-invert max-w-none text-sm leading-relaxed text-gray-300 whitespace-pre-wrap">
                                                        {item.answer}
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </Card>
                                </motion.div>
                            )
                        })}
                    </AnimatePresence>
                )}
            </div>
        </div>
    )
}
