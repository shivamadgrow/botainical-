import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className="space-y-1.5">
        {label ? (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-[#202820]"
          >
            {label}
          </label>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? "true" : undefined}
          className={cn(
            "flex h-10 w-full rounded-md border border-[#E5E9E1] bg-white px-3 py-2 text-sm text-[#202820]",
            "placeholder:text-[#777F75] focus:border-[#356B45] focus:outline-none focus:ring-2 focus:ring-[#356B45]/20",
            "disabled:cursor-not-allowed disabled:bg-[#F4F0E6]/60 disabled:opacity-70",
            error ? "border-[#C83E3E] focus:border-[#C83E3E] focus:ring-[#C83E3E]/20" : "",
            className
          )}
          {...props}
        />
        {error ? (
          <p className="text-xs font-medium text-[#C83E3E]">{error}</p>
        ) : hint ? (
          <p className="text-xs text-[#777F75]">{hint}</p>
        ) : null}
      </div>
    );
  }
);
Input.displayName = "Input";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className="space-y-1.5">
        {label ? (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-[#202820]"
          >
            {label}
          </label>
        ) : null}
        <textarea
          ref={ref}
          id={inputId}
          aria-invalid={error ? "true" : undefined}
          className={cn(
            "flex min-h-24 w-full rounded-md border border-[#E5E9E1] bg-white px-3 py-2 text-sm text-[#202820]",
            "placeholder:text-[#777F75] focus:border-[#356B45] focus:outline-none focus:ring-2 focus:ring-[#356B45]/20",
            error ? "border-[#C83E3E] focus:border-[#C83E3E] focus:ring-[#C83E3E]/20" : "",
            className
          )}
          {...props}
        />
        {error ? (
          <p className="text-xs font-medium text-[#C83E3E]">{error}</p>
        ) : hint ? (
          <p className="text-xs text-[#777F75]">{hint}</p>
        ) : null}
      </div>
    );
  }
);
Textarea.displayName = "Textarea";

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options?: Array<{ value: string; label: string }>;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, options, children, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className="space-y-1.5">
        {label ? (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-[#202820]"
          >
            {label}
          </label>
        ) : null}
        <select
          ref={ref}
          id={inputId}
          aria-invalid={error ? "true" : undefined}
          className={cn(
            "flex h-10 w-full rounded-md border border-[#E5E9E1] bg-white px-3 py-2 text-sm text-[#202820]",
            "focus:border-[#356B45] focus:outline-none focus:ring-2 focus:ring-[#356B45]/20",
            error ? "border-[#C83E3E]" : "",
            className
          )}
          {...props}
        >
          {options
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        {error ? (
          <p className="text-xs font-medium text-[#C83E3E]">{error}</p>
        ) : null}
      </div>
    );
  }
);
Select.displayName = "Select";
