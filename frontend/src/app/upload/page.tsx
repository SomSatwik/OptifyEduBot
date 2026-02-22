"use client"

import React, { useState, useRef } from "react"
import { Upload, FileText, Image as ImageIcon, CheckCircle, FileUp } from "lucide-react"
import { Card } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { motion } from "framer-motion"
import { useAuth } from "@/lib/auth-context"
import { Badge } from "@/components/ui/badge"

export default function UploadScreen() {
    const { role, logout } = useAuth()
    const { toast } = useToast()
    const [uploadingSyl, setUploadingSyl] = useState(false)
    const [uploadingOcr, setUploadingOcr] = useState(false)

    const [ocrResult, setOcrResult] = useState<{ conf: number, reliability: string, text: string } | null>(null)

    const sylInput = useRef<HTMLInputElement>(null)
    const ocrInput = useRef<HTMLInputElement>(null)

    const handleSyllabusUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        setUploadingSyl(true)
        const formData = new FormData()
        formData.append("file", file)

        const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

        try {
            const res = await fetch(`${API_BASE}/syllabus/upload_syllabus`, {
                method: "POST",
                body: formData
            })
            if (res.ok) {
                toast({ title: "Syllabus processed and indexed", type: "success" })
            } else {
                throw new Error("Upload failed")
            }
        } catch (err) {
            toast({ title: "Failed to upload syllabus", type: "error" })
        } finally {
            setUploadingSyl(false)
            if (sylInput.current) sylInput.current.value = ""
        }
    }

    const handleOcrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        setUploadingOcr(true)
        setOcrResult(null)
        const formData = new FormData()
        formData.append("file", file)

        const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

        try {
            const res = await fetch(`${API_BASE}/ocr/upload_note`, {
                method: "POST",
                body: formData
            })
            if (res.ok) {
                const data = await res.json()
                setOcrResult({ conf: data.ocr_confidence, reliability: data.reliability, text: data.text_preview })
                toast({ title: "Note extracted and indexed", type: "success" })
            } else {
                throw new Error("Upload failed")
            }
        } catch (err) {
            toast({ title: "Failed to process image", type: "error" })
        } finally {
            setUploadingOcr(false)
            if (ocrInput.current) ocrInput.current.value = ""
        }
    }

    return (
        <div className="flex flex-col h-[calc(100vh-4rem)] overflow-y-auto">
            <header className="px-4 py-3 border-b border-gray-800 bg-[#0E1117]/80 backdrop-blur sticky top-0 z-10 flex items-center justify-between">
                <div className="flex items-center">
                    <Upload className="w-5 h-5 text-[#3B82F6] mr-2" />
                    <h1 className="font-semibold text-white">Upload Knowledge</h1>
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

            <div className="p-4 flex flex-col gap-6">

                {/* Syllabus Card */}
                <Card className="p-6 cursor-pointer hover:border-gray-600 transition-colors" onClick={() => sylInput.current?.click()}>
                    <input type="file" className="hidden" ref={sylInput} accept=".txt,.pdf" onChange={handleSyllabusUpload} />
                    <div className="flex flex-col items-center justify-center text-center space-y-4">
                        <div className="w-14 h-14 rounded-full bg-[#3B82F6]/10 flex items-center justify-center">
                            {uploadingSyl ? (
                                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                                    <FileUp className="w-6 h-6 text-[#3B82F6]" />
                                </motion.div>
                            ) : (
                                <FileText className="w-6 h-6 text-[#3B82F6]" />
                            )}
                        </div>
                        <div>
                            <h3 className="text-lg font-medium text-white mb-1">Course Syllabus</h3>
                            <p className="text-sm text-gray-400">Upload official PDF or Text file</p>
                        </div>
                    </div>
                </Card>

                {/* OCR Card */}
                <Card className="p-6 cursor-pointer hover:border-gray-600 transition-colors" onClick={() => ocrInput.current?.click()}>
                    <input type="file" className="hidden" ref={ocrInput} accept="image/*" onChange={handleOcrUpload} />
                    <div className="flex flex-col items-center justify-center text-center space-y-4">
                        <div className="w-14 h-14 rounded-full bg-purple-500/10 flex items-center justify-center">
                            {uploadingOcr ? (
                                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                                    <FileUp className="w-6 h-6 text-purple-500" />
                                </motion.div>
                            ) : (
                                <ImageIcon className="w-6 h-6 text-purple-500" />
                            )}
                        </div>
                        <div>
                            <h3 className="text-lg font-medium text-white mb-1">Handwritten Notes</h3>
                            <p className="text-sm text-gray-400">Upload images for OCR extraction</p>
                        </div>
                    </div>
                </Card>

                {/* OCR Result Presentation */}
                {ocrResult && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                        <Card className="p-5 border-[#3B82F6]/30 bg-[#3B82F6]/5">
                            <div className="flex items-center gap-3 mb-3">
                                <CheckCircle className="w-5 h-5 text-[#22C55E]" />
                                <h4 className="font-medium text-white">Extraction Successful</h4>
                            </div>
                            <div className="space-y-4">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-gray-400 text-xs uppercase tracking-wider title-font">OCR Confidence</span>
                                    <span className="font-semibold text-white">{ocrResult.conf}%</span>
                                </div>
                                <div className="w-full bg-gray-800 h-1.5 rounded-full overflow-hidden">
                                    <motion.div
                                        className="h-full bg-[#3B82F6]"
                                        initial={{ width: 0 }}
                                        animate={{ width: `${ocrResult.conf}%` }}
                                        transition={{ duration: 1 }}
                                    />
                                </div>
                                <p className="text-xs text-gray-400 italic line-clamp-3 bg-[#0E1117] p-2 rounded border border-gray-800">
                                    "{ocrResult.text}..."
                                </p>
                                <div className="text-[10px] text-gray-500 mt-2 flex items-center gap-1">
                                    <InfoIcon className="w-3 h-3" /> Text extracted from handwritten note.
                                </div>
                            </div>
                        </Card>
                    </motion.div>
                )}
            </div>
        </div>
    )
}

function InfoIcon(props: React.SVGProps<SVGSVGElement>) {
    return (
        <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />
        </svg>
    )
}
