import Link from "next/link";
import { Leaf } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-[#EDF3E9] text-[#173D2B]">
        <Leaf className="h-7 w-7" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-widest text-[#356B45]">
        404 — Page Not Found
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-[#173D2B] sm:text-4xl">
        This garden path doesn&apos;t exist
      </h1>
      <p className="mt-2 max-w-md text-sm text-[#777F75]">
        The plant or page you&apos;re looking for may have moved or been
        unpublished. Explore our active Delhi NCR catalogue instead.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-md bg-[#173D2B] px-5 text-sm font-medium text-white hover:bg-[#356B45]"
        >
          Back to Home
        </Link>
        <Link
          href="/plants"
          className="inline-flex h-10 items-center rounded-md border border-[#E5E9E1] px-5 text-sm font-medium text-[#173D2B] hover:bg-[#EDF3E9]"
        >
          Browse Plants
        </Link>
      </div>
    </div>
  );
}
