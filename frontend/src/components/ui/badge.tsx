import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
    "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2",
    {
        variants: {
            variant: {
                default: "bg-[#3B82F6] text-white hover:bg-[#3B82F6]/80",
                secondary: "bg-gray-800 text-gray-100 hover:bg-gray-800/80",
                destructive: "bg-[#EF4444] text-white hover:bg-[#EF4444]/80",
                outline: "text-foreground",
                success: "bg-[#22C55E]/20 text-[#22C55E] border border-[#22C55E]/50",
                warning: "bg-[#F59E0B]/20 text-[#F59E0B] border border-[#F59E0B]/50",
                danger: "bg-[#EF4444]/20 text-[#EF4444] border border-[#EF4444]/50",
            },
        },
        defaultVariants: {
            variant: "default",
        },
    }
)

export interface BadgeProps
    extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> { }

function Badge({ className, variant, ...props }: BadgeProps) {
    return (
        <div className={cn(badgeVariants({ variant }), className)} {...props} />
    )
}

export { Badge, badgeVariants }
