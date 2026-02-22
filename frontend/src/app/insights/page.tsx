"use client"

import React, { useEffect, useState } from "react"
import { BarChart, Activity, ShieldAlert, BadgeCheck, CheckCircle } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { motion } from "framer-motion"
import { useAuth } from "@/lib/auth-context"
import { Badge } from "@/components/ui/badge"

interface Analytics {
    total_questions: number
    high_confidence: number
    medium_confidence: number
    refusals: number
    most_marked_topics: string[]
    teacher_tag_count: number
}

export default function InsightsScreen() {
    const { role, logout } = useAuth()
    const [data, setData] = useState<Analytics | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchInsights() {
            const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
            try {
                const res = await fetch(`${API_BASE}/analytics/`)
                const result = await res.json()
                setData(result)
            } catch (err) {
                console.error(err)
            } finally {
                setLoading(false)
            }
        }
        fetchInsights()
    }, [])

    if (loading || !data) {
        return (
            <div className="flex flex-col h-[calc(100vh-4rem)] items-center justify-center p-8 text-gray-400">
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }}>
                    <BarChart className="w-8 h-8 text-[#3B82F6]" />
                </motion.div>
            </div>
        )
    }

    // Calculate percentages
    const total = data.total_questions || 1
    const highPct = Math.round((data.high_confidence / total) * 100)
    const medPct = Math.round((data.medium_confidence / total) * 100)
    const refPct = Math.round((data.refusals / total) * 100)

    return (
        <div className="flex flex-col h-[calc(100vh-4rem)] overflow-y-auto w-full">
            <header className="px-4 py-3 border-b border-gray-800 bg-[#0E1117]/80 backdrop-blur sticky top-0 z-10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <BarChart className="w-5 h-5 text-[#3B82F6]" />
                    <h1 className="font-semibold text-white">Classroom Insights</h1>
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

            <div className="p-4 flex flex-col gap-4">

                {/* Top Stats */}
                <div className="grid grid-cols-2 gap-4">
                    <Card className="p-4 bg-gradient-to-br from-[#161B22] to-gray-900 border-gray-800">
                        <div className="flex items-center gap-2 mb-2 text-gray-400">
                            <Activity className="w-4 h-4 text-[#3B82F6]" />
                            <span className="text-xs uppercase font-medium">Questions</span>
                        </div>
                        <p className="text-3xl font-bold text-white">{data.total_questions}</p>
                    </Card>

                    <Card className="p-4 bg-gradient-to-br from-[#161B22] to-gray-900 border-gray-800">
                        <div className="flex items-center gap-2 mb-2 text-gray-400">
                            <BadgeCheck className="w-4 h-4 text-[#22C55E]" />
                            <span className="text-xs uppercase font-medium">Memory Tags</span>
                        </div>
                        <p className="text-3xl font-bold text-white">{data.teacher_tag_count}</p>
                    </Card>
                </div>

                {/* Confidence Rates */}
                <Card className="border-gray-800 pt-6">
                    <CardHeader className="pb-2 pt-0">
                        <CardTitle className="text-base text-gray-100 uppercase tracking-widest flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-[#22C55E]" />
                            AI Trust Index
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <div>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="text-gray-400">High Confidence</span>
                                    <span className="text-[#22C55E] font-medium">{highPct}%</span>
                                </div>
                                <div className="w-full bg-gray-800 h-2 rounded-full overflow-hidden">
                                    <motion.div initial={{ width: 0 }} animate={{ width: `${highPct}%` }} transition={{ duration: 1 }} className="h-full bg-[#22C55E]" />
                                </div>
                            </div>

                            <div>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="text-gray-400">Medium Confidence</span>
                                    <span className="text-[#F59E0B] font-medium">{medPct}%</span>
                                </div>
                                <div className="w-full bg-gray-800 h-2 rounded-full overflow-hidden">
                                    <motion.div initial={{ width: 0 }} animate={{ width: `${medPct}%` }} transition={{ duration: 1, delay: 0.1 }} className="h-full bg-[#F59E0B]" />
                                </div>
                            </div>

                            <div>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="text-gray-400">Refusals (Off-topic)</span>
                                    <span className="text-[#EF4444] font-medium">{refPct}%</span>
                                </div>
                                <div className="w-full bg-gray-800 h-2 rounded-full overflow-hidden">
                                    <motion.div initial={{ width: 0 }} animate={{ width: `${refPct}%` }} transition={{ duration: 1, delay: 0.2 }} className="h-full bg-[#EF4444]" />
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Marked Topics */}
                <Card className="border-[#3B82F6]/20 bg-[#3B82F6]/5">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-base text-[#3B82F6]">Most Marked Topics</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {data.most_marked_topics.length > 0 ? (
                            <ul className="space-y-2">
                                {data.most_marked_topics.map((topic, i) => (
                                    <li key={i} className="flex items-start gap-2 bg-[#161B22] p-3 rounded-lg border border-gray-800">
                                        <span className="text-[#3B82F6] font-bold">#</span>
                                        <span className="text-sm font-medium">{topic}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-sm text-gray-500 italic">No topics marked yet.</p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
