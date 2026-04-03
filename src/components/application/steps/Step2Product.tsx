"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const schema = z.object({
  productName: z.string().min(2, "Product name is required"),
  productBrandModelNo: z.string().optional(),
  productCountryOfOrigin: z.string().optional(),
  productArtPartNo: z.string().optional(),
  productManufacturer: z.string().optional(),
  productUsage: z.string().optional(),
  productForm: z.string().optional(),
  productComposition: z.string().optional(),
  productTechnicalCharacteristics: z.string().optional(),
  productPackagingDetails: z.string().optional(),
  hsCodeProposedByApplicant: z.string().optional(),
  customsStation: z.string().optional(),
  importExport: z.string().optional(),
  category: z.string().optional(),
});

export type Step2Data = z.infer<typeof schema>;

interface Props {
  initialData?: Partial<Step2Data>;
  onNext: (data: Step2Data) => void;
  onBack: () => void;
  onSaveDraft: (data: Step2Data) => void;
  saving: boolean;
}

export function Step2Product({ initialData, onNext, onBack, onSaveDraft, saving }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Step2Data>({
    resolver: zodResolver(schema),
    defaultValues: {
      productName: initialData?.productName ?? "",
      productBrandModelNo: initialData?.productBrandModelNo ?? "",
      productCountryOfOrigin: initialData?.productCountryOfOrigin ?? "",
      productArtPartNo: initialData?.productArtPartNo ?? "",
      productManufacturer: initialData?.productManufacturer ?? "",
      productUsage: initialData?.productUsage ?? "",
      productForm: initialData?.productForm ?? "",
      productComposition: initialData?.productComposition ?? "",
      productTechnicalCharacteristics: initialData?.productTechnicalCharacteristics ?? "",
      productPackagingDetails: initialData?.productPackagingDetails ?? "",
      hsCodeProposedByApplicant: initialData?.hsCodeProposedByApplicant ?? "",
      customsStation: initialData?.customsStation ?? "",
      importExport: initialData?.importExport ?? "",
      category: initialData?.category ?? "General",
    },
  });

  return (
    <form className="space-y-5">
      {/* Product Identity */}
      <div className="space-y-1">
        <Label htmlFor="productName">
          AI System / Model Name <span className="text-destructive">*</span>
        </Label>
        <Input id="productName" placeholder="Name of the AI system or model" {...register("productName")} />
        {errors.productName && (
          <p className="text-sm text-destructive">{errors.productName.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor="productBrandModelNo">Version / Build No.</Label>
          <Input id="productBrandModelNo" {...register("productBrandModelNo")} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="productArtPartNo">Model ID / Repository</Label>
          <Input id="productArtPartNo" {...register("productArtPartNo")} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor="productCountryOfOrigin">Country of Development</Label>
          <Input id="productCountryOfOrigin" placeholder="e.g. United States" {...register("productCountryOfOrigin")} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="productManufacturer">Developing Organisation / Lab</Label>
          <Input id="productManufacturer" {...register("productManufacturer")} />
        </div>
      </div>

      {/* Product Description */}
      <div className="space-y-1">
        <Label htmlFor="productUsage">Intended Use Case / Application</Label>
        <Textarea id="productUsage" rows={2} placeholder="Describe the intended deployment and use case" {...register("productUsage")} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor="productForm">Deployment Type</Label>
          <Input id="productForm" placeholder="e.g. Cloud, On-Premise, Edge" {...register("productForm")} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="productComposition">Core Technology Stack</Label>
          <Input id="productComposition" {...register("productComposition")} />
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="productTechnicalCharacteristics">Technical Specifications</Label>
        <Textarea id="productTechnicalCharacteristics" rows={2} {...register("productTechnicalCharacteristics")} />
      </div>

      <div className="space-y-1">
        <Label htmlFor="productPackagingDetails">Distribution Method / Release Notes</Label>
        <Textarea id="productPackagingDetails" rows={2} placeholder="How is the model distributed or accessed?" {...register("productPackagingDetails")} />
      </div>

      {/* Classification */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor="hsCodeProposedByApplicant">ISO/IEC Classification Code (Proposed)</Label>
          <Input id="hsCodeProposedByApplicant" placeholder="e.g. ISO/IEC 42001" {...register("hsCodeProposedByApplicant")} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="customsStation">Review Jurisdiction / Office</Label>
          <Input id="customsStation" placeholder="e.g. North America Region" {...register("customsStation")} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor="importExport">Deployment Scope</Label>
          <select
            id="importExport"
            {...register("importExport")}
            className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">Select…</option>
            <option value="Import">Commercial Deployment</option>
            <option value="Export">Research Deployment</option>
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="category">Category</Label>
          <select
            id="category"
            {...register("category")}
            className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="General">General AI</option>
            <option value="Chemical">Language Model</option>
            <option value="Pharmaceutical">Vision System</option>
            <option value="Textile">Autonomous System</option>
            <option value="Electronics">Medical AI</option>
            <option value="Machinery">Cybersecurity AI</option>
            <option value="Food">Financial AI</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      <div className="flex justify-between pt-2">
        <Button type="button" variant="outline" onClick={onBack}>
          ← Back
        </Button>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={handleSubmit(onSaveDraft)}
          >
            Save as Draft
          </Button>
          <Button type="button" disabled={saving} onClick={handleSubmit(onNext)}>
            Next: Documentation →
          </Button>
        </div>
      </div>
    </form>
  );
}
