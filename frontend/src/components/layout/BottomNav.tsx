"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageSquare, Sparkles, Upload, BarChart2, FolderClock, Library } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";

const navItems = [
    { href: "/", label: "Chat", icon: MessageSquare },
    { href: "/ask", label: "Ask AI", icon: Sparkles },
    { href: "/upload", label: "Upload", icon: Upload },
    { href: "/insights", label: "Insights", icon: BarChart2 },
    { href: "/doubts", label: "My Doubts", icon: FolderClock },
    { href: "/resources", label: "Library", icon: Library },
];

export function BottomNav() {
    const pathname = usePathname();
    const { role } = useAuth();

    // Hide BottomNav on login page
    if (pathname === "/login") return null;

    const visibleItems = navItems.filter((item) => {
        if (role === "teacher") {
            return ["/", "/upload", "/insights", "/resources"].includes(item.href);
        }
        if (role === "student") {
            return ["/", "/ask", "/doubts", "/resources"].includes(item.href);
        }
        return false;
    });

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 bg-[#0E1117]/80 backdrop-blur-md border-t border-gray-800 pb-safe">
            <ul className="flex justify-around items-center h-16 max-w-md mx-auto px-4">
                {visibleItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <li key={item.href}>
                            <Link
                                href={item.href}
                                className={cn(
                                    "flex flex-col items-center justify-center w-16 h-full space-y-1 transition-colors",
                                    isActive ? "text-[#3B82F6]" : "text-gray-400 hover:text-gray-300"
                                )}
                            >
                                <item.icon className="w-6 h-6" />
                                <span className="text-[10px] font-medium">{item.label}</span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
