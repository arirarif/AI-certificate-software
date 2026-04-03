"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { OtpInput } from "@/components/auth/OtpInput";

interface PendingSignUp {
  otpId: string;
  name: string;
  email: string;
  password: string;
  mobile_number: string;
}

const OTP_TTL = 10 * 60; // 10 minutes in seconds

export default function SignUpVerifyPage() {
  const router = useRouter();
  const [pending, setPending] = useState<PendingSignUp | null>(null);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(OTP_TTL);

  useEffect(() => {
    const raw = sessionStorage.getItem("signup_pending");
    if (!raw) {
      router.replace("/sign-up");
      return;
    }
    setPending(JSON.parse(raw) as PendingSignUp);
  }, [router]);

  // Countdown timer
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [secondsLeft]);

  const formatTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const handleVerify = useCallback(async () => {
    if (!pending) return;
    if (otp.length !== 6) {
      setError("Please enter the 6-digit code");
      return;
    }
    setError("");
    setLoading(true);

    try {
      // Step 1: verify OTP
      const verifyRes = await fetch("/api/v1/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otpId: pending.otpId, otp }),
      });
      const verifyJson = await verifyRes.json();
      if (!verifyRes.ok) {
        setError(verifyJson.message ?? "Invalid OTP");
        return;
      }

      // Step 2: create account
      const regRes = await fetch("/api/v1/registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: pending.name,
          email: pending.email,
          password: pending.password,
          otp_id: pending.otpId,
          mobile_number: pending.mobile_number,
        }),
      });
      const regJson = await regRes.json();
      if (!regRes.ok) {
        setError(regJson.message ?? "Registration failed");
        return;
      }

      sessionStorage.removeItem("signup_pending");
      const userId: string = regJson.data?.user_id ?? "";
      toast.success(
        userId
          ? `Account created! Your User ID is: ${userId}`
          : "Account created! You can now sign in."
      );
      router.replace("/sign-in");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [pending, otp, router]);

  async function handleResend() {
    if (!pending) return;
    setResending(true);
    try {
      const res = await fetch("/api/v1/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: pending.email, type: "registration" }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.message ?? "Failed to resend OTP");
        return;
      }
      // Update stored otpId
      const updated = { ...pending, otpId: json.data.otpId };
      setPending(updated);
      sessionStorage.setItem("signup_pending", JSON.stringify(updated));
      setOtp("");
      setSecondsLeft(OTP_TTL);
      setError("");
      toast.success("A new OTP has been sent to your email");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setResending(false);
    }
  }

  if (!pending) return null;

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight">Verify your email</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We sent a 6-digit code to{" "}
          <span className="font-medium text-foreground">{pending.email}</span>
        </p>
      </div>

      <div className="flex flex-col items-center gap-4">
        <OtpInput
          value={otp}
          onChange={(v) => { setOtp(v); setError(""); }}
          disabled={loading}
        />

        {error && <p className="text-sm text-destructive">{error}</p>}

        <div className="text-sm text-muted-foreground">
          {secondsLeft > 0 ? (
            <span>Code expires in <span className="font-mono font-semibold">{formatTime(secondsLeft)}</span></span>
          ) : (
            <span className="text-destructive">Code expired — please resend</span>
          )}
        </div>
      </div>

      <Button
        className="w-full"
        onClick={handleVerify}
        disabled={loading || otp.length !== 6 || secondsLeft <= 0}
      >
        {loading ? "Verifying…" : "Verify & Create Account"}
      </Button>

      <div className="text-center text-sm text-muted-foreground">
        Didn&apos;t receive the code?{" "}
        <button
          type="button"
          onClick={handleResend}
          disabled={resending || secondsLeft > OTP_TTL - 30}
          className="font-medium text-primary hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {resending ? "Sending…" : "Resend"}
        </button>
      </div>

      <div className="text-center">
        <button
          type="button"
          onClick={() => router.back()}
          className="text-sm text-muted-foreground hover:underline"
        >
          ← Go back and change email
        </button>
      </div>
    </div>
  );
}
