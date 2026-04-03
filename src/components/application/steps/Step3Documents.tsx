"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Info } from "lucide-react";
import { DocumentUploader } from "@/components/application/DocumentUploader";

interface DocumentEntry {
  id: string;
  name: string;
  type: string;
  size: number;
  documentType: string;
  uploadedAt: string;
}

interface Props {
  applicationId: string;
  onNext: () => void;
  onBack: () => void;
  onSaveDraft: () => void;
  saving: boolean;
}

export function Step3Documents({ applicationId, onNext, onBack, onSaveDraft, saving }: Props) {
  const [documents, setDocuments] = useState<DocumentEntry[]>([]);

  return (
    <div className="space-y-6">
      <div className="rounded-lg border bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900 p-4 flex gap-3">
        <Info className="size-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
        <div className="text-sm text-blue-800 dark:text-blue-300">
          <p className="font-medium mb-1">Required Documentation</p>
          <ul className="list-disc list-inside space-y-1 text-blue-700 dark:text-blue-400">
            <li>Organisation registration certificate</li>
            <li>AI system architecture overview / technical brief</li>
            <li>Safety evaluation report (internal or third-party)</li>
            <li>Intended use case and deployment plan</li>
            <li>Training data sources summary</li>
            <li>Any prior safety assessments or certifications</li>
          </ul>
        </div>
      </div>

      <DocumentUploader
        applicationId={applicationId}
        documents={documents}
        onDocumentsChange={setDocuments}
      />

      <div className="flex justify-between pt-2">
        <Button type="button" variant="outline" onClick={onBack}>
          ← Back
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="outline" disabled={saving} onClick={onSaveDraft}>
            Save as Draft
          </Button>
          <Button type="button" onClick={onNext}>
            Next: Review →
          </Button>
        </div>
      </div>
    </div>
  );
}
