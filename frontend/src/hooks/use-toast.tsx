"use client"

import React, { createContext, useContext, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Check, X, Info } from "lucide-react"

export type ToastType = "success" | "error" | "info" | "default"

interface Toast {
    id: string
    title: string
    description?: string
    type: ToastType
}

interface ToastContextType {
    toast: (options: Omit<Toast, "id">) => void
}

const ToastContext = createContext<ToastContextType | undefined>(undefined)

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([])

    const toast = ({ title, description, type = "default" }: Omit<Toast, "id">) => {
        const id = Math.random().toString(36).substring(2, 9)
        setToasts((prev) => [...prev, { id, title, description, type }])
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id))
        }, 3000)
    }

    return (
        <ToastContext.Provider value={{ toast }}>
            {children}
            <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col space-y-2 pointer-events-none w-full max-w-sm px-4 relative">
                <AnimatePresence>
                    {toasts.map((t) => (
                        <motion.div
                            key={t.id}
                            initial={{ opacity: 0, y: -20, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-[#161B22] border border-gray-800 text-white shadow-lg rounded-lg p-4 flex items-start gap-3 pointer-events-auto"
                        >
                            {t.type === "success" && <Check className="w-5 h-5 text-[#22C55E] mt-0.5 shrink-0" />}
                            {t.type === "error" && <X className="w-5 h-5 text-[#EF4444] mt-0.5 shrink-0" />}
                            {t.type === "info" && <Info className="w-5 h-5 text-[#3B82F6] mt-0.5 shrink-0" />}
                            <div className="flex-1 overflow-hidden">
                                <p className="text-sm font-semibold truncate leading-tight">{t.title}</p>
                                {t.description && <p className="text-xs text-gray-400 mt-1 line-clamp-2">{t.description}</p>}
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    )
}

export const useToast = () => {
    const context = useContext(ToastContext)
    if (!context) throw new Error("useToast must be used within ToastProvider")
    return context
}
