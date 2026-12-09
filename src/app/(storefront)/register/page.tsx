"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { registerSchema } from "@/lib/validators/auth";
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from "@/components/ui";

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = React.useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  async function onSubmit(values: RegisterValues) {
    setServerError("");
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json();
    if (!res.ok) {
      setServerError(data.error ?? "Unable to create account.");
      return;
    }
    router.push("/account");
    router.refresh();
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-2xl text-[#173D2B]">
            Create Customer Account
          </CardTitle>
          <p className="mt-1 text-xs text-[#777F75]">
            Save Delhi NCR delivery addresses, wishlist plants, and track orders.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Full Name"
              placeholder="Ananya Verma"
              error={errors.fullName?.message}
              {...register("fullName")}
            />
            <Input
              label="Email Address"
              type="email"
              placeholder="ananya@example.com"
              error={errors.email?.message}
              {...register("email")}
            />
            <Input
              label="Mobile Number"
              placeholder="9811112233"
              error={errors.phone?.message}
              {...register("phone")}
            />
            <Input
              label="Delhi NCR Pincode (Optional)"
              placeholder="110017"
              maxLength={6}
              error={errors.preferredPincode?.message}
              {...register("preferredPincode")}
            />
            <Input
              label="Password"
              type="password"
              placeholder="Minimum 8 characters"
              error={errors.password?.message}
              {...register("password")}
            />
            {serverError ? (
              <p className="rounded-md bg-[#FCECEC] px-3 py-2 text-xs font-medium text-[#C83E3E]">
                {serverError}
              </p>
            ) : null}
            <Button type="submit" loading={isSubmitting} className="w-full">
              Create Account
            </Button>
          </form>
          <p className="text-center text-xs text-[#777F75]">
            Already registered?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#173D2B] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
