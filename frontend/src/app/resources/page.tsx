"use client"

import React, { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { motion, AnimatePresence } from "framer-motion"
import { Library, FileText, Image as ImageIcon, Clock } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface KnowledgeDocument {
    id: number
    filename: string
    doc_type: string
    preview_text: string
    file_url?: string
    timestamp: string
}

export default function ResourcesScreen() {
    const { role, logout } = useAuth()
    const [documents, setDocuments] = useState<KnowledgeDocument[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchDocuments = async () => {
            const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
            try {
                const res = await fetch(`${API_BASE}/library`)
                if (res.ok) {
                    const data = await res.json()
                    setDocuments(data || [])
                }
            } catch (err) {
                console.error("Failed to fetch library documents:", err)
            } finally {
                setLoading(false)
            }
        }
        fetchDocuments()
    }, [])

    if (loading) return <div className="flex h-[calc(100vh-4rem)] items-center justify-center text-gray-400">Loading resources...</div>

    return (
        <div className="flex flex-col h-[calc(100vh-4rem)]">
            <header className="px-4 py-3 border-b border-gray-800 bg-[#0E1117]/80 backdrop-blur sticky top-0 z-10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Library className="w-5 h-5 text-[#3B82F6]" />
                    <h1 className="font-semibold text-white">Knowledge Library</h1>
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
                {documents.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-gray-500">
                        <Library className="w-12 h-12 mb-4 opacity-20" />
                        <p>No knowledge indexed yet.</p>
                        <p className="text-sm mt-2 opacity-70">Teachers can upload syllabus or OCR notes to populate this library.</p>
                    </div>
                ) : (
                    <AnimatePresence>
                        {documents.map((doc, idx) => (
                            <motion.div
                                key={doc.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                            >
                                <a
                                    href={doc.file_url ? `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}${doc.file_url}` : "#"}
                                    target={doc.file_url ? "_blank" : undefined}
                                    rel="noopener noreferrer"
                                    className={cn("block", doc.file_url ? "hover:opacity-80 transition-opacity" : "cursor-default")}
                                >
                                    <Card className="bg-[#161B22] border-gray-800 overflow-hidden hover:border-gray-600 transition-colors">
                                        <div className="p-4">
                                            <div className="flex justify-between items-start gap-4 mb-3">
                                                <div className="flex items-center gap-3 flex-1">
                                                    <div className="w-10 h-10 shrink-0 rounded-full bg-gray-800 flex items-center justify-center">
                                                        {doc.doc_type === "syllabus" ? (
                                                            <FileText className="w-5 h-5 text-[#3B82F6]" />
                                                        ) : (
                                                            <ImageIcon className="w-5 h-5 text-purple-500" />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h3 className="font-medium text-[15px] text-gray-100 truncate">
                                                            {doc.filename}
                                                        </h3>
                                                        <div className="flex items-center gap-1.5 mt-1 text-xs text-gray-500">
                                                            <Clock className="w-3 h-3" />
                                                            <span>{new Date(doc.timestamp).toLocaleDateString()}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <Badge variant="secondary" className="text-[10px] uppercase tracking-wider shrink-0 bg-gray-800 text-gray-300">
                                                    {doc.doc_type}
                                                </Badge>
                                            </div>
                                            <div className="bg-[#0a0c10] border border-gray-800/50 rounded-lg p-3 text-xs leading-relaxed text-gray-400 line-clamp-3">
                                                "{doc.preview_text}..."
                                            </div>
                                        </div>
                                    </Card>
                                </a>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                )}
            </div>
        </div>
    )
}
