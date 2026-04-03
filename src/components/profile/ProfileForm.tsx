"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const ProfileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  mobile_number: z.string().optional(),
  designation: z.string().optional(),
});

type ProfileFormData = z.infer<typeof ProfileSchema>;

interface ProfileFormProps {
  initialData: {
    name: string;
    mobileNumber?: string | null;
    designation?: string | null;
  };
  onSuccess?: () => void;
}

export function ProfileForm({ initialData, onSuccess }: ProfileFormProps) {
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(ProfileSchema),
    defaultValues: {
      name: initialData.name,
      mobile_number: initialData.mobileNumber ?? "",
      designation: initialData.designation ?? "",
    },
  });

  async function onSubmit(data: ProfileFormData) {
    setLoading(true);
    try {
      const token = localStorage.getItem("access_token");
      const res = await fetch("/api/v1/users/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.message ?? "Failed to update profile");
        return;
      }
      toast.success("Profile updated successfully");
      onSuccess?.();
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-md">
      <div className="space-y-1">
        <Label htmlFor="name">Full Name</Label>
        <Input id="name" {...register("name")} />
        {errors.name && (
          <p className="text-sm text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-1">
        <Label htmlFor="mobile_number">Mobile Number</Label>
        <Input id="mobile_number" {...register("mobile_number")} placeholder="01XXXXXXXXX" />
        {errors.mobile_number && (
          <p className="text-sm text-destructive">{errors.mobile_number.message}</p>
        )}
      </div>

      <div className="space-y-1">
        <Label htmlFor="designation">Designation</Label>
        <Input id="designation" {...register("designation")} placeholder="e.g. Senior Manager" />
        {errors.designation && (
          <p className="text-sm text-destructive">{errors.designation.message}</p>
        )}
      </div>

      <Button type="submit" disabled={loading}>
        {loading ? "Saving…" : "Save Changes"}
      </Button>
    </form>
  );
}
