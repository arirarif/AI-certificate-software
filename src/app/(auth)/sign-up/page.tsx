"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const SignUpSchema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Enter a valid email address"),
    mobile_number: z.string().optional(),
    password: z
      .string()
      .min(8, "At least 8 characters")
      .regex(/[A-Z]/, "Must contain uppercase")
      .regex(/[a-z]/, "Must contain lowercase")
      .regex(/[0-9]/, "Must contain a number")
      .regex(/[@$!%*?&#^]/, "Must contain a special character (@$!%*?&#^)"),
    confirm_password: z.string(),
  })
  .refine((d) => d.password === d.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

type SignUpData = z.infer<typeof SignUpSchema>;

export default function SignUpPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState({ pw: false, confirm: false });

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<SignUpData>({ resolver: zodResolver(SignUpSchema) });

  async function onSubmit(data: SignUpData) {
    setLoading(true);
    try {
      // Step 1: check email uniqueness
      const checkRes = await fetch("/api/v1/registration/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.email }),
      });
      const checkJson = await checkRes.json();
      if (!checkRes.ok) {
        setError("email", { message: checkJson.message ?? "Email already registered" });
        return;
      }

      // Step 2: send OTP
      const otpRes = await fetch("/api/v1/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.email, type: "registration" }),
      });
      const otpJson = await otpRes.json();
      if (!otpRes.ok) {
        toast.error(otpJson.message ?? "Failed to send OTP");
        return;
      }

      // Store form data in sessionStorage for the verify step
      sessionStorage.setItem(
        "signup_pending",
        JSON.stringify({
          otpId: otpJson.data.otpId,
          name: data.name,
          email: data.email,
          password: data.password,
          mobile_number: data.mobile_number ?? "",
        })
      );

      router.push("/sign-up/verify");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight">Create an account</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Register to submit an AI safety certification request
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1">
          <Label htmlFor="name">Full Name</Label>
          <Input id="name" placeholder="John Doe" {...register("name")} />
          {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
        </div>

        <div className="space-y-1">
          <Label htmlFor="email">Email Address</Label>
          <Input id="email" type="email" placeholder="you@example.com" {...register("email")} />
          {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
        </div>

        <div className="space-y-1">
          <Label htmlFor="mobile_number">Mobile Number <span className="text-muted-foreground">(optional)</span></Label>
          <Input id="mobile_number" placeholder="01XXXXXXXXX" {...register("mobile_number")} />
        </div>

        <div className="space-y-1">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPw.pw ? "text" : "password"}
              autoComplete="new-password"
              {...register("password")}
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              onClick={() => setShowPw((s) => ({ ...s, pw: !s.pw }))}
            >
              {showPw.pw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
        </div>

        <div className="space-y-1">
          <Label htmlFor="confirm_password">Confirm Password</Label>
          <div className="relative">
            <Input
              id="confirm_password"
              type={showPw.confirm ? "text" : "password"}
              autoComplete="new-password"
              {...register("confirm_password")}
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              onClick={() => setShowPw((s) => ({ ...s, confirm: !s.confirm }))}
            >
              {showPw.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.confirm_password && (
            <p className="text-sm text-destructive">{errors.confirm_password.message}</p>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          Password must be at least 8 chars with uppercase, lowercase, number, and special character.
        </p>

        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Sending OTP…" : "Continue"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
