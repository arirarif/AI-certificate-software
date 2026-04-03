"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff } from "lucide-react";

// Step 1: verify current password
const Step1Schema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
});

// Step 2: enter OTP
const Step2Schema = z.object({
  otp: z.string().length(6, "OTP must be 6 digits"),
});

// Step 3: set new password
const Step3Schema = z
  .object({
    newPassword: z
      .string()
      .min(8, "At least 8 characters")
      .regex(/[A-Z]/, "Must contain uppercase")
      .regex(/[a-z]/, "Must contain lowercase")
      .regex(/[0-9]/, "Must contain number")
      .regex(/[@$!%*?&#^]/, "Must contain special character"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type Step1Data = z.infer<typeof Step1Schema>;
type Step2Data = z.infer<typeof Step2Schema>;
type Step3Data = z.infer<typeof Step3Schema>;

export function ChangePasswordForm() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [otpId, setOtpId] = useState<string>("");
  const [showPw, setShowPw] = useState({ current: false, new: false, confirm: false });
  const [loading, setLoading] = useState(false);

  const token = () => localStorage.getItem("access_token");

  // ---- Step 1 ----
  const step1 = useForm<Step1Data>({ resolver: zodResolver(Step1Schema) });

  async function handleStep1(data: Step1Data) {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/users/verify-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ password: data.currentPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        step1.setError("currentPassword", { message: json.message ?? "Incorrect password" });
        return;
      }
      // Send OTP
      const otpRes = await fetch("/api/v1/users/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ type: "change_password" }),
      });
      const otpJson = await otpRes.json();
      if (!otpRes.ok) {
        toast.error(otpJson.message ?? "Failed to send OTP");
        return;
      }
      setOtpId(otpJson.data.otpId);
      toast.success("OTP sent to your registered email");
      setStep(2);
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // ---- Step 2 ----
  const step2 = useForm<Step2Data>({ resolver: zodResolver(Step2Schema) });

  async function handleStep2(data: Step2Data) {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otpId, otp: data.otp }),
      });
      const json = await res.json();
      if (!res.ok) {
        step2.setError("otp", { message: json.message ?? "Invalid OTP" });
        return;
      }
      setStep(3);
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // ---- Step 3 ----
  const step3 = useForm<Step3Data>({ resolver: zodResolver(Step3Schema) });

  async function handleStep3(data: Step3Data) {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/users/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ otpId, newPassword: data.newPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.message ?? "Failed to change password");
        return;
      }
      toast.success("Password changed successfully");
      setStep(1);
      step1.reset();
      step3.reset();
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md space-y-6">
      {/* Step indicators */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        {(["Verify Identity", "Enter OTP", "New Password"] as const).map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            {i > 0 && <span className="text-muted-foreground/40">›</span>}
            <span className={step === i + 1 ? "font-semibold text-foreground" : ""}>{label}</span>
          </div>
        ))}
      </div>

      {/* Step 1: current password */}
      {step === 1 && (
        <form onSubmit={step1.handleSubmit(handleStep1)} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="currentPassword">Current Password</Label>
            <div className="relative">
              <Input
                id="currentPassword"
                type={showPw.current ? "text" : "password"}
                {...step1.register("currentPassword")}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                onClick={() => setShowPw((s) => ({ ...s, current: !s.current }))}
              >
                {showPw.current ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {step1.formState.errors.currentPassword && (
              <p className="text-sm text-destructive">
                {step1.formState.errors.currentPassword.message}
              </p>
            )}
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? "Verifying…" : "Continue"}
          </Button>
        </form>
      )}

      {/* Step 2: OTP */}
      {step === 2 && (
        <form onSubmit={step2.handleSubmit(handleStep2)} className="space-y-4">
          <p className="text-sm text-muted-foreground">
            A 6-digit OTP has been sent to your registered email address.
          </p>
          <div className="space-y-1">
            <Label htmlFor="otp">OTP Code</Label>
            <Input
              id="otp"
              inputMode="numeric"
              maxLength={6}
              placeholder="------"
              className="tracking-widest text-center text-lg"
              {...step2.register("otp")}
            />
            {step2.formState.errors.otp && (
              <p className="text-sm text-destructive">{step2.formState.errors.otp.message}</p>
            )}
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setStep(1)} disabled={loading}>
              Back
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Verifying…" : "Verify OTP"}
            </Button>
          </div>
        </form>
      )}

      {/* Step 3: new password */}
      {step === 3 && (
        <form onSubmit={step3.handleSubmit(handleStep3)} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="newPassword">New Password</Label>
            <div className="relative">
              <Input
                id="newPassword"
                type={showPw.new ? "text" : "password"}
                {...step3.register("newPassword")}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                onClick={() => setShowPw((s) => ({ ...s, new: !s.new }))}
              >
                {showPw.new ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {step3.formState.errors.newPassword && (
              <p className="text-sm text-destructive">
                {step3.formState.errors.newPassword.message}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <Label htmlFor="confirmPassword">Confirm New Password</Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showPw.confirm ? "text" : "password"}
                {...step3.register("confirmPassword")}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                onClick={() => setShowPw((s) => ({ ...s, confirm: !s.confirm }))}
              >
                {showPw.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {step3.formState.errors.confirmPassword && (
              <p className="text-sm text-destructive">
                {step3.formState.errors.confirmPassword.message}
              </p>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            Min 8 chars, uppercase, lowercase, number, and a special character (@$!%*?&#^)
          </p>

          <Button type="submit" disabled={loading}>
            {loading ? "Changing…" : "Change Password"}
          </Button>
        </form>
      )}
    </div>
  );
}
