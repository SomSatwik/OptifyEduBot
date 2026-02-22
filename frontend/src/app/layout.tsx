import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { BottomNav } from "@/components/layout/BottomNav";
import { AuthProvider } from "@/lib/auth-context";
import { ToastProvider } from "@/hooks/use-toast";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SyllabusGuard",
  description: "Collective Classroom Intelligence Platform",
  manifest: "/manifest.json",
};

export const viewport = {
  themeColor: "#0E1117",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-background text-white min-h-screen pb-20`}>
        <main className="max-w-md mx-auto min-h-screen border-x border-gray-800/30 shadow-2xl bg-background relative overflow-hidden flex flex-col">
          <ToastProvider>
            <AuthProvider>
              {children}
              <BottomNav />
            </AuthProvider>
          </ToastProvider>
        </main>
      </body>
    </html>
  );
}
