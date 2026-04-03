"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OtpInput } from "@/components/auth/OtpInput";

interface FpPending {
  otpId: string;
  email: string;
}

const Schema = z
  .object({
    new_password: z
      .string()
      .min(8, "At least 8 characters")
      .regex(/[A-Z]/, "Must contain uppercase")
      .regex(/[a-z]/, "Must contain lowercase")
      .regex(/[0-9]/, "Must contain a number")
      .regex(/[@$!%*?&#^]/, "Must contain a special character (@$!%*?&#^)"),
    confirm_password: z.string(),
  })
  .refine((d) => d.new_password === d.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

type FormData = z.infer<typeof Schema>;

export default function NewPasswordPage() {
  const router = useRouter();
  const [pending, setPending] = useState<FpPending | null>(null);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState({ pw: false, confirm: false });

  useEffect(() => {
    const raw = sessionStorage.getItem("fp_pending");
    if (!raw) {
      router.replace("/forgot-password");
      return;
    }
    setPending(JSON.parse(raw) as FpPending);
  }, [router]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(Schema) });

  async function handleVerifyOtp() {
    if (!pending || otp.length !== 6) {
      setOtpError("Please enter the 6-digit code");
      return;
    }
    setVerifying(true);
    setOtpError("");
    try {
      const res = await fetch("/api/v1/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otpId: pending.otpId, otp }),
      });
      const json = await res.json();
      if (!res.ok) {
        setOtpError(json.message ?? "Invalid code");
        return;
      }
      setOtpVerified(true);
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setVerifying(false);
    }
  }

  async function onSubmit(data: FormData) {
    if (!pending) return;
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/set-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: pending.email,
          otp_id: pending.otpId,
          new_password: data.new_password,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.message ?? "Failed to set password");
        return;
      }
      sessionStorage.removeItem("fp_pending");
      toast.success("Password updated! Please sign in.");
      router.replace("/sign-in");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!pending) return null;

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight">Set new password</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Code sent to <span className="font-medium text-foreground">{pending.email}</span>
        </p>
      </div>

      {/* Step 1: OTP */}
      {!otpVerified && (
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-3">
            <Label>Enter the 6-digit code</Label>
            <OtpInput value={otp} onChange={(v) => { setOtp(v); setOtpError(""); }} disabled={verifying} />
            {otpError && <p className="text-sm text-destructive">{otpError}</p>}
          </div>
          <Button
            className="w-full"
            onClick={handleVerifyOtp}
            disabled={verifying || otp.length !== 6}
          >
            {verifying ? "Verifying…" : "Verify Code"}
          </Button>
        </div>
      )}

      {/* Step 2: new password */}
      {otpVerified && (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="new_password">New Password</Label>
            <div className="relative">
              <Input
                id="new_password"
                type={showPw.pw ? "text" : "password"}
                autoComplete="new-password"
                {...register("new_password")}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                onClick={() => setShowPw((s) => ({ ...s, pw: !s.pw }))}
              >
                {showPw.pw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.new_password && (
              <p className="text-sm text-destructive">{errors.new_password.message}</p>
            )}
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
            Min 8 chars with uppercase, lowercase, number and special character.
          </p>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Updating…" : "Update Password"}
          </Button>
        </form>
      )}
    </div>
  );
}
