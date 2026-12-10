"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { loginSchema } from "@/lib/validators/auth";
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from "@/components/ui";

type LoginValues = z.infer<typeof loginSchema>;

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "";
  const [serverError, setServerError] = React.useState("");

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: LoginValues) {
    setServerError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json();
    if (!res.ok) {
      setServerError(data.error ?? "Unable to sign in.");
      return;
    }

    const role = data.user?.roleCode;
    if (redirect && redirect.startsWith("/")) {
      router.push(redirect);
    } else if (role === "ADMIN" || role === "SUPER_ADMIN") {
      router.push("/admin");
    } else if (role === "PARTNER") {
      router.push("/partner/dashboard");
    } else {
      router.push("/account");
    }
    router.refresh();
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-2xl text-[#173D2B]">
            Sign In to Botanic Home
          </CardTitle>
          <p className="mt-1 text-xs text-[#777F75]">
            Customers, Partner Nurseries, and Operations Admins
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              placeholder="you@example.com"
              error={errors.email?.message}
              {...register("email")}
            />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              error={errors.password?.message}
              {...register("password")}
            />
            {serverError ? (
              <p className="rounded-md bg-[#FCECEC] px-3 py-2 text-xs font-medium text-[#C83E3E]">
                {serverError}
              </p>
            ) : null}
            <Button type="submit" loading={isSubmitting} className="w-full">
              Sign In
            </Button>
          </form>

          <p className="text-center text-xs text-[#777F75]">
            New to Botanic Home?{" "}
            <Link
              href="/register"
              className="font-semibold text-[#173D2B] hover:underline"
            >
              Create a customer account
            </Link>
          </p>

          {process.env.NODE_ENV !== "production" ? (
            <div className="rounded-md border border-[#E5E9E1] bg-[#EDF3E9]/55 p-3 text-xs text-[#202820]">
              <p className="font-semibold text-[#173D2B]">
                Demo Accounts (Development Seed Only):
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setValue("email", "ananya.demo@example.com");
                    setValue("password", "Demo@1234");
                  }}
                  className="rounded border border-[#E5E9E1] bg-white px-2 py-1 hover:bg-[#F4F0E6] cursor-pointer"
                >
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setValue("email", "greenleaf.nursery@demo.in");
                    setValue("password", "Demo@1234");
                  }}
                  className="rounded border border-[#E5E9E1] bg-white px-2 py-1 hover:bg-[#F4F0E6] cursor-pointer"
                >
                  Partner (Gurugram)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setValue("email", "admin@vanaurancr.in");
                    setValue("password", "Admin@Demo123!");
                  }}
                  className="rounded border border-[#E5E9E1] bg-white px-2 py-1 hover:bg-[#F4F0E6] cursor-pointer"
                >
                  Super Admin
                </button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={<div className="p-12 text-center text-sm text-[#777F75]">Loading sign-in...</div>}>
      <LoginFormInner />
    </React.Suspense>
  );
}
