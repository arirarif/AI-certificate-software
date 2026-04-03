"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { ProfileForm } from "@/components/profile/ProfileForm";

interface ProfileData {
  name: string;
  email: string;
  mobileNumber?: string | null;
  designation?: string | null;
  bin?: string | null;
  identNo?: string | null;
  office?: { name: string } | null;
}

export default function ProfilePage() {
  const { session } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchProfile() {
    const token = localStorage.getItem("access_token");
    const res = await fetch("/api/v1/users/profile", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const json = await res.json();
      setProfile(json.data);
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground">
        Loading profile…
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">My Profile</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Update your personal information
        </p>
      </div>

      {/* Read-only info */}
      <div className="mb-6 p-4 rounded-lg border bg-muted/40 space-y-2 text-sm">
        <div className="flex gap-2">
          <span className="text-muted-foreground w-28 shrink-0">User ID</span>
          <span className="font-medium">{session?.userId}</span>
        </div>
        <div className="flex gap-2">
          <span className="text-muted-foreground w-28 shrink-0">Email</span>
          <span className="font-medium">{session?.email}</span>
        </div>
        <div className="flex gap-2">
          <span className="text-muted-foreground w-28 shrink-0">Role</span>
          <span className="font-medium">{session?.roleName}</span>
        </div>
        {profile?.office && (
          <div className="flex gap-2">
            <span className="text-muted-foreground w-28 shrink-0">Office</span>
            <span className="font-medium">{profile.office.name}</span>
          </div>
        )}
      </div>

      {profile && (
        <ProfileForm initialData={profile} onSuccess={fetchProfile} />
      )}
    </div>
  );
}
