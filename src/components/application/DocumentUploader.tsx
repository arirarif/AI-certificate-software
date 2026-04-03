"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Upload, Trash2, FileText, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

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
  documents: DocumentEntry[];
  onDocumentsChange: (docs: DocumentEntry[]) => void;
  disabled?: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}

export function DocumentUploader({ applicationId, documents, onDocumentsChange, disabled }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [documentType, setDocumentType] = useState("Supporting Document");

  async function handleFiles(files: FileList) {
    if (!files.length) return;
    setUploading(true);

    const newDocs: DocumentEntry[] = [];
    const errors: string[] = [];

    for (const file of Array.from(files)) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("applicationId", applicationId);
      formData.append("documentType", documentType);

      try {
        const res = await fetch("/api/v1/files/upload", {
          method: "POST",
          headers: { Authorization: `Bearer ${getToken()}` },
          body: formData,
        });
        const json = await res.json();
        if (res.ok) {
          newDocs.push(json.data as DocumentEntry);
        } else {
          errors.push(`${file.name}: ${json.message}`);
        }
      } catch {
        errors.push(`${file.name}: Network error`);
      }
    }

    if (newDocs.length) {
      onDocumentsChange([...documents, ...newDocs]);
      toast.success(`${newDocs.length} file(s) uploaded`);
    }
    if (errors.length) {
      errors.forEach((e) => toast.error(e));
    }

    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  function handleRemove(docId: string) {
    onDocumentsChange(documents.filter((d) => d.id !== docId));
  }

  return (
    <div className="space-y-4">
      {/* Document type selector + upload button */}
      <div className="flex items-center gap-3 flex-wrap">
        <select
          value={documentType}
          onChange={(e) => setDocumentType(e.target.value)}
          disabled={disabled || uploading}
          className="flex h-8 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
        >
          <option>Supporting Document</option>
          <option>Trade Licence</option>
          <option>BIN Certificate</option>
          <option>Product Specification</option>
          <option>Invoice / Packing List</option>
          <option>Prior HS Ruling</option>
          <option>Other</option>
        </select>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? (
            <Loader2 className="size-4 mr-2 animate-spin" />
          ) : (
            <Upload className="size-4 mr-2" />
          )}
          {uploading ? "Uploading…" : "Choose Files"}
        </Button>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />

        <span className="text-xs text-muted-foreground">
          PDF, JPEG, PNG, DOC, DOCX · max 10 MB each
        </span>
      </div>

      {/* Document list */}
      {documents.length > 0 ? (
        <ul className="space-y-2">
          {documents.map((doc) => (
            <li
              key={doc.id}
              className="flex items-center gap-3 rounded-lg border p-3 bg-muted/20"
            >
              <FileText className="size-5 text-muted-foreground shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{doc.name}</p>
                <p className="text-xs text-muted-foreground">
                  {doc.documentType} · {formatBytes(doc.size)} ·{" "}
                  {formatDistanceToNow(new Date(doc.uploadedAt), { addSuffix: true })}
                </p>
              </div>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(doc.id)}
                  className="text-muted-foreground hover:text-destructive transition-colors"
                  title="Remove"
                >
                  <Trash2 className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground py-2">No documents attached yet.</p>
      )}
    </div>
  );
}
