"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/providers/AuthProvider";
import { Step1Applicant, type Step1Data } from "./steps/Step1Applicant";
import { Step2Product, type Step2Data } from "./steps/Step2Product";
import { Step3Documents } from "./steps/Step3Documents";
import { Step4Review } from "./steps/Step4Review";

type ApplicationData = Partial<Step1Data> & Partial<Step2Data>;

const STEPS = [
  "Submitter Info",
  "System Details",
  "Documents",
  "Review & Submit",
];

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}

async function apiPatch(id: string, data: ApplicationData): Promise<boolean> {
  const res = await fetch(`/api/v1/applications/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(data),
  });
  return res.ok;
}

export function ApplicationWizard() {
  const router = useRouter();
  const { session } = useAuth();
  const [step, setStep] = useState(1);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [accData, setAccData] = useState<ApplicationData>({});
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [profileData, setProfileData] = useState<{
    name?: string;
    mobileNumber?: string;
    designation?: string;
  }>({});

  // Fetch profile to pre-fill Step 1
  useEffect(() => {
    async function fetchProfile() {
      const res = await fetch("/api/v1/users/profile", {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        const { data } = await res.json();
        setProfileData({
          name: data.name,
          mobileNumber: data.mobileNumber ?? data.mobile_number,
          designation: data.designation,
        });
      }
    }
    fetchProfile();
  }, []);

  // Create draft on mount
  const createDraft = useCallback(async () => {
    const res = await fetch("/api/v1/applications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify({}),
    });
    if (res.ok) {
      const { data } = await res.json();
      setApplicationId(data.id);
    } else {
      toast.error("Failed to create draft application. Please refresh.");
    }
  }, []);

  useEffect(() => {
    if (session?.roleCode === "R005") {
      createDraft();
    }
  }, [session, createDraft]);

  // Save merged data, optionally advance step
  async function saveData(stepData: ApplicationData, advanceTo?: number) {
    if (!applicationId) {
      toast.error("Application not initialised yet. Please wait.");
      return;
    }
    setSaving(true);
    try {
      const merged = { ...accData, ...stepData };
      const ok = await apiPatch(applicationId, merged);
      if (ok) {
        setAccData(merged);
        if (advanceTo) {
          setStep(advanceTo);
        } else {
          toast.success("Draft saved");
        }
      } else {
        toast.error("Failed to save. Please try again.");
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit() {
    if (!applicationId) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/applications/${applicationId}/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const json = await res.json();
      if (res.ok) {
        toast.success("Application submitted successfully!");
        router.push("/dashboard/applications");
      } else {
        toast.error(json.message ?? "Failed to submit application.");
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl">
      {/* Step indicator */}
      <nav className="mb-8">
        <ol className="flex items-center gap-0">
          {STEPS.map((label, i) => {
            const num = i + 1;
            const active = num === step;
            const done = num < step;
            return (
              <li key={label} className="flex items-center flex-1 last:flex-none">
                <div className="flex flex-col items-center gap-1">
                  <div
                    className={[
                      "size-8 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-colors",
                      done
                        ? "bg-primary border-primary text-primary-foreground"
                        : active
                        ? "border-primary text-primary bg-transparent"
                        : "border-border text-muted-foreground bg-transparent",
                    ].join(" ")}
                  >
                    {done ? "✓" : num}
                  </div>
                  <span
                    className={[
                      "text-xs whitespace-nowrap",
                      active ? "text-primary font-medium" : "text-muted-foreground",
                    ].join(" ")}
                  >
                    {label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={[
                      "h-0.5 flex-1 mx-2 mb-4 transition-colors",
                      done ? "bg-primary" : "bg-border",
                    ].join(" ")}
                  />
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Step content */}
      <div className="rounded-lg border bg-card p-6">
        {step === 1 && (
          <Step1Applicant
            initialData={accData}
            profileData={profileData}
            onNext={(data) => saveData(data, 2)}
            onSaveDraft={(data) => saveData(data)}
            saving={saving}
          />
        )}
        {step === 2 && (
          <Step2Product
            initialData={accData}
            onNext={(data) => saveData(data, 3)}
            onBack={() => setStep(1)}
            onSaveDraft={(data) => saveData(data)}
            saving={saving}
          />
        )}
        {step === 3 && (
          <Step3Documents
            applicationId={applicationId ?? ""}
            onNext={() => setStep(4)}
            onBack={() => setStep(2)}
            onSaveDraft={() => toast.success("Draft saved")}
            saving={saving}
          />
        )}
        {step === 4 && (
          <Step4Review
            step1={accData}
            step2={accData}
            onBack={() => setStep(3)}
            onSubmit={handleSubmit}
            submitting={submitting}
          />
        )}
      </div>
    </div>
  );
}
