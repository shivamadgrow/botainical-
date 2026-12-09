"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  variant?: "dialog" | "drawer";
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  className,
  variant = "dialog",
}: ModalProps) {
  React.useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#202820]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          variant === "drawer"
            ? "fixed inset-y-0 right-0 flex w-full max-w-sm flex-col bg-white shadow-xl"
            : "relative mx-4 w-full max-w-lg rounded-lg border border-[#E5E9E1] bg-white shadow-xl",
          className
        )}
      >
        <div className="flex items-start justify-between border-b border-[#E5E9E1] px-5 py-4">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#173D2B]">
              {title}
            </h2>
            {description ? (
              <p className="mt-0.5 text-xs text-[#777F75]">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1.5 text-[#777F75] hover:bg-[#EDF3E9] hover:text-[#202820] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
