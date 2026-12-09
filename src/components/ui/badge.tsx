import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "default"
  | "sage"
  | "forest"
  | "accent"
  | "success"
  | "danger"
  | "outline";

const badgeVariants: Record<BadgeVariant, string> = {
  default: "bg-[#F4F0E6] text-[#202820] border border-[#E5E9E1]",
  sage: "bg-[#EDF3E9] text-[#173D2B] border border-[#D4E2CC]",
  forest: "bg-[#173D2B] text-white border border-[#173D2B]",
  accent: "bg-[#FDF1E6] text-[#9A5316] border border-[#F5D2B2]",
  success: "bg-[#EAF5EE] text-[#2E7D4F] border border-[#C3E3CF]",
  danger: "bg-[#FCECEC] text-[#C83E3E] border border-[#F3C5C5]",
  outline: "bg-white text-[#202820] border border-[#E5E9E1]",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-medium tracking-tight",
        badgeVariants[variant],
        className
      )}
      {...props}
    />
  );
}
