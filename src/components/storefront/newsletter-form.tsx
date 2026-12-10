"use client";

import * as React from "react";
import { Button } from "@/components/ui";

export function NewsletterForm() {
  const [email, setEmail] = React.useState("");
  const [status, setStatus] = React.useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = React.useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error ?? "Please enter a valid email address.");
        return;
      }
      setStatus("done");
      setMessage(data.message ?? "Subscribed to Botanic Home seasonal care notes.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Unable to subscribe right now.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md space-y-2">
      <div className="flex gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          aria-label="Email address for newsletter"
          className="h-11 flex-1 rounded-md border border-[#E5E9E1] bg-white px-3.5 text-sm text-[#202820] placeholder:text-[#777F75] focus:border-[#356B45] focus:outline-none"
        />
        <Button type="submit" loading={status === "loading"} className="h-11">
          Subscribe
        </Button>
      </div>
      {message ? (
        <p
          className={`text-xs font-medium ${
            status === "error" ? "text-[#C83E3E]" : "text-[#2E7D4F]"
          }`}
        >
          {message}
        </p>
      ) : null}
    </form>
  );
}
