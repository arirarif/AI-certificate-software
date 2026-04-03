"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const Schema = z.object({
  email: z.string().email("Enter a valid email address"),
});
type FormData = z.infer<typeof Schema>;

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(Schema) });

  async function onSubmit(data: FormData) {
    setLoading(true);
    try {
      // Step 1: confirm account exists
      const checkRes = await fetch("/api/v1/registration/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.email, expect_exists: true }),
      });
      const checkJson = await checkRes.json();
      if (!checkRes.ok) {
        setError("email", {
          message: checkJson.message ?? "No account found with this email",
        });
        return;
      }

      // Step 2: send OTP
      const otpRes = await fetch("/api/v1/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.email, type: "password_reset" }),
      });
      const otpJson = await otpRes.json();
      if (!otpRes.ok) {
        toast.error(otpJson.message ?? "Failed to send OTP");
        return;
      }

      sessionStorage.setItem(
        "fp_pending",
        JSON.stringify({ otpId: otpJson.data.otpId, email: data.email })
      );

      router.push("/new-password");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight">Forgot your password?</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter your registered email and we&apos;ll send you a verification code.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1">
          <Label htmlFor="email">Email Address</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            {...register("email")}
          />
          {errors.email && (
            <p className="text-sm text-destructive">{errors.email.message}</p>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Sending OTP…" : "Send Verification Code"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Remembered your password?{" "}
        <Link href="/sign-in" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
