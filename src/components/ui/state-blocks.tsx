import * as React from "react";
import { AlertCircle, Leaf } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed border-[#E5E9E1] bg-[#EDF3E9]/45 px-6 py-12 text-center",
        className
      )}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-[#EDF3E9] text-[#173D2B]">
        <Leaf className="h-5 w-5" />
      </div>
      <h3 className="font-serif text-lg font-semibold text-[#202820]">
        {title}
      </h3>
      <p className="mt-1 max-w-md text-sm text-[#777F75]">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  retry,
}: {
  title?: string;
  message: string;
  retry?: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-lg border border-[#F3C5C5] bg-[#FCECEC] p-5 text-[#202820]"
    >
      <div className="flex items-center gap-2 text-[#C83E3E]">
        <AlertCircle className="h-5 w-5" />
        <h3 className="font-semibold text-sm">{title}</h3>
      </div>
      <p className="text-sm text-[#202820]/85">{message}</p>
      {retry ? <div>{retry}</div> : null}
    </div>
  );
}

export function LoadingSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-[#E5E9E1]/60",
        className
      )}
    />
  );
}
