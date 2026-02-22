"use client"

import React, { useState } from "react"
import { motion } from "framer-motion"
import { Sparkles, User, GraduationCap, ArrowRight } from "lucide-react"
import { useAuth } from "@/lib/auth-context"

export default function LoginPage() {
    const { login } = useAuth()
    const [username, setUsername] = useState("")
    const [role, setRole] = useState<"student" | "teacher">("student")
    const [loading, setLoading] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!username.trim() || !role) return

        setLoading(true)
        await login(username.trim(), role)
        setLoading(false)
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#0E1117] text-white p-4 relative overflow-hidden">
            {/* Background Ambience */}
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#3B82F6]/20 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px] pointer-events-none" />

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="w-full max-w-md relative z-10"
            >
                <div className="bg-[#161B22]/80 backdrop-blur-xl border border-gray-800/60 p-8 rounded-3xl shadow-2xl relative overflow-hidden">
                    {/* Subtle inner glow */}
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#3B82F6]/50 to-transparent" />

                    <div className="flex flex-col items-center mb-8">
                        <div className="bg-[#3B82F6]/10 p-4 rounded-full mb-4 ring-1 ring-[#3B82F6]/30">
                            <Sparkles className="w-8 h-8 text-[#3B82F6]" />
                        </div>
                        <h1 className="text-3xl font-bold tracking-tight">
                            Syllabus<span className="text-[#3B82F6]">Guard</span>
                        </h1>
                        <p className="text-sm text-gray-400 mt-2">Collective Classroom Intelligence</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-300 ml-1">Username</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <User className="h-5 w-5 text-gray-500" />
                                </div>
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="Enter your username"
                                    className="w-full bg-[#0a0c10] border border-gray-800 text-white rounded-xl pl-10 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/50 focus:border-[#3B82F6] transition-all"
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-3">
                            <label className="text-sm font-medium text-gray-300 ml-1">Select Role</label>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setRole("student")}
                                    className={`relative flex items-center justify-center gap-2 p-3 rounded-xl border transition-all overflow-hidden ${role === "student"
                                            ? "bg-[#3B82F6]/10 border-[#3B82F6] text-[#3B82F6]"
                                            : "bg-[#0a0c10] border-gray-800 text-gray-400 hover:border-gray-700"
                                        }`}
                                >
                                    <GraduationCap className="w-5 h-5" />
                                    <span className="font-medium">Student</span>
                                    {role === "student" && (
                                        <motion.div layoutId="roleGlow" className="absolute inset-0 bg-[#3B82F6]/5 pointer-events-none" />
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setRole("teacher")}
                                    className={`relative flex items-center justify-center gap-2 p-3 rounded-xl border transition-all overflow-hidden ${role === "teacher"
                                            ? "bg-purple-500/10 border-purple-500 text-purple-400"
                                            : "bg-[#0a0c10] border-gray-800 text-gray-400 hover:border-gray-700"
                                        }`}
                                >
                                    <Sparkles className="w-5 h-5" />
                                    <span className="font-medium">Teacher</span>
                                    {role === "teacher" && (
                                        <motion.div layoutId="roleGlow" className="absolute inset-0 bg-purple-500/5 pointer-events-none" />
                                    )}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={!username.trim() || loading}
                            className="w-full group relative flex items-center justify-center gap-2 bg-[#3B82F6] hover:bg-[#2563EB] disabled:bg-gray-800 disabled:text-gray-500 text-white font-semibold py-3.5 rounded-xl transition-all overflow-hidden"
                        >
                            {loading ? (
                                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                                    <Sparkles className="w-5 h-5" />
                                </motion.div>
                            ) : (
                                <>
                                    <span>Enter Application</span>
                                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                </>
                            )}
                            {!loading && <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />}
                        </button>
                    </form>
                </div>
            </motion.div>
        </div>
    )
}
