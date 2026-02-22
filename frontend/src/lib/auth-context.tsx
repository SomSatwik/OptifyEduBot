"use client"

import React, { createContext, useContext, useState, useEffect } from "react"
import { useRouter, usePathname } from "next/navigation"

type Role = "teacher" | "student" | null

export interface User {
    user_id: string
    username: string
    role: Role
}

interface AuthContextType {
    user: User | null
    userId: string | null
    role: Role
    username: string | null
    login: (username: string, asRole: Role) => Promise<boolean>
    logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [isLoaded, setIsLoaded] = useState(false)
    const router = useRouter()
    const pathname = usePathname()

    useEffect(() => {
        // Basic local storage sync
        const storedUser = localStorage.getItem("user")
        if (storedUser) {
            try {
                setUser(JSON.parse(storedUser))
            } catch (e) {
                console.error("Failed to parse stored user", e)
            }
        }
        setIsLoaded(true)
    }, [])

    useEffect(() => {
        if (isLoaded && !user && pathname !== "/login") {
            router.push("/login")
        }
    }, [isLoaded, user, pathname, router])

    const login = async (username: string, selectedRole: Role) => {
        try {
            const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
            const res = await fetch(`${API_BASE}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, role: selectedRole }),
            })
            if (res.ok) {
                const data = await res.json()
                setUser(data)
                localStorage.setItem("user", JSON.stringify(data))
                router.push("/")
                return true
            }
            return false
        } catch (e) {
            console.error("Login failed", e)
            return false
        }
    }

    const logout = () => {
        setUser(null)
        localStorage.removeItem("user")
        router.push("/login")
    }

    if (!isLoaded) return null // Prevent hydration flash

    return (
        <AuthContext.Provider value={{
            user,
            userId: user?.user_id || null,
            role: user?.role || null,
            username: user?.username || null,
            login,
            logout
        }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => {
    const context = useContext(AuthContext)
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider")
    }
    return context
}
