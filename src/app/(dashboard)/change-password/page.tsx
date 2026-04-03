"use client";

import { ChangePasswordForm } from "@/components/profile/ChangePasswordForm";

export default function ChangePasswordPage() {
  return (
    <div className="p-6 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Change Password</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Verify your identity, confirm via OTP, then set a new password
        </p>
      </div>
      <ChangePasswordForm />
    </div>
  );
}
