"use client";

import { Button } from "@/components/ui/button";
import type { Step1Data } from "./Step1Applicant";
import type { Step2Data } from "./Step2Product";

interface Props {
  step1: Partial<Step1Data>;
  step2: Partial<Step2Data>;
  onBack: () => void;
  onSubmit: () => void;
  submitting: boolean;
}

function Row({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex gap-2 py-1.5 border-b border-border/50 last:border-0">
      <span className="text-muted-foreground text-sm w-52 shrink-0">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border p-4 space-y-0.5">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
        {title}
      </h3>
      {children}
    </div>
  );
}

export function Step4Review({ step1, step2, onBack, onSubmit, submitting }: Props) {
  return (
    <div className="space-y-5">
      <Section title="Submitter Information">
        <Row label="Submitter Type" value={step1.applicantType} />
        <Row label="Primary Contact" value={step1.contactPersonName} />
        <Row label="Designation" value={step1.designation} />
        <Row label="Organisation / Institution" value={step1.companyName} />
        <Row label="Address" value={step1.firmCompanyPersonAddress} />
        <Row label="Organisation ID (OID)" value={step1.bin} />
        <Row label="Identification No." value={step1.identNo} />
        <Row label="Mobile" value={step1.mobile} />
        <Row label="Telephone" value={step1.telephone} />
        <Row label="Fax No." value={step1.faxNo} />
      </Section>

      <Section title="AI System / Model Details">
        <Row label="System / Model Name" value={step2.productName} />
        <Row label="Version / Build No." value={step2.productBrandModelNo} />
        <Row label="Model ID / Repository" value={step2.productArtPartNo} />
        <Row label="Country of Development" value={step2.productCountryOfOrigin} />
        <Row label="Developing Organisation" value={step2.productManufacturer} />
        <Row label="Deployment Type" value={step2.productForm} />
        <Row label="Intended Use Case" value={step2.productUsage} />
        <Row label="Core Technology Stack" value={step2.productComposition} />
        <Row label="Technical Specifications" value={step2.productTechnicalCharacteristics} />
        <Row label="Distribution Method" value={step2.productPackagingDetails} />
        <Row label="ISO/IEC Classification (Proposed)" value={step2.hsCodeProposedByApplicant} />
        <Row label="Review Jurisdiction" value={step2.customsStation} />
        <Row label="Deployment Scope" value={step2.importExport} />
        <Row label="AI Domain" value={step2.category} />
      </Section>

      <div className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-800 dark:text-amber-300">
        By submitting this application you confirm that all information provided is accurate and complete
        to the best of your knowledge. Submitting false or misleading information may result in rejection
        and suspension of future certification requests.
      </div>

      <div className="flex justify-between pt-2">
        <Button type="button" variant="outline" onClick={onBack}>
          ← Back
        </Button>
        <Button
          type="button"
          disabled={submitting}
          onClick={onSubmit}
          className="bg-green-600 hover:bg-green-700 text-white"
        >
          {submitting ? "Submitting…" : "Submit Certification Request"}
        </Button>
      </div>
    </div>
  );
}
