import { NextRequest } from "next/server";
import { getStore } from "@netlify/blobs";
import { randomUUID } from "crypto";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, forbidden, serverError } from "@/lib/api";

const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const ALLOWED_EXT = new Set([".pdf", ".jpg", ".jpeg", ".png", ".doc", ".docx"]);

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(req, ["R005"]);
    if ("status" in session) return session;

    const formData = await req.formData();
    const file = formData.get("file");
    const applicationId = formData.get("applicationId");
    const documentType = (formData.get("documentType") as string) ?? "Supporting Document";

    if (!file || !(file instanceof File)) {
      return badRequest("No file provided");
    }
    if (!applicationId || typeof applicationId !== "string") {
      return badRequest("applicationId is required");
    }

    // Validate application ownership
    const app = await db.application.findUnique({ where: { id: applicationId } });
    if (!app) return badRequest("Application not found");
    if (app.loginId !== session.sub) return forbidden("Access denied");

    const uploadableStatuses = [
      "DRAFT",
      "SUBMITTED",
      "DOCUMENT_REQUIRED",
      "RECEIVED_DOCUMENTS",
      "DOCUMENT_REQUIRED_A",
    ];
    if (!uploadableStatuses.includes(app.status)) {
      return badRequest(`Cannot attach documents to an application with status: ${app.status}`);
    }

    // Validate file size
    if (file.size > MAX_BYTES) {
      return badRequest("File exceeds 10 MB limit");
    }

    // Validate MIME type
    if (!ALLOWED_MIME.has(file.type)) {
      return badRequest("File type not allowed. Accepted: PDF, JPEG, PNG, DOC, DOCX");
    }

    // Validate extension
    const originalName = file.name;
    const dotIdx = originalName.lastIndexOf(".");
    const ext = dotIdx >= 0 ? originalName.slice(dotIdx).toLowerCase() : "";
    if (!ALLOWED_EXT.has(ext)) {
      return badRequest("File extension not allowed");
    }

    // Save file to Netlify Blobs (works in serverless; falls back to local in dev)
    const fileId = randomUUID();
    const storedName = `${fileId}${ext}`;
    const bytes = await file.arrayBuffer();

    const store = getStore({ name: "documents", consistency: "strong" });
    await store.set(`${applicationId}/${storedName}`, bytes, {
      metadata: { contentType: file.type, originalName: file.name },
    });

    const docEntry = {
      id: fileId,
      name: originalName,
      storedName,
      type: file.type,
      size: file.size,
      documentType,
      uploadedAt: new Date().toISOString(),
      uploadedBy: session.userId,
    };

    // Append to application documents JSON
    const existing = Array.isArray(app.documents) ? (app.documents as object[]) : [];
    await db.application.update({
      where: { id: applicationId },
      data: {
        documents: [...existing, docEntry],
        editedOn: new Date(),
        editedBy: session.userId,
      },
    });

    await db.activityLog.create({
      data: {
        description: `Document "${originalName}" uploaded for application ${app.referenceNo ?? applicationId}`,
        referenceId: applicationId,
        referenceName: "application",
        createdBy: session.userId,
      },
    });

    return ok(docEntry, "File uploaded successfully");
  } catch (err) {
    console.error("[POST /api/v1/files/upload]", err);
    return serverError();
  }
}
