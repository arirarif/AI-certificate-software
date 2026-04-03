"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { useRouter } from "next/navigation";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import { Mail, Pencil, Eye, RefreshCw } from "lucide-react";
import { toast } from "sonner";

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}

interface TemplateListItem {
  id: string;
  key: string;
  subject: string;
  type: string;
  status: string;
  editedOn: string | null;
  editedBy: string | null;
  createdOn: string;
}

interface TemplateDetail extends TemplateListItem {
  bodyHtml: string;
}

const PLACEHOLDER_INFO: Record<string, string[]> = {
  application_submitted: ["{{name}}", "{{no}}"],
  document_required: ["{{name}}", "{{no}}"],
  application_accepted: ["{{name}}", "{{no}}"],
  application_approved: ["{{name}}", "{{no}}"],
  application_rejected: ["{{name}}", "{{no}}"],
  hearing_required: ["{{name}}", "{{no}}"],
  review_document_required: ["{{name}}", "{{no}}"],
};

// ── Tiptap editor component ───────────────────────────────────────────────────
function HtmlEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (html: string) => void;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: "Write the email body HTML here…" }),
    ],
    content: value,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="rounded border border-zinc-300 dark:border-zinc-600">
      {/* Toolbar */}
      {editor && (
        <div className="flex gap-1 border-b border-zinc-200 p-1.5 dark:border-zinc-700">
          {[
            { label: "B", action: () => editor.chain().focus().toggleBold().run(), active: editor.isActive("bold") },
            { label: "I", action: () => editor.chain().focus().toggleItalic().run(), active: editor.isActive("italic") },
            { label: "•", action: () => editor.chain().focus().toggleBulletList().run(), active: editor.isActive("bulletList") },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={btn.action}
              className={`rounded px-2 py-0.5 text-sm font-medium transition-colors ${
                btn.active
                  ? "bg-blue-600 text-white"
                  : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-700"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      )}
      <EditorContent
        editor={editor}
        className="prose prose-sm max-w-none p-3 text-zinc-800 focus:outline-none dark:text-zinc-200 [&_.ProseMirror]:min-h-[120px] [&_.ProseMirror]:outline-none"
      />
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function EmailTemplatesPage() {
  const router = useRouter();
  const { session } = useAuth();
  const [templates, setTemplates] = useState<TemplateListItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit dialog
  const [editTemplate, setEditTemplate] = useState<TemplateDetail | null>(null);
  const [editSubject, setEditSubject] = useState("");
  const [editBody, setEditBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  // Guard: Super Admin only
  useEffect(() => {
    if (session && session.roleCode !== "R001") {
      router.replace("/dashboard");
    }
  }, [session, router]);

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/admin/email-templates", {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw new Error();
      const json = await res.json();
      setTemplates(json.data ?? []);
    } catch {
      toast.error("Failed to load templates");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const openEdit = useCallback(async (key: string) => {
    try {
      const res = await fetch(`/api/v1/admin/email-templates/${key}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw new Error();
      const json = await res.json();
      setEditTemplate(json.data);
      setEditSubject(json.data.subject);
      setEditBody(json.data.bodyHtml);
      setShowPreview(false);
    } catch {
      toast.error("Failed to load template");
    }
  }, []);

  const handleSave = async () => {
    if (!editTemplate) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/admin/email-templates/${editTemplate.key}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ subject: editSubject, bodyHtml: editBody }),
      });
      if (!res.ok) throw new Error();
      toast.success("Template saved");
      setEditTemplate(null);
      fetchTemplates();
    } catch {
      toast.error("Failed to save template");
    } finally {
      setSaving(false);
    }
  };

  const dummyPreview = (html: string, subject: string) => {
    const filled = html
      .replace(/\{\{name\}\}/g, "John Doe")
      .replace(/\{\{no\}\}/g, "NEXUS-2026-0001");
    return `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:20px auto;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden">
        <div style="background:#1e40af;color:#fff;padding:16px 20px">
          <strong style="font-size:14px">Subject: ${subject.replace(/\{\{no\}\}/g, "NEXUS-2026-0001")}</strong>
        </div>
        <div style="padding:20px;font-size:13px;line-height:1.7;color:#111827">
          ${filled}
        </div>
        <div style="background:#f9fafb;padding:10px 20px;font-size:11px;color:#9ca3af;border-top:1px solid #e5e7eb">
          NEXUS · NASCA Team
        </div>
      </div>`;
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            <Mail size={24} className="text-blue-600" />
            Email Templates
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Manage system email templates. Changes take effect immediately.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={fetchTemplates} disabled={loading}>
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </Button>
      </div>

      {/* Template list */}
      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-left text-xs font-semibold uppercase text-zinc-500 dark:border-zinc-700">
              <th className="px-4 py-3">Template Key</th>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Placeholders</th>
              <th className="px-4 py-3">Last Edited</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-sm text-zinc-400">
                  Loading…
                </td>
              </tr>
            ) : templates.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-sm text-zinc-400">
                  No templates found. Run the seed script to populate.
                </td>
              </tr>
            ) : (
              templates.map((tpl) => (
                <tr
                  key={tpl.key}
                  className="border-b border-zinc-50 last:border-0 dark:border-zinc-800"
                >
                  <td className="px-4 py-3 font-mono text-xs text-zinc-600 dark:text-zinc-300">
                    {tpl.key}
                  </td>
                  <td className="px-4 py-3 text-zinc-800 dark:text-zinc-200">{tpl.subject}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(PLACEHOLDER_INFO[tpl.key] ?? []).map((p) => (
                        <span
                          key={p}
                          className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-mono text-amber-700 dark:bg-amber-900/20 dark:text-amber-400"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-500">
                    {tpl.editedOn
                      ? `${tpl.editedBy ?? "—"} · ${format(new Date(tpl.editedOn), "dd MMM yyyy")}`
                      : "Never edited"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(tpl.key)}>
                      <Pencil size={14} />
                      Edit
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Edit dialog */}
      <Dialog open={!!editTemplate} onOpenChange={(v) => { if (!v) setEditTemplate(null); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail size={18} className="text-blue-600" />
              Edit Template:{" "}
              <span className="font-mono text-sm text-zinc-500">{editTemplate?.key}</span>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Subject */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Subject
              </label>
              <Input
                value={editSubject}
                onChange={(e) => setEditSubject(e.target.value)}
                placeholder="Email subject…"
              />
            </div>

            {/* Placeholder hints */}
            {editTemplate && (PLACEHOLDER_INFO[editTemplate.key]?.length ?? 0) > 0 && (
              <div className="rounded bg-zinc-50 p-2.5 text-xs dark:bg-zinc-700">
                <span className="font-semibold text-zinc-600 dark:text-zinc-300">
                  Available placeholders:{" "}
                </span>
                {(PLACEHOLDER_INFO[editTemplate.key] ?? []).map((p) => (
                  <code
                    key={p}
                    className="mx-1 rounded bg-amber-100 px-1 py-0.5 text-[11px] text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                  >
                    {p}
                  </code>
                ))}
              </div>
            )}

            {/* Editor / Preview toggle */}
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                  Body
                </label>
                <button
                  type="button"
                  onClick={() => setShowPreview((v) => !v)}
                  className="flex items-center gap-1 text-xs text-blue-600 hover:underline dark:text-blue-400"
                >
                  <Eye size={12} />
                  {showPreview ? "Edit" : "Preview"}
                </button>
              </div>

              {showPreview ? (
                <div
                  className="min-h-[160px] rounded border border-zinc-200 p-2 dark:border-zinc-600"
                  dangerouslySetInnerHTML={{
                    __html: dummyPreview(editBody, editSubject),
                  }}
                />
              ) : (
                <HtmlEditor value={editBody} onChange={setEditBody} />
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditTemplate(null)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Saving…" : "Save Template"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
