import * as React from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "accent"
  | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#17210F] text-white hover:bg-[#2E3B25] focus-visible:ring-[#3F7D1F] shadow-xs",
  secondary:
    "bg-[#3F7D1F] text-white hover:bg-[#336718] focus-visible:ring-[#3F7D1F]",
  outline:
    "border border-[#BBC9AE] bg-white/80 text-[#17210F] hover:bg-[#EEF4E8] focus-visible:ring-[#3F7D1F]",
  ghost:
    "bg-transparent text-[#17210F] hover:bg-[#EEF4E8] focus-visible:ring-[#3F7D1F]",
  accent:
    "bg-[#D6F0BF] text-[#17210F] font-semibold hover:bg-[#C6E8A8] focus-visible:ring-[#4C8F1F]",
  danger:
    "bg-[#C83E3E] text-white hover:bg-[#AD3232] focus-visible:ring-[#C83E3E]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-sm rounded-[20px]",
  md: "h-11 px-6 text-sm rounded-[22px]",
  lg: "h-[52px] px-8 text-base rounded-[28px]",
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-semibold transition-colors cursor-pointer",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
          "disabled:pointer-events-none disabled:opacity-55",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {loading ? (
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        ) : null}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
