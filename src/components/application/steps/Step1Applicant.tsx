"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const schema = z.object({
  applicantType: z.string().min(1, "Applicant type is required"),
  contactPersonName: z.string().min(2, "Name is required"),
  designation: z.string().optional(),
  companyName: z.string().optional(),
  firmCompanyPersonAddress: z.string().min(5, "Address is required"),
  bin: z.string().optional(),
  identNo: z.string().optional(),
  mobile: z.string().min(7, "Mobile is required"),
  telephone: z.string().optional(),
  faxNo: z.string().optional(),
});

export type Step1Data = z.infer<typeof schema>;

interface Props {
  initialData?: Partial<Step1Data>;
  profileData?: { name?: string; mobileNumber?: string; designation?: string };
  onNext: (data: Step1Data) => void;
  onSaveDraft: (data: Step1Data) => void;
  saving: boolean;
}

export function Step1Applicant({ initialData, profileData, onNext, onSaveDraft, saving }: Props) {
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<Step1Data>({
    resolver: zodResolver(schema),
    defaultValues: {
      applicantType: initialData?.applicantType ?? "",
      contactPersonName: initialData?.contactPersonName ?? profileData?.name ?? "",
      designation: initialData?.designation ?? profileData?.designation ?? "",
      companyName: initialData?.companyName ?? "",
      firmCompanyPersonAddress: initialData?.firmCompanyPersonAddress ?? "",
      bin: initialData?.bin ?? "",
      identNo: initialData?.identNo ?? "",
      mobile: initialData?.mobile ?? profileData?.mobileNumber ?? "",
      telephone: initialData?.telephone ?? "",
      faxNo: initialData?.faxNo ?? "",
    },
  });

  useEffect(() => {
    if (!initialData?.contactPersonName && profileData?.name) {
      setValue("contactPersonName", profileData.name);
    }
    if (!initialData?.designation && profileData?.designation) {
      setValue("designation", profileData.designation);
    }
    if (!initialData?.mobile && profileData?.mobileNumber) {
      setValue("mobile", profileData.mobileNumber);
    }
  }, [profileData, initialData, setValue]);

  const field = (id: keyof Step1Data, label: string, required = false, placeholder = "") => (
    <div className="space-y-1">
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </Label>
      <Input id={id} placeholder={placeholder} {...register(id)} />
      {errors[id] && (
        <p className="text-sm text-destructive">{errors[id]?.message as string}</p>
      )}
    </div>
  );

  return (
    <form className="space-y-5">
      <div className="space-y-1">
        <Label htmlFor="applicantType">
          Applicant Type <span className="text-destructive">*</span>
        </Label>
        <select
          id="applicantType"
          {...register("applicantType")}
          className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <option value="">Select type…</option>
          <option value="Individual">Individual Researcher</option>
          <option value="Company">Company / Corporation</option>
          <option value="Government">Government Agency</option>
          <option value="NGO">Research Institution / NGO</option>
        </select>
        {errors.applicantType && (
          <p className="text-sm text-destructive">{errors.applicantType.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {field("contactPersonName", "Primary Contact Name", true, "Full name")}
        {field("designation", "Designation", false, "Job title / role")}
      </div>

      {field("companyName", "Organisation / Institution Name", false, "As per registration certificate")}
      {field("firmCompanyPersonAddress", "Registered Address", true, "Full address")}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {field("bin", "Organisation ID (OID)", false)}
        {field("identNo", "Identification No.", false, "Passport / National ID")}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {field("mobile", "Mobile", true, "+1…")}
        {field("telephone", "Telephone", false)}
        {field("faxNo", "Fax No.", false)}
      </div>

      <div className="flex justify-between pt-2">
        <Button
          type="button"
          variant="outline"
          disabled={saving}
          onClick={handleSubmit(onSaveDraft)}
        >
          Save as Draft
        </Button>
        <Button
          type="button"
          disabled={saving}
          onClick={handleSubmit(onNext)}
        >
          Next: System Details →
        </Button>
      </div>
    </form>
  );
}
