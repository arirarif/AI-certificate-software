import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@netlify/blobs";
import { extname } from "path";
import { db } from "@/lib/db";
import { requireRole, unauthorized, notFound, forbidden, serverError } from "@/lib/api";

type FileDoc = {
  id: string;
  name: string;
  storedName: string;
  type: string;
  size: number;
  documentType: string;
  uploadedAt: string;
  uploadedBy: string;
};

type Params = { params: Promise<{ id: string }> };

// GET /api/v1/files/[id]
// Authenticated download — stream file from disk.
// R005 (applicant) can only download files from their own applications.
// Staff roles can download from any application.
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R003", "R004", "R005"]);
    if ("status" in session) return session;

    const { id: fileId } = await params;
    if (!fileId || typeof fileId !== "string" || fileId.length > 128) {
      return notFound("File not found");
    }

    // Search all applications whose documents JSON contains this fileId.
    // We search only the applications the user is allowed to see.
    const whereClause =
      session.roleCode === "R005" ? { loginId: session.sub } : {};

    const applications = await db.application.findMany({
      where: whereClause,
      select: { id: true, loginId: true, documents: true },
    });

    let foundAppId: string | null = null;
    let foundDoc: FileDoc | null = null;

    for (const app of applications) {
      if (!Array.isArray(app.documents)) continue;
      const doc = (app.documents as FileDoc[]).find((d) => d.id === fileId);
      if (doc) {
        foundAppId = app.id;
        foundDoc = doc;
        break;
      }
    }

    if (!foundAppId || !foundDoc) {
      return notFound("File not found");
    }

    // Applicants cannot access other users' files (already filtered above via loginId)
    // Staff: additional gating not needed for now — all staff can read any app's files

    // Fetch from Netlify Blobs
    const store = getStore({ name: "documents", consistency: "strong" });
    const blob = await store.get(`${foundAppId}/${foundDoc.storedName}`, { type: "arrayBuffer" });

    if (!blob) {
      return notFound("File no longer available");
    }

    const ext = extname(foundDoc.storedName).toLowerCase();
    const mimeMap: Record<string, string> = {
      ".pdf": "application/pdf",
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
      ".doc": "application/msword",
      ".docx":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    };
    const contentType = mimeMap[ext] ?? "application/octet-stream";
    const safeFileName = encodeURIComponent(foundDoc.name);

    return new NextResponse(blob, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String((blob as ArrayBuffer).byteLength),
        "Content-Disposition": `attachment; filename="${safeFileName}"; filename*=UTF-8''${safeFileName}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("[GET /api/v1/files/[id]]", err);
    return serverError();
  }
}

// Explicitly block HEAD/OPTIONS to same auth guard
export async function HEAD(req: NextRequest, { params }: Params) {
  const session = await requireRole(req, ["R001", "R002", "R003", "R004", "R005"]);
  if ("status" in session) return session;
  return new NextResponse(null, { status: 200 });
}
